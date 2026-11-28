import assert from "node:assert/strict";
import { test } from "node:test";
import { parseAdminCsv } from "../src/lib/admin-csv";
import { parsePaperImport } from "../src/lib/pyq/import-validation";
const header="content,type,difficulty,solution,subtopicName,option1,option2,option3,option4";
test("CSV supports quoted commas, escaped quotes and multiline explanations",()=>{
  const rows=parseAdminCsv(header+'\n"Find x, then y",MCQ,EASY,"Use ""x""\nthen y",Algebra,1,2,3,4');
  assert.equal(rows[0].content,"Find x, then y");
  assert.equal(rows[0].solution,'Use "x"\nthen y');
  assert.equal(rows[0].options[0].isCorrect,true);
});
test("CSV does not silently discard malformed rows or missing keys",()=>{
  for(const row of ["broken,row",'"unclosed',"Find x,TITA,EASY,Use algebra,Algebra,,,,"])assert.throws(()=>parseAdminCsv(header+"\n"+row));
  assert.equal(parseAdminCsv(header+"\nFind x,TITA,EASY,Use algebra,Algebra,12,,,")[0].options[0].content,"12");
});
const q={order:1,content:"2+2?",solution:"4",type:"MCQ",difficulty:"EASY",options:[{content:"4",isCorrect:true},{content:"5",isCorrect:false}]};
const paper={year:2024,slot:1,preview:true,sections:[{section:"QA",questions:[q]}]};
test("PYQ import validates complete input and preview",()=>{
  assert.equal(parsePaperImport(paper)?.preview,true);
  assert.equal(parsePaperImport({...paper,year:"2024"}),null);
  assert.equal(parsePaperImport({...paper,sections:[{section:"QA",questions:[q,q]}]}),null);
  assert.equal(parsePaperImport({...paper,sections:[{section:"QA",questions:[{...q,type:"TITA",options:[]}]}]}),null);
  assert.equal(parsePaperImport({...paper,sections:[{section:"QA",questions:[{...q,imageUrl:"javascript:alert(1)"}]}]}),null);
});
