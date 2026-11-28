import Link from "next/link";
import { ArrowUpRight, Clock } from "lucide-react";
import type { DashboardAttempt } from "@/types/dashboard";

export default function RecentMockPerformance({ recentAttempts }: { recentAttempts: DashboardAttempt[] }) {
  return (
    <div className="bg-white dark:bg-slate-950 p-6 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-lg font-bold tracking-tight">Recent Mock Performance</h2>
        <Link href="/performance" className="text-xs font-semibold text-indigo-600 hover:underline flex items-center gap-1">
          All Scores <ArrowUpRight className="h-3 w-3" />
        </Link>
      </div>
      
      {recentAttempts.length === 0 ? (
        <div className="p-8 border border-dashed rounded-xl flex flex-col items-center justify-center text-center text-slate-400 dark:text-slate-600 space-y-3">
          <Clock className="h-8 w-8" />
          <div>
            <p className="text-sm font-bold">No Mock Attempts Recorded Yet</p>
            <p className="text-xs mt-1">Start by taking a Full Mock Test to track metrics.</p>
          </div>
          <Link
            href="/mock-tests"
            className="px-4 py-2 bg-indigo-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold"
          >
            Take a Mock Test
          </Link>
        </div>
      ) : (
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {recentAttempts.map((attempt) => (
            <div key={attempt.id} className="py-3.5 flex items-center justify-between first:pt-0 last:pb-0">
              <div className="space-y-1">
                <p className="text-sm font-bold text-slate-800 dark:text-slate-200">
                  {attempt.test?.name || attempt.catPyqPaper?.title || "Practice Attempt"}
                </p>
                <div className="flex items-center gap-3 text-xs text-slate-400">
                  <span>Score: <strong className="text-slate-700 dark:text-slate-350">{attempt.score}</strong></span>
                  <span>•</span>
                  <span>Accuracy: <strong className="text-slate-700 dark:text-slate-350">{attempt.accuracy}%</strong></span>
                  <span>•</span>
                  <span>Time: {Math.round(attempt.timeSpent / 60)} mins</span>
                </div>
              </div>

              <div className="text-right shrink-0">
                <span className="text-sm font-black text-indigo-600 dark:text-indigo-400">{attempt.percentile}%ile</span>
                <p className="text-xs tracking-wide text-slate-400 mt-1">Estimated</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
