import { parseQuestion } from "./question-import-validation";

const header=["content","type","difficulty","solution","subtopicName","option1","option2","option3","option4"];
/** CSV with escaped quotes, quoted commas and embedded newlines. Reject malformed rows. */
export function parseAdminCsv(text:string) {
  if(text.length>1_000_000) throw new Error("CSV exceeds size limit");
  const rows:string[][]=[]; let row:string[]=[],cell="",quoted=false,closed=false;
  const finishCell=()=>{row.push(cell.trim());cell="";closed=false;};
  const finishRow=()=>{finishCell();if(row.some(Boolean))rows.push(row);row=[];};
  for(let i=0;i<text.length;i++){
    const ch=text[i];
    if(quoted){
      if(ch==='"'&&text[i+1]==='"'){cell+='"';i++;}
      else if(ch==='"'){quoted=false;closed=true;}
      else cell+=ch;
    }else if(ch===',')finishCell();
    else if(ch==='\n'||ch==='\r'){if(ch==='\r'&&text[i+1]==='\n')i++;finishRow();}
    else if(ch==='"'){if(cell.length||closed)throw new Error("Unexpected quote in CSV");quoted=true;}
    else {if(closed&&ch.trim())throw new Error("Unexpected characters after quoted field");cell+=ch;}
  }
  if(quoted)throw new Error("Unclosed quoted field");
  finishRow();
  if(rows.length<2||rows.length>201||header.some((h,i)=>rows[0][i]!==h)||rows[0].length!==header.length)throw new Error("CSV requires the documented header and 1–200 data rows");
  return rows.slice(1).map((cells,i)=>{
    if(cells.length!==9)throw new Error(`Row ${i+2}: expected 9 columns`);
    const [content,type,difficulty,solution,subtopicName,...choices]=cells;
    if(!subtopicName)throw new Error(`Row ${i+2}: missing subtopic`);
    const options=type==="TITA"?choices.slice(0,1).filter(Boolean).map(content=>({content,isCorrect:true})):choices.map((content,i)=>({content,isCorrect:i===0}));
    const parsed=parseQuestion({content,type,difficulty,solution,subtopicName,options});
    if(!parsed||!parsed.options.some(o=>o.isCorrect&&o.content.trim()))throw new Error(`Row ${i+2}: invalid question or missing answer key`);
    return parsed;
  });
}
