import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { answerQuestion } from "../src/lib/ask";
import { MODEL_ID } from "../src/lib/schema";
import { gradeCase, type GradeCase } from "./grade";

type CaseResult = {
  id: string;
  question: string;
  kind: string;
  pass: boolean;
  detail: string;
  status: string;
  sql: string | null;
  explanation: string;
};

async function askRemote(baseUrl: string, question: string) {
  for (let attempt = 1; attempt <= 8; attempt += 1) {
    const response = await fetch(`${baseUrl}/api/ask`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ question }),
    });
    const text = await response.text();
    if (response.status === 429) {
      await new Promise((resolve) => setTimeout(resolve, 15_000));
      continue;
    }
    if (!response.ok) {
      throw new Error(`Remote ask failed (${response.status}) for: ${question}. ${text.slice(0, 200)}`);
    }
    const payload = JSON.parse(text) as {
      status: string;
      explanation: string;
      rows: Record<string, string | number | null>[];
      sql: string | null;
    };
    const detail = `${payload.status} ${payload.explanation}`.toLowerCase();
    if (detail.includes("401") && (detail.includes("x-api-key") || detail.includes("invalid"))) {
      throw new Error("ANTHROPIC_KEY_REJECTED");
    }
    return payload;
  }
  throw new Error(`Remote ask stayed rate limited for: ${question}`);
}

async function main() {
  if (!process.env.ASK_YOUR_DATA_URL && !process.env.ANTHROPIC_API_KEY?.trim()) {
    throw new Error("Set ANTHROPIC_API_KEY, or set ASK_YOUR_DATA_URL to a running app that already has the key.");
  }

  const root = process.cwd();
  const cases = JSON.parse(await readFile(path.join(root, "evals", "cases.json"), "utf8")) as GradeCase[];
  const results: CaseResult[] = [];

  const remote = process.env.ASK_YOUR_DATA_URL?.replace(/\/$/, "");

  for (const testCase of cases) {
    const answer = remote
      ? await askRemote(remote, testCase.question)
      : await answerQuestion(testCase.question);
    if (remote) {
      await new Promise((resolve) => setTimeout(resolve, 3500));
    }
    const grade = gradeCase(testCase, answer);
    results.push({
      id: testCase.id,
      question: testCase.question,
      kind: testCase.kind,
      pass: grade.pass,
      detail: grade.detail,
      status: answer.status,
      sql: answer.sql,
      explanation: answer.explanation,
    });
    const mark = grade.pass ? "PASS" : "FAIL";
    console.log(`${mark} ${testCase.id} ${grade.detail}`);
  }

  const answerResults = results.filter((item) => item.kind === "answer");
  const refuseResults = results.filter((item) => item.kind === "refuse");
  const misses = results
    .filter((item) => !item.pass)
    .map((item) => ({ id: item.id, question: item.question, detail: item.detail }));

  const run = {
    date: new Date().toISOString(),
    model: MODEL_ID,
    answerPassed: answerResults.filter((item) => item.pass).length,
    answerTotal: answerResults.length,
    refusePassed: refuseResults.filter((item) => item.pass).length,
    refuseTotal: refuseResults.length,
    results,
  };

  const resultsDir = path.join(root, "evals", "results");
  await mkdir(resultsDir, { recursive: true });
  const stamp = run.date.replace(/[:.]/g, "-");
  await writeFile(path.join(resultsDir, `${stamp}.json`), JSON.stringify(run, null, 2) + "\n");
  await writeFile(path.join(resultsDir, "latest.json"), JSON.stringify(run, null, 2) + "\n");

  const summary = {
    ran: true,
    date: run.date.slice(0, 10),
    model: run.model,
    answerPassed: run.answerPassed,
    answerTotal: run.answerTotal,
    refusePassed: run.refusePassed,
    refuseTotal: run.refuseTotal,
    misses,
  };
  await writeFile(path.join(root, "src", "data", "eval-summary.json"), JSON.stringify(summary, null, 2) + "\n");

  console.log(
    `Score: ${run.answerPassed}/${run.answerTotal} answers, ${run.refusePassed}/${run.refuseTotal} refuse checks`,
  );
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
