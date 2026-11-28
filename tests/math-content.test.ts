import assert from "node:assert/strict";
import { test } from "node:test";
import { renderMathContent } from "../src/lib/math-content";
test("question text cannot create arbitrary HTML elements", () => {
  const result = renderMathContent('<img src=x onerror="alert(1)"> & 2 < 3');
  assert.equal(result, '&lt;img src=x onerror=&quot;alert(1)&quot;&gt; &amp; 2 &lt; 3');
});
test("math is rendered once and normal text stays escaped", () => {
  const result = renderMathContent('Find $x^2$ if $x=2$. <b>Answer</b>');
  assert.match(result, /class="katex"/);
  assert.match(result, /&lt;b&gt;Answer&lt;\/b&gt;/);
  assert.equal((result.match(/class="katex"/g) ?? []).length, 2);
});
