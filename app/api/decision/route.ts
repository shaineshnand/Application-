import { timingSafeEqual } from "node:crypto";
import { choices, type Decision } from "../../content";
const reply = (body: object, status = 200) =>
  Response.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
const error = (error: string, status: number) => reply({ error }, status);
function authorize(req: Request) {
  const key = process.env.RECRUITER_TOKEN;
  if (
    !key ||
    key.length < 32 ||
    !process.env.SUPABASE_URL ||
    !process.env.SUPABASE_SERVICE_ROLE_KEY
  )
    return error("Decision storage isn’t configured yet.", 503);
  const given = Buffer.from(req.headers.get("authorization") || ""),
    expected = Buffer.from("Bearer " + key);
  if (given.length !== expected.length || !timingSafeEqual(given, expected))
    return error("Open your private recruiter link to review a decision.", 403);
}
async function db(path: string, method = "GET", body?: object) {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY!;
  const res = await fetch(process.env.SUPABASE_URL + "/rest/v1/" + path, {
    method,
    headers: {
      apikey: key,
      ...(key.startsWith("sb_secret_")
        ? {}
        : { Authorization: "Bearer " + key }),
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(7000),
  });
  if (!res.ok) throw Error("Database request failed");
  return method === "PATCH" ? null : res.json();
}
export async function GET(req: Request) {
  const denied = authorize(req);
  if (denied) return denied;
  try {
    const rows = await db("decisions?reference=eq.001&select=decision");
    return reply({ decision: rows[0]?.decision ?? null });
  } catch {
    return error("Couldn’t check the application. Please reload.", 503);
  }
}
async function notify(decision: Decision, timestamp: string) {
  const { RESEND_API_KEY, EMAIL_FROM, NOTIFY_EMAIL } = process.env;
  if (!RESEND_API_KEY || !EMAIL_FROM || !NOTIFY_EMAIL) throw Error();
  const endpoint =
    process.env.NODE_ENV === "development" &&
    process.env.LOCAL_MAIL_TEST === "1"
      ? "http://127.0.0.1:4178/emails"
      : "https://api.resend.com/emails";
  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      Authorization: "Bearer " + RESEND_API_KEY,
      "Content-Type": "application/json",
      "Idempotency-Key": "application-001-" + Date.parse(timestamp),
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
  if (!res.ok) throw Error();
  const { id } = await res.json();
  if (!id) throw Error();
  await db("decisions?reference=eq.001", "PATCH", { provider_id: id });
}
export async function POST(req: Request) {
  const denied = authorize(req);
  if (denied) return denied;
  if (
    !req.headers.get("content-type")?.startsWith("application/json") ||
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
  try {
    const row = await db("rpc/submit_decision", "POST", {
      choice: data.decision,
    });
    if (row.limited)
      return error("Please wait one minute before trying again.", 429);
    if (!row.fresh)
      return reply({ decision: row.decision, existing: true }, 409);
    try {
      await notify(row.decision, row.decided_at);
      return reply({ decision: row.decision, accepted: true });
    } catch {
      console.error("Application 001 saved. Check Resend and provider_id.");
      return reply({ decision: row.decision, accepted: false });
    }
  } catch {
    return error(
      "Couldn’t confirm the save. Reload to check before trying again.",
      503,
    );
  }
}
