# Ask Your Data

Ask a plain English business question and get the SQL, a chart, a table, and a short answer from a sample online store.

![Ask Your Data home screen](public/screenshot.png)

## How well it works

On 2027-01-01, `claude-sonnet-5-6` was run against the live app at https://ask-your-data.apps.grok.bot.

| Check | Result |
| --- | --- |
| Known-answer questions | 30 of 30 passed |
| Refuse or cannot-answer checks | 6 of 6 passed |
| Misses | None in this run |

The saved run is `evals/results/latest.json`. It records the date, the model, and the result for every case.

## How it works

1. You type a question, such as which products had the most late shipments last quarter.
2. Claude reads the store schema and writes one read-only SQL query.
3. The app checks that the query can only read, then runs it on the sample database.
4. The page shows the SQL, a chart when the result has labels and numbers, and the table.
5. Claude explains the result in one or two sentences, using only the rows that came back.

If the question cannot be answered from this data, the app says so. If the question asks to change data, the app refuses.

The sample store snapshot is dated 2027-01-01. Last quarter means October 1 through December 31, 2026. The data includes customers, products, orders, inventory, warehouses, and shipments.

## Safety

- The database opens read only.
- Only one SELECT or WITH query is allowed.
- Results are capped at 100 rows.
- A query that runs too long is stopped.
- Prompt injection and write requests are refused. The test suite checks that a drop-table request cannot change the data.

## Run locally

You need Node 22 or newer and an Anthropic API key.

```bash
npm install
export ANTHROPIC_API_KEY=your_key_here
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

To rebuild the sample database and recompute the known eval answers:

```bash
npm run data
```

## Rerun the evals

The eval set has 30 questions with answers computed from the sample database, plus 6 questions that should be refused or flagged.

```bash
export ANTHROPIC_API_KEY=your_key_here
npm run eval
```

Each run is saved in `evals/results/` with the date, the model, and the result for every case.

To run the same checks against a live app that already has the key:

```bash
ASK_YOUR_DATA_URL=https://ask-your-data.apps.grok.bot npm run eval
```

## Tech stack

- Next.js, React, and TypeScript
- SQLite sample database
- Anthropic Claude (`claude-sonnet-5-6`)
- A read-only query guard, row limit, and timeout
- An eval runner with known answers

## Data note

This app uses generated sample data. It is not a real store and it does not contain customer records from a live business.
