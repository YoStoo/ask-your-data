import { answerQuestion } from "@/lib/ask";
import { allowRequest } from "@/lib/rate-limit";

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (!allowRequest(ip)) {
    return Response.json(
      { status: "error", explanation: "Too many questions in a short time. Wait a minute and try again." },
      { status: 429 },
    );
  }

  let body: { question?: unknown };
  try {
    body = (await request.json()) as { question?: unknown };
  } catch {
    return Response.json({ status: "error", explanation: "Send a JSON body with a question." }, { status: 400 });
  }

  if (typeof body.question !== "string") {
    return Response.json({ status: "error", explanation: "Send a question as text." }, { status: 400 });
  }

  const result = await answerQuestion(body.question);
  return Response.json(result);
}
