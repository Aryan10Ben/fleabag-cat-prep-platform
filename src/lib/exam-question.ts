/** Project an exam-mode question without sending its answer key to the browser. */
export function toExamQuestion<T extends { type: string; solution: string; options: { id: string; content: string; isCorrect: boolean }[] }>(question: T) {
  const { solution: _solution, options, ...rest } = question;
  return {
    ...rest,
    options: question.type === "TITA" ? [] : options.map(({ id, content }) => ({ id, content })),
  };
}
