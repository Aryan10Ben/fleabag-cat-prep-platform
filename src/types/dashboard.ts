export interface DashboardAttempt {
  id: string;
  test?: { name: string } | null;
  catPyqPaper?: { title: string } | null;
  score: number;
  accuracy: number;
  timeSpent: number;
  percentile: number;
}
export interface DashboardGoal {
  quantSolved: number; varcSolved: number; lrdiSolved: number;
  quantGoal: number; varcGoal: number; lrdiGoal: number;
}
export interface DashboardProgress {
  overallProgress: number; quantProgress: number; varcProgress: number; lrdiProgress: number;
  streak: number;
  recentAttempts: DashboardAttempt[];
  achievements: { id: string; title: string; description: string }[];
  dailyGoalProgress?: DashboardGoal | null;
}
export interface DashboardAnalytics {
  analytics?: {
    pyqMocksTaken?: number; bestScore?: number; averageScore?: number;
    bestPercentile?: number; strongestSection?: string | null; weakestSection?: string | null;
  };
}
