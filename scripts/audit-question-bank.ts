import { PrismaClient } from "@prisma/client";
import { auditQuestion, normalizedQuestionText } from "../src/lib/question-quality";

// This report is deliberately restricted to the isolated CI fixture database.
// It must never read user content or query a production database.
const local = "postgresql://catprep:catprep@localhost:5432/catprep?schema=public";
if (process.env.CATPREP_ISOLATED_TEST_DB !== "true" || process.env.DATABASE_URL !== local || process.env.DIRECT_URL !== local) {
  throw new Error("Question audit requires the disposable CI database");
}
const prisma = new PrismaClient();
async function main() {
  const questions = await prisma.question.findMany({select:{id:true,content:true,solution:true,type:true,difficulty:true,options:{select:{content:true,isCorrect:true}}}});
  const flags: Record<string,number> = {};
  const duplicates = new Map<string,string[]>();
  const issues: {id:string; flags:string[]}[] = [];
  for (const q of questions) {
    const problems = auditQuestion(q);
    if (problems.length) issues.push({id:q.id, flags:problems});
    for (const flag of problems) flags[flag]=(flags[flag]??0)+1;
    const key = normalizedQuestionText(q.content);
    const group=duplicates.get(key)??[];
    group.push(q.id);
    duplicates.set(key,group);
  }
  const duplicateGroups=[...duplicates.values()].filter(ids=>ids.length>1);
  const synthetic = await prisma.catPyqQuestion.count({where:{questionId:{startsWith:"pyq-"}}});
  console.log(JSON.stringify({scope:"synthetic CI fixture only",questionCount:questions.length,flagCounts:flags,flaggedQuestions:issues.length,duplicateGroups:duplicateGroups.length,duplicateCandidates:duplicateGroups.reduce((n,g)=>n+g.length,0),pyqPrefixedLinks:synthetic},null,2));
  // Counts are structural candidates, not proof of incorrect mathematics or provenance.
}
main().catch(error=>{console.error(error);process.exitCode=1;}).finally(()=>prisma.$disconnect());
