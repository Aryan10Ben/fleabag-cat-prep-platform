"use client";

import React from "react";
import { renderMathContent } from "@/lib/math-content";

export default function MathRenderer({
  content,
  className = "",
}: {
  content: string;
  className?: string;
}) {
  const html = renderMathContent(content);
  return (
    <div
      className={`prose prose-sm max-w-none dark:prose-invert ${className}`}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
