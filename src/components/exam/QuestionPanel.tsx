import type { MockAnswerState, MockQuestion } from "@/types/exam";

export default function QuestionPanel({
  currentIndex,
  currentQuestion,
  qState,
  large,
  onSelectOption,
  onTita,
  onClear,
  onMarkReview,
}: {
  currentIndex: number;
  currentQuestion: MockQuestion;
  qState: MockAnswerState;
  large?: boolean;
  onSelectOption: (id: string) => void;
  onTita: (val: string) => void;
  onClear: () => void;
  onMarkReview: () => void;
}) {
  return (
    <div className={`flex flex-col justify-between h-full ${large ? "" : "rounded-lg border bg-white p-5 shadow-sm"}`}>
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <span className="text-xs tracking-wide font-bold text-slate-400 uppercase">Question {currentIndex + 1}</span>
          <span
            className={`text-xs tracking-wide font-bold px-2 py-0.5 rounded uppercase ${
              currentQuestion.difficulty === "EASY"
                ? "bg-emerald-100 text-emerald-700"
                : currentQuestion.difficulty === "MEDIUM"
                ? "bg-indigo-100 text-blue-700"
                : "bg-red-100 text-red-700"
            }`}
          >
            {currentQuestion.difficulty}
          </span>
          {currentQuestion.type === "TITA" && (
            <span className="text-xs tracking-wide font-bold px-2 py-0.5 rounded uppercase bg-amber-100 text-amber-700">
              TITA
            </span>
          )}
        </div>
        <h3 className={`font-semibold leading-relaxed ${large ? "text-lg" : "text-sm"}`}>
          {currentQuestion.content}
        </h3>
        <div className="space-y-2 pt-2">
          {currentQuestion.type === "MCQ" ? (
            currentQuestion.options.map((opt) => (
              <button
                key={opt.id}
                onClick={() => onSelectOption(opt.id)}
                className={`w-full p-3 rounded-lg border text-left text-sm transition-all ${
                  qState.selectedOptionId === opt.id
                    ? "border-indigo-600 bg-indigo-50 text-blue-800 font-semibold"
                    : "border-slate-200 hover:bg-slate-50"
                }`}
              >
                {opt.content}
              </button>
            ))
          ) : (
            <input
              type="text"
              value={qState.titaAnswer}
              onChange={(e) => onTita(e.target.value)}
              placeholder="Enter numerical answer (TITA)"
              className="w-full max-w-xs px-3 py-2 text-sm border rounded-lg focus:border-indigo-500 focus:outline-none"
            />
          )}
        </div>
      </div>
      <div className="flex justify-between items-center pt-4 border-t gap-2 mt-4">
        <button onClick={onClear} className="px-3 py-1.5 border text-xs tracking-wide font-bold rounded-lg hover:bg-slate-50">
          Clear Response
        </button>
        <button
          onClick={onMarkReview}
          className="px-3 py-1.5 bg-amber-600 hover:bg-amber-500 text-white text-xs tracking-wide font-bold rounded-lg"
        >
          Mark for Review & Next
        </button>
      </div>
    </div>
  );
}
