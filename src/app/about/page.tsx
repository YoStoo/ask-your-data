import Link from "next/link";
import { Footer } from "@/components/Footer";
import summary from "@/data/eval-summary.json";
import { AS_OF_DATE, SCHEMA_TEXT } from "@/lib/schema";

type EvalSummary = {
  ran: boolean;
  date?: string;
  model?: string;
  answerPassed?: number;
  answerTotal?: number;
  refusePassed?: number;
  refuseTotal?: number;
  misses?: { id: string; question: string; detail: string }[];
};

export default function AboutPage() {
  const evalSummary = summary as EvalSummary;

  return (
    <div className="flex min-h-full flex-col bg-[#f4f1ea] text-[#1c2430]">
      <header className="border-b border-[#e4ddd0] bg-[#f7f3eb]">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between px-4 py-4">
          <Link href="/" className="text-sm font-medium text-[#1d4f4c] hover:underline">
            Ask Your Data
          </Link>
          <span className="text-sm text-[#6b645a]">About</span>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 space-y-8 px-4 py-8">
        <section className="space-y-3">
          <h1 className="text-3xl font-semibold tracking-tight">How Ask Your Data works</h1>
          <p className="max-w-2xl leading-7 text-[#4d473f]">
            A visitor asks a business question in plain English. Claude writes one read-only SQL query for the sample
            store. The app checks that the query can only read, runs it, then asks Claude to explain the result in one
            or two sentences.
          </p>
        </section>

        <section className="rounded-3xl border border-[#e4ddd0] bg-white p-5 sm:p-6">
          <h2 className="text-xl font-semibold">How well it works</h2>
          {evalSummary.ran ? (
            <div className="mt-4 space-y-3 text-sm leading-6 text-[#3f3a33]">
              <p>
                On {evalSummary.date}, {evalSummary.model} answered {evalSummary.answerPassed} of {evalSummary.answerTotal}{" "}
                scored questions correctly and handled {evalSummary.refusePassed} of {evalSummary.refuseTotal} refuse or
                cannot-answer checks.
              </p>
              {evalSummary.misses && evalSummary.misses.length > 0 ? (
                <ul className="list-disc space-y-1 pl-5">
                  {evalSummary.misses.slice(0, 2).map((miss) => (
                    <li key={miss.id}>
                      {miss.question} {miss.detail}
                    </li>
                  ))}
                </ul>
              ) : (
                <p>This run had no misses.</p>
              )}
            </div>
          ) : (
            <p className="mt-3 text-sm leading-6 text-[#3f3a33]">
              The eval score is published here only after a real run against the sample store. No score is shown yet.
            </p>
          )}
        </section>

        <section className="rounded-3xl border border-[#e4ddd0] bg-white p-5 sm:p-6">
          <h2 className="text-xl font-semibold">Safety</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-[#3f3a33]">
            <li>The database opens read only.</li>
            <li>Only a single SELECT or WITH query is allowed.</li>
            <li>Results are capped at 100 rows, and a query that runs too long is stopped.</li>
            <li>Requests to change data are refused, including prompt injection attempts.</li>
          </ul>
        </section>

        <section className="rounded-3xl border border-[#e4ddd0] bg-white p-5 sm:p-6">
          <h2 className="text-xl font-semibold">Sample data</h2>
          <p className="mt-3 text-sm leading-6 text-[#3f3a33]">
            The store snapshot is dated {AS_OF_DATE}. It includes customers, products, orders, inventory, warehouses, and
            shipments. Last quarter means October 1 through December 31, 2026.
          </p>
          <pre className="mt-4 overflow-x-auto whitespace-pre-wrap rounded-2xl bg-[#f7f3eb] p-4 text-xs leading-5 text-[#3f3a33]">
            {SCHEMA_TEXT}
          </pre>
        </section>
      </main>
      <Footer />
    </div>
  );
}
