import { observeApi } from "@/lib/telemetry";
import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-utils";
import { getErrorMessage } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { parseProgressUpdate } from "@/lib/request-validation";

function getLocalDateString() {
  const d = new Date();
  const utc = d.getTime() + d.getTimezoneOffset() * 60 * 1000;
  const istTime = new Date(utc + 3600000 * 5.5);
  return istTime.toISOString().split("T")[0];
}

export async function GET(req: NextRequest) {
  return observeApi("/api/user/progress", "GET", () => handleGET(req));
}

async function handleGET(req: NextRequest) {
  try {
    const auth = await requireAuth();
    if (!auth.ok) return auth.response;
    const userId = auth.userId;

    // Fetch user details for streak
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { streak: true, name: true },
    });

    // Fetch progress rows
    let progressRows = await prisma.userProgress.findMany({
      where: { userId },
      include: {
        subtopic: {
          include: {
            topic: true,
          },
        },
      },
    });

    // If no progress records, seed them on-the-fly for this user
    if (progressRows.length === 0) {
      const allSubtopics = await prisma.subtopic.findMany();
      
      if (allSubtopics.length === 0) {
        // Return empty progress structure to prevent infinite recursion if database is not seeded
        return NextResponse.json({
          userName: user?.name,
          streak: user?.streak || 0,
          overallProgress: 0,
          quantProgress: 0,
          varcProgress: 0,
          lrdiProgress: 0,
          topicProgress: {},
          recentAttempts: [],
          achievements: [],
          rawProgress: [],
          dailyGoalProgress: null,
          weakAreas: [],
          revisionPending: [],
          sectionTopicCaptions: { QUANT: "", VARC: "", LRDI: "" },
        });
      }

      await prisma.userProgress.createMany({
        skipDuplicates: true,
        data: allSubtopics.map((sub) => ({
          userId,
          subtopicId: sub.id,
          formulaSheetRead: false,
          practiceQuestionsCompleted: false,
          topicTestCompleted: false,
          revisionDone: false,
        })),
      });

      // Re-fetch directly assigning to progressRows
      progressRows = await prisma.userProgress.findMany({
        where: { userId },
        include: {
          subtopic: {
            include: {
              topic: true,
            },
          },
        },
      });
    }

    // Aggregate question-bank totals in PostgreSQL rather than transferring every ID.
    const [bankCounts, subtopicCategories] = await Promise.all([
      prisma.question.groupBy({ by: ["subtopicId"], where: { subtopicId: { not: null } }, _count: { _all: true } }),
      prisma.subtopic.findMany({ select: { id: true, topic: { select: { category: true } } } }),
    ]);
    const categoryBySubtopic = new Map(subtopicCategories.map(sub => [sub.id, sub.topic.category]));

    // Build topicProgress
    const topicProgress: Record<string, { total: number; completed: number }> = {};
    progressRows.forEach((row) => {
      topicProgress[row.subtopic.name] = { total: 4, completed: 0 }; // Legacy
    });

    // Fetch recent attempts
    const recentAttempts = await prisma.attempt.findMany({
      where: { userId },
      include: { 
        test: true,
        catPyqPaper: true,
      },
      orderBy: { completedAt: "desc" },
      take: 5,
    });

    // Fetch achievements
    const achievements = await prisma.achievement.findMany({
      where: { userId },
    });

    const dateStr = getLocalDateString();
    let dailyGoalProgress = await prisma.dailyGoalProgress.findUnique({
      where: {
        userId_date: {
          userId,
          date: dateStr,
        },
      },
    });

    if (!dailyGoalProgress) {
      const lastProgress = await prisma.dailyGoalProgress.findFirst({
        where: { userId },
        orderBy: { date: "desc" },
      });

      const quantGoal = lastProgress?.quantGoal ?? 10;
      const varcGoal = lastProgress?.varcGoal ?? 6;
      const lrdiGoal = lastProgress?.lrdiGoal ?? 4;

      try {
        dailyGoalProgress = await prisma.dailyGoalProgress.create({
          data: {
            userId,
            date: dateStr,
            quantGoal,
            varcGoal,
            lrdiGoal,
            quantSolved: 0,
            varcSolved: 0,
            lrdiSolved: 0,
          },
        });
      } catch (err: unknown) {
        if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
          dailyGoalProgress = await prisma.dailyGoalProgress.findUnique({
            where: {
              userId_date: {
                userId,
                date: dateStr,
              },
            },
          });
        } else {
          throw err;
        }
      }
    }

    // Fetch all attempt answers for this user to calculate subtopic accuracies
    const attemptAnswers = await prisma.attemptAnswer.findMany({
      where: {
        attempt: {
          userId,
        },
      },
      select: {
        questionId: true,
        isCorrect: true,
        selectedOptionId: true,
        titaAnswer: true,
        timeSpentSeconds: true,
      },
      orderBy: { id: "desc" }
    });

    const uniqueQuestionIds = Array.from(new Set(attemptAnswers.map((ans) => ans.questionId)));

    const questions = await prisma.question.findMany({
      where: {
        id: {
          in: uniqueQuestionIds,
        },
      },
      include: {
        options: true,
        subtopic: {
          include: {
            topic: true
          }
        }
      }
    });

    const questionMap = new Map(questions.map(q => [q.id, q]));
    const uniqueCorrectQIds = new Set(attemptAnswers.filter(a => a.isCorrect).map(a => a.questionId));
    const totals = { QUANT: 0, VARC: 0, LRDI: 0 };
    const correct = { QUANT: 0, VARC: 0, LRDI: 0 };
    const isCategory = (category: string | undefined): category is keyof typeof totals =>
      category === "QUANT" || category === "VARC" || category === "LRDI";
    for (const row of bankCounts) {
      const category = row.subtopicId ? categoryBySubtopic.get(row.subtopicId) : undefined;
      if (isCategory(category)) totals[category] += row._count._all;
    }
    for (const id of uniqueCorrectQIds) {
      const category = questionMap.get(id)?.subtopic?.topic.category;
      if (isCategory(category)) correct[category]++;
    }
    const percentage = (n: number, d: number) => d > 0 ? Math.round(n / d * 100) : 0;
    const overallProgress = percentage(correct.QUANT + correct.VARC + correct.LRDI, totals.QUANT + totals.VARC + totals.LRDI);
    const quantProgress = percentage(correct.QUANT, totals.QUANT);
    const varcProgress = percentage(correct.VARC, totals.VARC);
    const lrdiProgress = percentage(correct.LRDI, totals.LRDI);

    // Group answers by subtopic and populate revision queue
    const subtopicStats: Record<string, { total: number; correct: number; totalTime: number }> = {};
    const revisionQueue: { id: string; content: string; topic: string; category: string; userAnswer?: string; correctAnswer?: string }[] = [];
    const seenRevQ = new Set<string>();

    attemptAnswers.forEach((ans) => {
      const q = questionMap.get(ans.questionId);
      if (!q || !q.subtopicId) return;
      
      const subId = q.subtopicId;
      if (!subtopicStats[subId]) {
        subtopicStats[subId] = { total: 0, correct: 0, totalTime: 0 };
      }
      subtopicStats[subId].total += 1;
      subtopicStats[subId].totalTime += (ans.timeSpentSeconds || 0);
      
      if (ans.isCorrect) {
        subtopicStats[subId].correct += 1;
      } else {
        // Add to revision queue if wrong or skipped, up to limit
        if (!seenRevQ.has(q.id) && revisionQueue.length < 50) {
          seenRevQ.add(q.id);
          revisionQueue.push({
            id: q.id,
            content: q.content,
            topic: q.subtopic?.topic?.name || "Unknown",
            category: q.subtopic?.topic?.category || "Unknown",
            userAnswer: ans.selectedOptionId 
              ? q.options.find((o) => o.id === ans.selectedOptionId)?.content 
              : ans.titaAnswer || "(Skipped)",
            correctAnswer: q.options.find((o) => o.isCorrect)?.content
          });
        }
      }
    });

    // Determine all topic accuracies for performance page
    const allTopicAccuracies = progressRows
      .filter((row) => {
        const stats = subtopicStats[row.subtopicId];
        return stats && stats.total > 0;
      })
      .map((row) => {
        const stats = subtopicStats[row.subtopicId];
        const accuracy = Math.round((stats.correct / stats.total) * 100);
        const avgTime = Math.round(stats.totalTime / stats.total);
        return {
          subtopicId: row.subtopicId,
          name: row.subtopic.name,
          category: row.subtopic.topic.category,
          accuracy,
          avgTime,
          total: stats.total,
          correct: stats.correct,
        };
      })
      .sort((a, b) => b.accuracy - a.accuracy); // Highest to lowest

    // Determine weak areas: topicTestCompleted === true AND total >= 1 AND accuracy < 70
    const weakAreas = progressRows
      .filter((row) => {
        if (!row.topicTestCompleted) return false;
        const stats = subtopicStats[row.subtopicId];
        if (!stats || stats.total === 0) return false;
        const accuracy = Math.round((stats.correct / stats.total) * 100);
        return accuracy < 70;
      })
      .map((row) => {
        const stats = subtopicStats[row.subtopicId];
        const accuracy = Math.round((stats.correct / stats.total) * 100);
        return {
          subtopicId: row.subtopicId,
          name: row.subtopic.name,
          category: row.subtopic.topic.category,
          accuracy,
        };
      })
      .sort((a, b) => a.accuracy - b.accuracy); // sort by lowest accuracy first

    // Determine revision pending topics: revisionDone === false AND (practiceCompleted OR topicTestCompleted)
    const revisionPending = progressRows
      .filter((row) => !row.revisionDone && (row.practiceQuestionsCompleted || row.topicTestCompleted))
      .map((row) => ({
        subtopicId: row.subtopicId,
        name: row.subtopic.name,
        category: row.subtopic.topic.category,
      }));

    // Precompute topic list captions per section (QUANT/VARC/LRDI)
    const allTopics = await prisma.topic.findMany({
      select: {
        name: true,
        category: true,
      },
    });

    const getCaptionForCategory = (category: string) => {
      const names = allTopics.filter((t) => t.category === category).map((t) => t.name);
      if (names.length === 0) return "";
      const firstThree = names.slice(0, 3);
      const remainingCount = names.length - firstThree.length;
      return remainingCount > 0
        ? `${firstThree.join(", ")} +${remainingCount} more`
        : firstThree.join(", ");
    };

    const sectionTopicCaptions = {
      QUANT: getCaptionForCategory("QUANT"),
      VARC: getCaptionForCategory("VARC"),
      LRDI: getCaptionForCategory("LRDI"),
    };

    return NextResponse.json({
      userName: user?.name,
      streak: user?.streak || 0,
      overallProgress,
      quantProgress,
      varcProgress,
      lrdiProgress,
      topicProgress,
      recentAttempts,
      achievements,
      rawProgress: progressRows,
      dailyGoalProgress,
      weakAreas,
      allTopicAccuracies,
      revisionPending,
      sectionTopicCaptions,
      revisionQueue,
      subtopicStats,
    });
  } catch (error: unknown) {
    // The route wrapper records a privacy-safe status and duration.
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  return observeApi("/api/user/progress", "POST", () => handlePOST(req));
}

async function handlePOST(req: NextRequest) {
  try {
    const auth = await requireAuth();
    if (!auth.ok) return auth.response;
    const userId = auth.userId;

    const parsed = parseProgressUpdate(await req.json().catch(() => null));
    if (!parsed) return NextResponse.json({ error: "Invalid progress update" }, { status: 400 });
    const { subtopicId, field, value, questionsAnswered } = parsed;

    // Update progress row
    const progress = await prisma.userProgress.upsert({
      where: {
        userId_subtopicId: {
          userId,
          subtopicId,
        },
      },
      update: {
        [field]: value,
      },
      create: {
        userId,
        subtopicId,
        [field]: value,
      },
    });

    // Update Daily solved targets on practice completion
    if (field === "practiceQuestionsCompleted" && value === true) {
      const subtopic = await prisma.subtopic.findUnique({
        where: { id: subtopicId },
        include: {
          topic: true
        }
      });
      const category = subtopic?.topic?.category;
      if (category) {
        const dateStr = getLocalDateString();
        const incrementValue = questionsAnswered ?? 10;
        await prisma.dailyGoalProgress.upsert({
          where: {
            userId_date: {
              userId,
              date: dateStr,
            },
          },
          update: {
            ...(category === "QUANT" && { quantSolved: { increment: incrementValue } }),
            ...(category === "VARC" && { varcSolved: { increment: incrementValue } }),
            ...(category === "LRDI" && { lrdiSolved: { increment: incrementValue } }),
          },
          create: {
            userId,
            date: dateStr,
            quantGoal: 10,
            varcGoal: 6,
            lrdiGoal: 4,
            quantSolved: category === "QUANT" ? incrementValue : 0,
            varcSolved: category === "VARC" ? incrementValue : 0,
            lrdiSolved: category === "LRDI" ? incrementValue : 0,
          },
        });
      }
    }

    // Trigger achievements check
    // 1. First topic completed check
    const progressRows = await prisma.userProgress.findMany({
      where: { userId },
    });
    
    const fullyCompletedTopics = progressRows.filter(
      r => r.formulaSheetRead && r.practiceQuestionsCompleted && r.topicTestCompleted && r.revisionDone
    );

    if (fullyCompletedTopics.length >= 1) {
      const existingAch = await prisma.achievement.findFirst({
        where: { userId, title: "First Topic Completed" }
      });
      if (!existingAch) {
        await prisma.achievement.create({
          data: {
            title: "First Topic Completed",
            description: "Successfully finished a formula sheet and practice questions for one topic.",
            userId
          }
        });
      }
    }

    return NextResponse.json({ success: true, progress });
  } catch (error: unknown) {
    // The route wrapper records a privacy-safe status and duration.
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
