import type { CatSection } from "@/lib/pyq/constants";

export type AnswerState = {
  selectedOptionId: string | null;
  titaAnswer: string;
  isMarkedReview: boolean;
  visited: boolean;
  section: CatSection;
};

export type Question = {
  id: string;
  content: string;
  type: string;
  difficulty: string;
  section: CatSection;
  order: number;
  options: { id: string; content: string }[];
  rcPassage?: { title: string; content: string } | null;
  lrdiSet?: { title: string; description: string } | null;
  tableJson?: string | null;
  imageUrl?: string | null;
};

export type Paper = { id: string; title: string; year: number; slot: number; sections: { section: CatSection; questions: Omit<Question, "section">[] }[] };
