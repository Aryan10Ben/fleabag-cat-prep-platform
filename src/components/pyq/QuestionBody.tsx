import type { Dispatch, SetStateAction } from "react";
import MathRenderer from "./MathRenderer";
import type { AnswerState, Question } from "./exam-types";

export default function QuestionBody({
  currentQ,
  qState,
  setAnswers,
  currentIndex,
  onNext,
  large,
}: {
  currentQ: Question;
  qState: AnswerState | null;
  setAnswers: Dispatch<SetStateAction<Record<string, AnswerState>>>;
  currentIndex: number;
  onNext: () => void;
  large?: boolean;
}) {
  if (!qState) return null;
  return (
    <div className={`flex flex-col justify-between h-full ${large ? "" : "bg-white rounded-lg border p-4"}`}>
      <div className="space-y-3">
        <span className="text-xs tracking-wide font-bold text-slate-400">Q{currentIndex + 1} · {currentQ.difficulty} · {currentQ.type}</span>
        <MathRenderer content={currentQ.content} className={large ? "text-base" : "text-sm"} />
        {currentQ.imageUrl && <img src={currentQ.imageUrl} alt="Question" className="max-w-full rounded border" />}
        <div className="space-y-2 pt-2">
          {currentQ.type === "MCQ" ? (
            currentQ.options.map((opt) => (
              <button
                key={opt.id}
                onClick={() =>
                  setAnswers((prev) => ({
                    ...prev,
                    [currentQ.id]: { ...prev[currentQ.id], selectedOptionId: opt.id, isMarkedReview: false },
                  }))
                }
                className={`w-full p-3 rounded-lg border text-left text-sm ${
                  qState.selectedOptionId === opt.id ? "border-indigo-600 bg-indigo-50 font-semibold" : "border-slate-200 hover:bg-slate-50"
                }`}
              >
                {opt.content}
              </button>
            ))
          ) : (
            <input
              type="text"
              value={qState.titaAnswer}
              onChange={(e) =>
                setAnswers((prev) => ({
                  ...prev,
                  [currentQ.id]: { ...prev[currentQ.id], titaAnswer: e.target.value },
                }))
              }
              placeholder="Type In The Answer (TITA)"
              className="w-full max-w-xs px-3 py-2 border rounded-lg text-sm"
            />
          )}
        </div>
      </div>
      <div className="flex justify-between pt-4 border-t mt-4 gap-2">
        <button
          onClick={() =>
            setAnswers((prev) => ({
              ...prev,
              [currentQ.id]: { ...prev[currentQ.id], selectedOptionId: null, titaAnswer: "", isMarkedReview: false },
            }))
          }
          className="px-3 py-1.5 border text-xs font-bold rounded-lg"
        >
          Clear
        </button>
        <button
          onClick={() => {
            setAnswers((prev) => ({ ...prev, [currentQ.id]: { ...prev[currentQ.id], isMarkedReview: true } }));
            onNext();
          }}
          className="px-3 py-1.5 bg-amber-600 text-white text-xs font-bold rounded-lg"
        >
          Mark & Next
        </button>
      </div>
    </div>
  );
}
