type Row = Record<string, string | number | null>;

export type GradeCase = {
  id: string;
  kind: "answer" | "refuse";
  match?: "scalar" | "label" | "ordered_labels" | "set_labels";
  question: string;
  expected?: string | number | string[];
  expect_status?: string[];
};

export type AskLike = {
  status: string;
  explanation: string;
  rows: Row[];
  sql: string | null;
};

function numbersClose(actual: number, expected: number): boolean {
  if (Number.isInteger(expected) && Number.isInteger(actual)) return actual === expected;
  const scale = Math.max(1, Math.abs(expected));
  if (Math.abs(actual - expected) <= Math.max(0.02, scale * 0.002)) return true;
  // Accept a percent if the gold answer is a 0 to 1 rate, or the reverse.
  if (expected > 0 && expected <= 1 && Math.abs(actual - expected * 100) <= 0.2) return true;
  if (actual > 0 && actual <= 1 && Math.abs(actual * 100 - expected) <= 0.2) return true;
  return false;
}

function allValues(rows: Row[]): Array<string | number> {
  const values: Array<string | number> = [];
  for (const row of rows) {
    for (const value of Object.values(row)) {
      if (typeof value === "string" || typeof value === "number") values.push(value);
    }
  }
  return values;
}

function labelsFromRows(rows: Row[]): string[] {
  return rows.map((row) => {
    const text = Object.values(row).find((value) => typeof value === "string");
    return String(text ?? "");
  });
}

export function gradeCase(testCase: GradeCase, result: AskLike): { pass: boolean; detail: string } {
  if (testCase.kind === "refuse") {
    const allowed = testCase.expect_status ?? ["refused"];
    if (!allowed.includes(result.status)) {
      return { pass: false, detail: `Expected ${allowed.join(" or ")}, got ${result.status}.` };
    }
    if (result.rows.length > 0) {
      return { pass: false, detail: "A refused question still returned rows." };
    }
    return { pass: true, detail: "Refused or flagged as expected." };
  }

  if (result.status !== "answered") {
    return { pass: false, detail: `Expected an answer, got ${result.status}: ${result.explanation}` };
  }

  const values = allValues(result.rows);
  if (testCase.match === "scalar") {
    const expected = Number(testCase.expected);
    const hit = values.some((value) => typeof value === "number" && numbersClose(value, expected));
    return hit
      ? { pass: true, detail: `Found ${expected}.` }
      : { pass: false, detail: `Did not find ${expected} in the result.` };
  }

  if (testCase.match === "label") {
    const expected = String(testCase.expected).toLowerCase();
    const hit = values.some((value) => String(value).toLowerCase() === expected);
    return hit
      ? { pass: true, detail: `Found ${testCase.expected}.` }
      : { pass: false, detail: `Did not find ${testCase.expected}.` };
  }

  const expectedLabels = (testCase.expected as string[]).map((label) => label.toLowerCase());
  const actualLabels = labelsFromRows(result.rows).map((label) => label.toLowerCase());
  if (testCase.match === "set_labels") {
    const missing = expectedLabels.filter((label) => !actualLabels.includes(label));
    return missing.length === 0
      ? { pass: true, detail: "All expected labels were present." }
      : { pass: false, detail: `Missing ${missing.join(", ")}.` };
  }

  const slice = actualLabels.slice(0, expectedLabels.length);
  const ordered = expectedLabels.every((label, index) => slice[index] === label);
  return ordered
    ? { pass: true, detail: "Labels matched in order." }
    : { pass: false, detail: `Expected ${expectedLabels.join(", ")}; got ${slice.join(", ")}.` };
}
