import { assertLocalSeedDatabase } from "./seed-safety";
import { PrismaClient, Prisma } from "@prisma/client";
import { SECTION_META } from "../src/lib/pyq/constants";
import { readingPassage, readingFixture, reasoningSet, reasoningFixture, verbalFixture } from "./reasoning-fixtures";

interface SeedOption {
  id: string;
  content: string;
  isCorrect: boolean;
  questionId: string;
}

interface SeedQuestionData {
  id: string;
  content: string;
  type: string;
  difficulty: string;
  solution: string;
  options: SeedOption[];
  rcPassageId?: string | null;
  lrdiSetId?: string | null;
  tableJson?: string | null;
}

const YEARS = [2025, 2024, 2023, 2022, 2021, 2020];
const SLOTS = [1, 2, 3];

function makeMcqOptions(questionId: string, correct: string, distractors: string[]) {
  const all = [correct, ...distractors];
  return all.map((content, i) => ({
    id: `opt-${questionId}-${i}`,
    content,
    isCorrect: i === 0,
  }));
}

function varcQuestion(year: number, slot: number, order: number, passageId: string | null): SeedQuestionData {
  const id = `pyq-q-${year}-s${slot}-VARC-${order}`;
  const isRc = order <= 18;
  const fixture = isRc ? readingFixture("Economics RC",(year-2020)*3+slot,order) : verbalFixture(order%2?"Para Jumbles":"Odd One Out",order);
  const content = fixture.content;
  const opts=makeMcqOptions(id,fixture.answer,fixture.options.filter(o=>o!==fixture.answer));

  return {
    id,
    content,
    type: "MCQ",
    difficulty: order <= 8 ? "EASY" : order <= 16 ? "MEDIUM" : "HARD",
    rcPassageId: isRc ? passageId : null,
    solution: fixture.solution,
    options: opts.map((o) => ({ ...o, questionId: id })),
  };
}

function dilrQuestion(year: number, slot: number, order: number, setId: string): SeedQuestionData {
  const id = `pyq-q-${year}-s${slot}-DILR-${order}`;
  const isTita = order % 5 === 0;
  const fixture=reasoningFixture("Original DILR",(year-2020)*3+slot,order);
  const content=fixture.content;
  const correct=fixture.answer;

  return {
    id,
    content,
    type: isTita ? "TITA" : "MCQ",
    difficulty: order <= 7 ? "EASY" : order <= 14 ? "MEDIUM" : "HARD",
    lrdiSetId: setId,
    solution: fixture.solution,
    options: isTita
      ? [{ id: `opt-${id}-0`, content: correct, isCorrect: true, questionId: id }]
      : makeMcqOptions(id, correct, fixture.options.filter(o=>o!==correct)).map((o) => ({
          ...o,
          questionId: id,
        })),
  };
}

function qaQuestion(year: number, slot: number, order: number): SeedQuestionData {
  const id = `pyq-q-${year}-s${slot}-QA-${order}`;
  const isTita = order % 4 === 0;
  const a = order + slot;
  const b = year % 10 + order;
  const correctNum = a * b;
  const content = isTita
    ? `If $x = ${a}$ and $y = ${b}$, find $x \\times y$. (TITA)`
    : `A shop marks goods ${10 + order}% above CP and gives ${5 + (order % 3)}% discount. Profit% is closest to?`;
  const correct = isTita ? String(correctNum) : String(Math.round((10 + order - (5 + (order % 3)) - (10 + order) * (5 + (order % 3)) / 100) * 10) / 10);
  return {
    id,
    content,
    type: isTita ? "TITA" : "MCQ",
    difficulty: order <= 8 ? "EASY" : order <= 16 ? "MEDIUM" : "HARD",
    solution: isTita
      ? `Direct multiplication: ${a} × ${b} = ${correctNum}.`
      : `Use successive % formula: Net% = M − D − MD/100. Approximate to nearest option.`,
    options: isTita
      ? [{ id: `opt-${id}-0`, content: correct, isCorrect: true, questionId: id }]
      : makeMcqOptions(id, correct, [String(+correct + 5), String(+correct - 3), String(+correct * 2)]).map((o) => ({
          ...o,
          questionId: id,
        })),
  };
}

export async function seedPyqPapers(prisma: PrismaClient) {
  assertLocalSeedDatabase(process.env);
  console.log("Seeding CAT PYQ papers (2020–2025, 3 slots each)...");

  await prisma.examSession.deleteMany({});
  const oldPyqAttempts = await prisma.attempt.findMany({
    where: { catPyqPaperId: { not: null } },
    select: { id: true },
  });
  const oldIds = oldPyqAttempts.map((a) => a.id);
  if (oldIds.length) {
    await prisma.attemptSectionScore.deleteMany({ where: { attemptId: { in: oldIds } } });
    await prisma.attemptAnswer.deleteMany({ where: { attemptId: { in: oldIds } } });
    await prisma.attempt.deleteMany({ where: { id: { in: oldIds } } });
  }
  await prisma.catPyqQuestion.deleteMany({});
  await prisma.catPyqSection.deleteMany({});
  await prisma.catPyqPaper.deleteMany({});

  const pyqQuestionIds: string[] = [];
  const papersToCreate: Prisma.CatPyqPaperCreateManyInput[] = [];
  const sectionsToCreate: Prisma.CatPyqSectionCreateManyInput[] = [];
  const questionsToCreate: Prisma.QuestionCreateManyInput[] = [];
  const optionsToCreate: Prisma.OptionCreateManyInput[] = [];
  const pyqLinksToCreate: Prisma.CatPyqQuestionCreateManyInput[] = [];

  for (const year of YEARS) {
    for (const slot of SLOTS) {
      const paperId = `pyq-${year}-slot${slot}`;
      papersToCreate.push({
        id: paperId,
        year,
        slot,
        title: `CAT-style Practice ${year} Slot ${slot} (Synthetic)`,
        status: "PUBLISHED",
      });

      const passageId = `pyq-rc-${year}-s${slot}`;
      await prisma.rCPassage.upsert({
        where: { id: passageId },
        create: {
          id: passageId,
          title: `Original RC Practice — ${year} Slot ${slot}`,
          content: readingPassage("Economics RC",(year-2020)*3+slot).content,
        },
        update: {},
      });

      const lrdiSetId = `pyq-lrdi-${year}-s${slot}`;
      await prisma.lRDISet.upsert({
        where: { id: lrdiSetId },
        create: {
          id: lrdiSetId,
          title: `Original DILR Practice — ${year} Slot ${slot}`,
          description: reasoningSet("Original DILR",(year-2020)*3+slot).description,
        },
        update: {},
      });

      for (const section of ["VARC", "DILR", "QA"] as const) {
        const meta = SECTION_META[section];
        const sectionId = `${paperId}-${section}`;
        sectionsToCreate.push({
          id: sectionId,
          paperId,
          section,
          duration: meta.duration,
          orderIndex: section === "VARC" ? 0 : section === "DILR" ? 1 : 2,
        });

        for (let order = 1; order <= meta.questionCount; order++) {
          let qData: SeedQuestionData;
          if (section === "VARC") qData = varcQuestion(year, slot, order, passageId);
          else if (section === "DILR") qData = dilrQuestion(year, slot, order, lrdiSetId);
          else qData = qaQuestion(year, slot, order);

          pyqQuestionIds.push(qData.id);

          questionsToCreate.push({
            id: qData.id,
            content: qData.content,
            type: qData.type,
            difficulty: qData.difficulty,
            solution: qData.solution,
            rcPassageId: qData.rcPassageId || null,
            lrdiSetId: qData.lrdiSetId || null,
            tableJson: qData.tableJson || null,
          });

          for (const opt of qData.options) {
            optionsToCreate.push(opt);
          }

          pyqLinksToCreate.push({
            id: `pyq-link-${qData.id}`,
            sectionId,
            questionId: qData.id,
            order,
            setGroupId:
              section === "VARC" ? passageId : section === "DILR" ? lrdiSetId : null,
          });
        }
      }
    }
  }

  // Batch insert using createMany
  console.log("Inserting PYQ papers...");
  await prisma.catPyqPaper.createMany({ data: papersToCreate });
  console.log("Inserting PYQ sections...");
  await prisma.catPyqSection.createMany({ data: sectionsToCreate });
  console.log("Inserting PYQ questions...");
  await prisma.question.createMany({ data: questionsToCreate });
  console.log("Inserting PYQ options...");
  await prisma.option.createMany({ data: optionsToCreate });
  console.log("Inserting PYQ question links...");
  await prisma.catPyqQuestion.createMany({ data: pyqLinksToCreate });

  console.log(`Seeded ${YEARS.length * SLOTS.length} PYQ papers with ${pyqQuestionIds.length} original placeholder questions.`);
}
