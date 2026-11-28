export type MockAnswerState = {
  selectedOptionId: string | null;
  titaAnswer: string;
  isMarkedReview: boolean;
  visited: boolean;
};

export type MockQuestion = {
  id: string;
  type: string;
  difficulty: string;
  content: string;
  options: { id: string; content: string }[];
  subtopic?: { topic?: { category: string } | null } | null;
  rcPassage?: { title: string; content: string } | null;
  lrdiSet?: { title: string; description: string } | null;
};

export type MockTestDetails = { id: string; name: string; duration: number; category: string; type: string };
