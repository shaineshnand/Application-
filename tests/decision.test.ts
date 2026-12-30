import { test } from "node:test";
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { chromium } from "playwright";
import { choices, results, type Decision } from "../app/content";

test("review application in Edge with isolated Postgres and local provider", async (t) => {
  const db = new PGlite();
  t.after(() => db.close());
  await db.exec(
    "create role anon; create role authenticated; create role service_role bypassrls;" +
      readFileSync("supabase/migrations/001_decisions.sql", "utf8").replace(
        /^\uFEFF/,
        "",
      ) +
      "set role service_role;",
  );
  const messages: string[] = [];
  let fail = false;
  const mock = createServer(async (req, res) => {
    try {
      let body = "";
      for await (const chunk of req) body += chunk;
      const payload = JSON.parse(body || "{}");
      let result: unknown;
      if (req.url === "/emails") {
        messages.push(payload.text);
        if (fail) res.statusCode = 503;
        result = { id: "test-id" };
      } else if (req.url === "/rest/v1/rpc/submit_decision") {
        result = (
          await db.query<{ saved: object }>(
            "select submit_decision($1) as saved",
            [payload.choice],
          )
        ).rows[0].saved;
      } else if (req.method === "PATCH") {
        await db.query("update decisions set provider_id=$1", [
          payload.provider_id,
        ]);
        result = {};
      } else result = (await db.query("select decision from decisions")).rows;
      res.end(JSON.stringify(result));
    } catch (err) {
      console.error(err);
      res.writeHead(500).end();
    }
  });
  await new Promise<void>((resolve, reject) =>
    mock.once("error", reject).listen(4178, "127.0.0.1", resolve),
  );
  t.after(() => {
    mock.closeAllConnections();
    mock.close();
  });
  const secret = "local-only-".repeat(4);
  const app = spawn(
    process.execPath,
    ["node_modules/next/dist/bin/next", "dev", "-H", "127.0.0.1", "-p", "4177"],
    {
      stdio: "inherit",
      env: {
        ...process.env,
        NODE_ENV: "development",
        RECRUITER_TOKEN: secret,
        SUPABASE_URL: "http://127.0.0.1:4178",
        SUPABASE_SERVICE_ROLE_KEY: "fake",
        LOCAL_MAIL_TEST: "1",
        NOTIFY_EMAIL: "a@example.com",
        EMAIL_FROM: "b@example.com",
        RESEND_API_KEY: "fake",
      },
    },
  );
  t.after(() => {
    app.kill("SIGTERM");
  });
  const url = "http://127.0.0.1:4177/";
  for (let i = 0; i < 90; i++) {
    try {
      if ((await fetch(url)).ok) break;
    } catch {}
    await new Promise((r) => setTimeout(r, 500));
  }
  const browser = await chromium.launch({ channel: "msedge" });
  t.after(() => browser.close());
  const post = (decision: string, key = secret) =>
    fetch(url + "api/decision", {
      method: "POST",
      headers: {
        authorization: "Bearer " + key,
        "content-type": "application/json",
      },
      body: JSON.stringify({ decision }),
    });
  assert.equal((await post("approved", "bad")).status, 403);
  assert.equal((await post("invalid")).status, 400);
  for (const decision of Object.keys(choices) as Decision[]) {
    await db.exec(
      "reset role; truncate decisions, decision_limit; set role service_role",
    );
    fail = decision === "time";
    const count = messages.length;
    const width = { approved: 390, interview: 1366, time: 320 }[decision];
    const page = await browser.newPage({
      viewport: { width, height: 850 },
      reducedMotion: "reduce",
    });
    const click = (name: string) =>
      page.getByRole("button", { name, exact: true }).click();
    async function layout() {
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
    }
    await page.goto(url + "#invite=" + secret);
    await page.waitForFunction(() => !location.hash);
    await page.evaluate(() => document.fonts.ready.then(() => true));
    await layout();
    await page.screenshot({ path: "test-" + width + ".png", fullPage: true });
    for (const name of [
      "Review My Application",
      "Read Cover Letter",
      "Make a Decision",
    ]) {
      await click(name);
      await layout();
    }
    await click(choices[decision]);
    await click("Cancel");
    assert.equal(messages.length, count);
    await click(choices[decision]);
    await click("Confirm decision");
    await page.getByText(results[decision][1]).waitFor();
    await layout();
    if (fail) await page.getByText(/couldn’t be confirmed/).waitFor();
    assert.equal(messages.length, count + 1);
    assert.ok(
      messages[count].includes(choices[decision]) &&
        messages[count].includes("001") &&
        messages[count].match(/\d{4}-\d\d-/),
    );
    assert.equal(
      (
        await db.query<{ provider_id: string }>(
          "select provider_id from decisions",
        )
      ).rows[0].provider_id,
      fail ? null : "test-id",
    );
    const duplicate = await post(decision === "approved" ? "time" : "approved");
    assert.equal(duplicate.status, 409);
    assert.equal((await duplicate.json()).decision, decision);
    await page.reload();
    await click("Decision");
    await page.getByText(results[decision][1]).waitFor();
    for (let i = 0; i < 4; i++)
      assert.equal((await post(decision)).status, 409);
    assert.equal((await post(decision)).status, 429);
    assert.equal(messages.length, count + 1);
    await page.close();
    console.log(decision, width, "passed");
  }
});
