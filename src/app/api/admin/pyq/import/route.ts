import { observeApi } from "@/lib/telemetry";
import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { requireAdmin } from "@/lib/auth-utils";
import { prisma } from "@/lib/prisma";
import { CAT_SECTIONS, SECTION_META } from "@/lib/pyq/constants";
import { parsePaperImport, type PaperImport } from "@/lib/pyq/import-validation";

class ImportConflict extends Error {}
async function importPaper(tx:Prisma.TransactionClient, body:PaperImport){
  const {year,slot,title,status,sections,preview}=body;
  const paperId=`pyq-${year}-slot${slot}`;
  const paper=await tx.catPyqPaper.findUnique({where:{year_slot:{year,slot}},include:{sections:{include:{questions:{select:{order:true}}}},_count:{select:{attempts:true,sessions:true}}}});
  if(paper&&(paper.id!==paperId||paper._count.attempts>0||paper._count.sessions>0))throw new ImportConflict("Paper has existing sessions or attempts; use a reviewed versioned import.");
  for(const sec of sections){
    const existing=paper?.sections.find(s=>s.section===sec.section);
    if(existing&&sec.questions.some(q=>existing.questions.some(old=>old.order===q.order)))throw new ImportConflict("Question positions are already occupied. Existing questions will not be overwritten.");
  }
  const questionCount=sections.reduce((sum,s)=>sum+s.questions.length,0);
  if(preview)return {success:true,paperId,questionCount,preview:true};
  await tx.catPyqPaper.upsert({where:{id:paperId},create:{id:paperId,year,slot,title,status},update:{title,status}});
  for(const sec of sections){
    const sectionId=`${paperId}-${sec.section}`;
    await tx.catPyqSection.upsert({where:{id:sectionId},create:{id:sectionId,paperId,section:sec.section,duration:SECTION_META[sec.section].duration,orderIndex:CAT_SECTIONS.indexOf(sec.section)},update:{}});
    for(const q of sec.questions){
      const qId=`import-q-${year}-s${slot}-${sec.section}-${q.order}`;
      let rcPassageId:string|null=null,lrdiSetId:string|null=null;
      if(q.passage){
        rcPassageId=`import-rc-${qId}`;
        await tx.rCPassage.create({data:{id:rcPassageId,...q.passage}});
      }
      if(q.lrdiSet){
        lrdiSetId=`import-lrdi-${qId}`;
        await tx.lRDISet.create({data:{id:lrdiSetId,...q.lrdiSet}});
      }
      await tx.question.create({data:{id:qId,content:q.content,type:q.type,difficulty:q.difficulty,solution:q.solution,imageUrl:q.imageUrl??null,tableJson:q.tableJson?JSON.stringify(q.tableJson):null,chartJson:q.chartJson?JSON.stringify(q.chartJson):null,rcPassageId,lrdiSetId,options:{create:q.options.map((opt,i)=>({id:`import-opt-${qId}-${i}`,...opt}))}}});
      await tx.catPyqQuestion.create({data:{id:`import-link-${qId}`,sectionId,questionId:qId,order:q.order,setGroupId:rcPassageId||lrdiSetId}});
    }
  }
  return {success:true,paperId,imported:questionCount};
}
export async function POST(req:NextRequest) {
  return observeApi("/api/admin/pyq/import", "POST", () => handlePOST(req));
}

async function handlePOST(req:NextRequest) {
  const auth=await requireAdmin();if(!auth.ok)return auth.response;
  try{
    const raw=await req.text();
    if(raw.length>2_000_000)return NextResponse.json({error:"Import payload exceeds size limit"},{status:413});
    let value:unknown;try{value=JSON.parse(raw);}catch{return NextResponse.json({error:"Invalid JSON"},{status:400});}
    const body=parsePaperImport(value);
    if(!body)return NextResponse.json({error:"Invalid paper, duplicate position or missing answer key"},{status:400});
    const result=await prisma.$transaction(tx=>importPaper(tx,body),{isolationLevel:Prisma.TransactionIsolationLevel.Serializable,timeout:30000});
    return NextResponse.json(result);
  }catch(error:unknown){
    if(error instanceof ImportConflict)return NextResponse.json({error:error.message},{status:409});
    if(error instanceof Prisma.PrismaClientKnownRequestError&&["P2002","P2034"].includes(error.code))return NextResponse.json({error:"Concurrent or duplicate import; no changes saved. Review and retry."},{status:409});
    console.error("PYQ import failed");
    return NextResponse.json({error:"Something went wrong. Please try again."},{status:500});
  }
}
