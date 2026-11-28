import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth-utils";
import { parseQuestion } from "@/lib/question-import-validation";
import { observeApi } from "@/lib/telemetry";

class HistoricalQuestion extends Error {}
async function assertUnused(tx:Prisma.TransactionClient,id:string){
  const history=await tx.attemptAnswer.findFirst({where:{questionId:id},select:{id:true}});
  const test=await tx.testQuestion.findFirst({where:{questionId:id},select:{id:true}});
  const paper=await tx.catPyqQuestion.findFirst({where:{questionId:id},select:{id:true}});
  if(history||test||paper)throw new HistoricalQuestion("Question is linked to an exam or historical attempt. Use a reviewed versioned replacement.");
}
function failure(error:unknown){
  if(error instanceof HistoricalQuestion)return NextResponse.json({error:error.message},{status:409});
  if(error instanceof Prisma.PrismaClientKnownRequestError){
    if(error.code==="P2025")return NextResponse.json({error:"Question not found"},{status:404});
    if(error.code==="P2034")return NextResponse.json({error:"Question changed concurrently; retry."},{status:409});
  }
  return NextResponse.json({error:"Question operation failed"},{status:500});
}
export async function PUT(request:Request,{params}:{params:Promise<{id:string}>}){
  return observeApi("/api/admin/questions/[id]","PUT",async()=>{
    try{
      const auth=await requireAdmin();if(!auth.ok)return auth.response;
      const {id}=await params;
      const parsed=parseQuestion(await request.json().catch(()=>null));
      if(!parsed||!parsed.subtopicId||(parsed.type==="TITA"&&(parsed.options.length!==1||!parsed.options[0].isCorrect||!parsed.options[0].content.trim())))return NextResponse.json({error:"Invalid question or missing answer key"},{status:400});
      const question=await prisma.$transaction(async tx=>{
        await assertUnused(tx,id);
        const updated=await tx.question.update({where:{id},data:{content:parsed.content,type:parsed.type,difficulty:parsed.difficulty,subtopicId:parsed.subtopicId,solution:parsed.solution}});
        await tx.option.deleteMany({where:{questionId:id}});
        await tx.option.createMany({data:parsed.options.map(o=>({...o,questionId:id}))});
        return updated;
      },{isolationLevel:Prisma.TransactionIsolationLevel.Serializable});
      return NextResponse.json({success:true,question});
    }catch(error){return failure(error);}
  });
}
export async function DELETE(_request:Request,{params}:{params:Promise<{id:string}>}){
  return observeApi("/api/admin/questions/[id]","DELETE",async()=>{
    try{
      const auth=await requireAdmin();if(!auth.ok)return auth.response;
      const {id}=await params;
      await prisma.$transaction(async tx=>{await assertUnused(tx,id);await tx.question.delete({where:{id}});},{isolationLevel:Prisma.TransactionIsolationLevel.Serializable});
      return NextResponse.json({success:true});
    }catch(error){return failure(error);}
  });
}
