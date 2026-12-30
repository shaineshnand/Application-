import { choices, type Decision } from "../../content";
const reply = (body: object, status = 200) =>
  Response.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
const error = (error: string, status: number) => reply({ error }, status);
let windowStart = 0,
  attempts = 0;
export async function POST(req: Request) {
  const { RESEND_API_KEY, EMAIL_FROM, NOTIFY_EMAIL } = process.env;
  if (!RESEND_API_KEY || !EMAIL_FROM || !NOTIFY_EMAIL)
    return error("Email is not configured yet. Please let Shainesh know.", 503);
  if (
    req.headers.get("content-type")?.split(";")[0].trim() !==
      "application/json" ||
    Number(req.headers.get("content-length")) > 256
  )
    return error("Invalid request.", 400);
  const data = await req.json().catch(() => null);
  if (
    !data ||
    Object.keys(data).length !== 1 ||
    typeof data.decision !== "string" ||
    !Object.hasOwn(choices, data.decision)
  )
    return error("Invalid decision.", 400);
  if (Date.now() - windowStart >= 60000) {
    windowStart = Date.now();
    attempts = 0;
  }
  if (++attempts > 6)
    return error("Please wait one minute before trying again.", 429);
  const decision: Decision = data.decision;
  const timestamp = new Date().toISOString();
  const endpoint =
    process.env.NODE_ENV === "development" &&
    process.env.LOCAL_MAIL_TEST === "1"
      ? "http://127.0.0.1:4178/emails"
      : "https://api.resend.com/emails";
  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: "Bearer " + RESEND_API_KEY,
        "Content-Type": "application/json",
        "Idempotency-Key": "heart-application-001",
      },
      body: JSON.stringify({
        from: EMAIL_FROM,
        to: [NOTIFY_EMAIL],
        subject: "Application 001 · " + choices[decision],
        text: ["Application reference 001", choices[decision], timestamp].join(
          "\n",
        ),
      }),
      signal: AbortSignal.timeout(6500),
    });
    if (res.status === 409)
      return error(
        "A response for application 001 has already been submitted or is being processed. Please check with Shainesh.",
        409,
      );
    if (res.ok && (await res.json()).id)
      return reply({ decision, accepted: true });
    console.error("Resend did not confirm application 001", res.status);
  } catch {
    console.error("Resend request failed for application 001");
  }
  return error(
    "Email could not be confirmed. Please try again or contact Shainesh.",
    502,
  );
}
