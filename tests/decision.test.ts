import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { chromium } from "playwright";
import { choices, results, type Decision } from "../app/content";

test("review application in Edge with a local email provider", async (t) => {
  const messages: string[] = [];
  let fail = false;
  const mock = createServer(async (req, res) => {
    try {
      let body = "";
      for await (const chunk of req) body += chunk;
      const payload = JSON.parse(body || "{}");
      assert.equal(req.url, "/emails");
      assert.equal(req.headers["idempotency-key"], "heart-application-001");
      assert.deepEqual(payload.to, ["a@example.com"]);
      if (fail) {
        res.writeHead(503).end();
        return;
      }
      messages.push(payload.text);
      res.end(JSON.stringify({ id: "test-id" }));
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
  const app = spawn(
    process.execPath,
    ["node_modules/next/dist/bin/next", "dev", "-H", "127.0.0.1", "-p", "4177"],
    {
      stdio: "inherit",
      env: {
        ...process.env,
        NODE_ENV: "development",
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
  const post = (decision: string) =>
    fetch(url + "api/decision", {
      method: "POST",
      headers: {
        "content-type": "application/json",
      },
      body: JSON.stringify({ decision }),
    });
  assert.equal((await post("invalid")).status, 400);
  for (const decision of Object.keys(choices) as Decision[]) {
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
    await page.goto(url);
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
    if (fail) {
      await page.getByText(/Email could not be confirmed/).waitFor();
      assert.equal(messages.length, count);
      fail = false;
      await click(choices[decision]);
      await click("Confirm decision");
    }
    await page.getByText(results[decision][1]).waitFor();
    await layout();
    assert.equal(messages.length, count + 1);
    assert.ok(
      messages[count].includes(choices[decision]) &&
        messages[count].includes("001") &&
        messages[count].match(/\d{4}-\d\d-/),
    );
    await page.reload();
    await click("Decision");
    await page.getByText(results[decision][1]).waitFor();
    await page.close();
    console.log(decision, width, "passed");
  }
});
