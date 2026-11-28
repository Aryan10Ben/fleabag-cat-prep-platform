import { objectBody } from "../request-validation";
import { parseQuestion } from "../question-import-validation";
import { CAT_SECTIONS, type CatSection } from "./constants";
type ParsedQuestion=NonNullable<ReturnType<typeof parseQuestion>>;
type ImportQuestion=ParsedQuestion & {order:number;imageUrl?:string;tableJson?:Record<string,unknown>;chartJson?:Record<string,unknown>;passage?:{title:string;content:string};lrdiSet?:{title:string;description:string}};
type ImportSection={section:CatSection;questions:ImportQuestion[]};
export type PaperImport={year:number;slot:number;title:string;status:"DRAFT"|"PUBLISHED"|"ARCHIVED";preview:boolean;sections:ImportSection[]};
function boundedText(value:unknown,limit:number):value is string{return typeof value==="string"&&value.trim().length>0&&value.length<=limit;}
function integer(value:unknown,min:number,max:number):value is number{return typeof value==="number"&&Number.isSafeInteger(value)&&value>=min&&value<=max;}
function safeImage(value:unknown):value is string{
  if(typeof value!=="string"||value.length>2048)return false;
  if(value.startsWith("/")&&!value.startsWith("//")&&!value.includes("\\"))return true;
  try{return new URL(value).protocol==="https:";}catch{return false;}
}
export function parsePaperImport(value:unknown):PaperImport|null{
  const body=objectBody(value);
  if(!body||!integer(body.year,2000,2030)||!integer(body.slot,1,3)||!Array.isArray(body.sections)||body.sections.length<1||body.sections.length>3)return null;
  const status=body.status??"DRAFT";
  if(status!=="DRAFT"&&status!=="PUBLISHED"&&status!=="ARCHIVED")return null;
  if(body.title!==undefined&&!boundedText(body.title,256))return null;
  if(body.preview!==undefined&&typeof body.preview!=="boolean")return null;
  const sections:ImportSection[]=[], seenSections=new Set<CatSection>();
  for(const raw of body.sections){
    const sec=objectBody(raw), section=CAT_SECTIONS.find(s=>s===sec?.section);
    if(!sec||!section||seenSections.has(section)||!Array.isArray(sec.questions)||sec.questions.length<1||sec.questions.length>100)return null;
    seenSections.add(section);
    const questions:ImportQuestion[]=[],orders=new Set<number>();
    for(const rawQ of sec.questions){
      const q=objectBody(rawQ), parsed=parseQuestion(rawQ);
      if(!q||!parsed||!integer(q.order,1,100)||orders.has(q.order))return null;
      if(parsed.type==="TITA"&&(parsed.options.length!==1||!parsed.options[0].isCorrect||!parsed.options[0].content.trim()))return null;
      orders.add(q.order);
      const row:ImportQuestion={...parsed,order:q.order};
      if(q.imageUrl!==undefined){if(!safeImage(q.imageUrl))return null;row.imageUrl=q.imageUrl;}
      for(const key of ["tableJson","chartJson"] as const){
        if(q[key]!==undefined){const obj=objectBody(q[key]);if(!obj||JSON.stringify(obj).length>50000)return null;row[key]=obj;}
      }
      if(q.passage!==undefined){
        const p=objectBody(q.passage);
        if(section!=="VARC"||!p||!boundedText(p.title,256)||!boundedText(p.content,30000))return null;
        row.passage={title:p.title,content:p.content};
      }
      if(q.lrdiSet!==undefined){
        const p=objectBody(q.lrdiSet);
        if(section!=="DILR"||!p||!boundedText(p.title,256)||!boundedText(p.description,30000))return null;
        row.lrdiSet={title:p.title,description:p.description};
      }
      questions.push(row);
    }
    sections.push({section,questions});
  }
  return {year:body.year,slot:body.slot,title:typeof body.title==="string"?body.title:`CAT ${body.year} Slot ${body.slot}`,status,preview:body.preview===true,sections};
}
