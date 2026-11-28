"use client";

import { useCallback, useEffect, useState } from "react";
import type { TopicWithSubtopics } from "@/types/api";

type Category = "QUANT" | "VARC" | "LRDI";
type ProgressField = "formulaSheetRead" | "practiceQuestionsCompleted" | "topicTestCompleted" | "revisionDone";
type Progress = Record<ProgressField, boolean>;
type TopicsResponse = { topics: TopicWithSubtopics[]; userProgress: (Progress & { subtopicId: string })[] };

const fields: ProgressField[] = ["formulaSheetRead", "practiceQuestionsCompleted", "topicTestCompleted", "revisionDone"];
const emptyProgress: Progress = { formulaSheetRead: false, practiceQuestionsCompleted: false, topicTestCompleted: false, revisionDone: false };

export function useStudyProgress(category: Category) {
  const [topics, setTopics] = useState<TopicWithSubtopics[]>([]);
  const [progressMap, setProgressMap] = useState<Record<string, Progress>>({});
  const [percentage, setPercentage] = useState(0);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const response = await fetch(`/api/topics?category=${category}`);
      if (!response.ok) return;
      const data: TopicsResponse = await response.json();
      const progress: Record<string, Progress> = {};
      for (const row of data.userProgress) progress[row.subtopicId] = row;
      let total = 0;
      let completed = 0;
      for (const topic of data.topics) {
        for (const subtopic of topic.subtopics) {
          total += fields.length;
          for (const field of fields) {
            if (progress[subtopic.id]?.[field]) completed++;
          }
        }
      }
      setTopics(data.topics);
      setProgressMap(progress);
      setPercentage(total ? Math.round(completed / total * 100) : 0);
    } catch (error) {
      console.error("Failed to load study progress", error);
    } finally {
      setLoading(false);
    }
  }, [category]);

  useEffect(() => { void refresh(); }, [refresh]);

  async function toggleCheck(subtopicId: string, field: ProgressField) {
    const previous = progressMap[subtopicId] || emptyProgress;
    const value = !previous[field];
    setProgressMap(prev => ({ ...prev, [subtopicId]: { ...previous, [field]: value } }));
    try {
      const response = await fetch("/api/user/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subtopicId, field, value }),
      });
      if (response.ok) {
        void refresh();
        return;
      }
    } catch (error) {
      console.error("Failed to update study progress", error);
    }
    setProgressMap(prev => ({ ...prev, [subtopicId]: previous }));
  }

  return { topics, progressMap, percentage, loading, toggleCheck };
}
