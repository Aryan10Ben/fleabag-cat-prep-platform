/** Evaluate the calculator's supported arithmetic grammar without executing JavaScript. */
export function evaluateCalculator(expression: string): number {
  if (!expression || expression.length > 256) throw new Error("Invalid expression");
  let pos = 0;
  function number(): number {
    let sign = 1;
    if (expression[pos] === "+" || expression[pos] === "-") {
      if (expression[pos++] === "-") sign = -1;
    }
    const match = /^(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?/.exec(expression.slice(pos));
    if (!match) throw new Error("Invalid number");
    pos += match[0].length;
    return sign * Number(match[0]);
  }
  function product(): number {
    let value = number();
    while (expression[pos] === "*" || expression[pos] === "/") {
      const operator = expression[pos++];
      const right = number();
      value = operator === "*" ? value * right : value / right;
      if (!Number.isFinite(value)) throw new Error("Invalid result");
    }
    return value;
  }
  let value = product();
  while (expression[pos] === "+" || expression[pos] === "-") {
    const operator = expression[pos++];
    const right = product();
    value = operator === "+" ? value + right : value - right;
  }
  if (pos !== expression.length || !Number.isFinite(value)) throw new Error("Invalid expression");
  return value;
}
