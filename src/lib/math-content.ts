import katex from "katex";

function escapeText(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

/** Treat authored text as text; only the trusted math renderer emits HTML. */
export function renderMathContent(text: string): string {
  if (!text) return "";
  let html = "";
  let offset = 0;
  for (const match of text.matchAll(/\$\$([\s\S]+?)\$\$|\$([^$\n]+?)\$/g)) {
    const start = match.index ?? 0;
    html += escapeText(text.slice(offset, start));
    const tex = match[1] ?? match[2];
    try {
      html += katex.renderToString(tex, {
        displayMode: match[1] !== undefined,
        throwOnError: false,
        trust: false,
        maxExpand: 1000,
      });
    } catch {
      html += escapeText(match[0]);
    }
    offset = start + match[0].length;
  }
  return html + escapeText(text.slice(offset));
}
