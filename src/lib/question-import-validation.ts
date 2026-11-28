import { objectBody, validId } from "./request-validation";
import { auditQuestion } from "./question-quality";
import type { QuestionOptionInput } from "../types/api";
export function parseQuestion(value: unknown) {
  const q=objectBody(value);
  if (!q || typeof q.content!=="string" || typeof q.solution!=="string" || q.content.length>20000 || q.solution.length>30000) return null;
  const type=q.type??"MCQ", difficulty=q.difficulty??"MEDIUM";
  if (type!=="MCQ" && type!=="TITA") return null;
  if (difficulty!=="EASY" && difficulty!=="MEDIUM" && difficulty!=="HARD") return null;
  if (!Array.isArray(q.options) || q.options.length>10) return null;
  const options: QuestionOptionInput[]=[];
  for (const raw of q.options) {
    const opt=objectBody(raw);
    if (!opt || typeof opt.content!=="string" || opt.content.length>4000 || typeof opt.isCorrect!=="boolean") return null;
    options.push({content:opt.content,isCorrect:opt.isCorrect});
  }
  const flags=auditQuestion({id:"new",content:q.content,solution:q.solution,type,difficulty,options});
  // Existing manual TITA form has no dedicated key field. Accept legacy empty key
  // shape for now, flag it in the quality report, and never silently infer a key.
  if (flags.some(f=>f!=="missing-or-ambiguous-tita-key")) return null;
  if (type==="TITA" && options.filter(o=>o.isCorrect&&o.content.trim()).length>1) return null;
  return {content:q.content,solution:q.solution,type,difficulty,options,subtopicId:validId(q.subtopicId)?q.subtopicId:undefined,subtopicName:validId(q.subtopicName)?q.subtopicName:undefined};
}
export function parseBulkQuestions(value:unknown) {
  if (!Array.isArray(value) || value.length===0 || value.length>200) return null;
  const parsed=value.map(parseQuestion);
  if (parsed.some(q=>q===null)) return null;
  return parsed.filter(q=>q!==null);
}
