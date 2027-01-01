"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { EXAMPLE_QUESTIONS } from "@/lib/schema";

type ChartSpec = {
  type: "bar" | "none";
  labelColumn: string | null;
  valueColumn: string | null;
};

type AskResponse = {
  status: "answered" | "refused" | "cannot_answer" | "error";
  question: string;
  sql: string | null;
  explanation: string;
  columns: string[];
  rows: Record<string, string | number | null>[];
  chart: ChartSpec;
};

function formatCell(value: string | number | null): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "number") {
    return Number.isInteger(value) ? String(value) : value.toLocaleString("en-US", { maximumFractionDigits: 2 });
  }
  return value;
}

function BarChart({ result }: { result: AskResponse }) {
  const labelColumn = result.chart.labelColumn;
  const valueColumn = result.chart.valueColumn;
  if (result.chart.type !== "bar" || !labelColumn || !valueColumn) return null;

  const points = result.rows.slice(0, 12).map((row) => ({
    label: String(row[labelColumn] ?? ""),
    value: Number(row[valueColumn] ?? 0),
  }));
  const max = Math.max(...points.map((point) => Math.abs(point.value)), 1);

  return (
    <div className="space-y-3" aria-label="Result chart">
      {points.map((point) => (
        <div key={point.label} className="grid grid-cols-[minmax(0,9rem)_1fr_auto] items-center gap-3 text-sm">
          <span className="truncate text-[#3f3a33]" title={point.label}>
            {point.label}
          </span>
          <div className="h-3 overflow-hidden rounded-full bg-[#efe8db]">
            <div
              className="h-full rounded-full bg-[#1f6f6a]"
              style={{ width: `${Math.max(4, (Math.abs(point.value) / max) * 100)}%` }}
            />
          </div>
          <span className="tabular-nums text-[#1d4f4c]">{formatCell(point.value)}</span>
        </div>
      ))}
    </div>
  );
}

export function AskApp() {
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AskResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [claudeReady, setClaudeReady] = useState(true);

  useEffect(() => {
    void fetch("/api/status")
      .then((response) => response.json())
      .then((payload: { claudeReady?: boolean }) => setClaudeReady(Boolean(payload.claudeReady)))
      .catch(() => setClaudeReady(false));
  }, []);

  const statusLabel = useMemo(() => {
    if (!result) return null;
    if (result.status === "answered") return "Answered from the sample store";
    if (result.status === "refused") return "Request refused";
    if (result.status === "cannot_answer") return "Cannot answer from this data";
    return "Could not finish";
  }, [result]);

  async function ask(nextQuestion: string) {
    const trimmed = nextQuestion.trim();
    if (!trimmed || loading) return;
    setQuestion(trimmed);
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/ask", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ question: trimmed }),
      });
      const payload = (await response.json()) as AskResponse & { explanation?: string };
      if (!response.ok && !payload.explanation) {
        throw new Error("The question could not be sent.");
      }
      setResult({
        status: payload.status ?? "error",
        question: payload.question ?? trimmed,
        sql: payload.sql ?? null,
        explanation: payload.explanation ?? "No explanation came back.",
        columns: payload.columns ?? [],
        rows: payload.rows ?? [],
        chart: payload.chart ?? { type: "none", labelColumn: null, valueColumn: null },
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    void ask(question);
  }

  return (
    <div className="space-y-6">
      {!claudeReady && (
        <p className="rounded-2xl border border-[#e2c98a] bg-[#fff8e8] px-4 py-3 text-sm text-[#6a5420]">
          The sample store is ready. Claude still needs an Anthropic API key before questions can be turned into SQL.
        </p>
      )}

      <form onSubmit={onSubmit} className="rounded-3xl border border-[#e4ddd0] bg-white p-4 shadow-sm sm:p-6">
        <label htmlFor="question" className="mb-2 block text-sm font-medium text-[#3f3a33]">
          Ask a question about the store
        </label>
        <textarea
          id="question"
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          rows={3}
          maxLength={500}
          placeholder="Which 5 products had the most late shipments last quarter?"
          className="w-full resize-y rounded-2xl border border-[#ddd4c6] bg-[#fbf8f3] px-4 py-3 text-base text-[#1c2430] outline-none ring-[#1f6f6a] focus:ring-2"
        />
        <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-[#6b645a]">Read only. The app will not change store data.</p>
          <button
            type="submit"
            disabled={loading || !question.trim()}
            className="rounded-full bg-[#1f6f6a] px-5 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "Working..." : "Ask"}
          </button>
        </div>
      </form>

      <div className="flex flex-wrap gap-2">
        {EXAMPLE_QUESTIONS.map((example) => (
          <button
            key={example}
            type="button"
            onClick={() => void ask(example)}
            className="rounded-full border border-[#ddd4c6] bg-white px-3 py-1.5 text-left text-sm text-[#3f3a33] hover:border-[#1f6f6a]"
          >
            {example}
          </button>
        ))}
      </div>

      {error && <p className="rounded-2xl bg-[#fdecec] px-4 py-3 text-sm text-[#8a2b2b]">{error}</p>}

      {result && (
        <section className="space-y-4 rounded-3xl border border-[#e4ddd0] bg-white p-4 shadow-sm sm:p-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[#1f6f6a]">{statusLabel}</p>
            <p className="mt-2 text-lg leading-7 text-[#1c2430]">{result.explanation}</p>
          </div>

          {result.rows.length > 0 && <BarChart result={result} />}

          {result.rows.length > 0 && (
            <div className="overflow-x-auto rounded-2xl border border-[#efe8db]">
              <table className="min-w-full text-left text-sm">
                <thead className="bg-[#f7f3eb] text-[#5c564c]">
                  <tr>
                    {result.columns.map((column) => (
                      <th key={column} className="px-3 py-2 font-medium">
                        {column}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {result.rows.map((row, index) => (
                    <tr key={index} className="border-t border-[#efe8db]">
                      {result.columns.map((column) => (
                        <td key={column} className="px-3 py-2 tabular-nums text-[#1c2430]">
                          {formatCell(row[column])}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {result.sql && (
            <details className="rounded-2xl bg-[#f7f3eb] px-4 py-3">
              <summary className="cursor-pointer text-sm font-medium text-[#1d4f4c]">Show SQL</summary>
              <pre className="mt-3 overflow-x-auto whitespace-pre-wrap text-xs leading-5 text-[#1c2430]">{result.sql}</pre>
            </details>
          )}
        </section>
      )}
    </div>
  );
}
