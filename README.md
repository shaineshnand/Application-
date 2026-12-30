# My Application to Your Heart

A single application from Shainesh Nand, reference 001. The cover, résumé, letter and portrait are public. The recruiter link authorizes reading and recording the decision. Only share it directly with your partner. Anyone holding it can respond first.

## Local setup

Use Node.js 22.24 or compatible newer LTS and npm. From the project root in PowerShell run

```powershell
npm.cmd ci
Copy-Item .env.example .env.local
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Save that random value privately as RECRUITER_TOKEN. Fill .env.local using the table. Restart after changes. Run npm.cmd run dev and open http://localhost:3000 for a read-only preview. To respond, append /#invite=YOUR_TOKEN to the origin. Use a separate test project for live trials. A confirmed response consumes the single application even in local development.

| Variable | Value |
| --- | --- |
| SUPABASE_URL | Project URL such as https://your-project.supabase.co without trailing slash |
| SUPABASE_SERVICE_ROLE_KEY | Server secret key beginning sb_secret_ or legacy service_role JWT |
| RESEND_API_KEY | Resend sending key |
| EMAIL_FROM | Sender on verified domain, e.g. applications@yourdomain.com |
| NOTIFY_EMAIL | Shainesh’s receiving address |
| RECRUITER_TOKEN | Random 64-character hex value generated above |
| NEXT_PUBLIC_PARTNER_NAME | Greeting e.g. My love |
| NEXT_PUBLIC_PORTRAIT | /portrait.svg or /shainesh.jpg after adding public/shainesh.jpg |

Only the two NEXT_PUBLIC fields are build-time public settings. Never prefix server credentials with NEXT_PUBLIC. Keep .env.local out of Git. Edit app/content.ts for the CV, stories, letter, skills and outcomes. Leave stories empty to omit personal events. Use a centered vertical photo with space above the head for the arch. Remove private photo metadata before publishing.

## Supabase and Resend

1. Create a dedicated Supabase project. In SQL Editor open a new query, paste the entire contents of [001_decisions.sql](supabase/migrations/001_decisions.sql) and run once. Leave the public schema available through the Data API. Copy the project URL and server secret from the project Connect and [API Keys](https://supabase.com/docs/guides/getting-started/api-keys) settings. Never use a publishable or anon key here.
2. In [Resend Domains](https://resend.com/domains) add your sending domain, publish the requested DNS records and wait for verification. Create a sending key in [API Keys](https://resend.com/api-keys). Fill in the sender and destination above.
3. The server authorizes a bearer token, validates the choice and calls a PostgreSQL function. A locked counter allows six valid submissions per minute for reference 001. The primary key enforces a single decision. All three choices are final, including more time. Further submissions return the original result with HTTP 409. For a new application use a separate project and rotate the invite.
4. Only a new insert triggers one email request using a [Resend idempotency key](https://resend.com/docs/dashboard/emails/idempotency-keys). Check public.decisions for decided_at and provider_id. An ID means provider acceptance. Check Resend logs for actual delivery. On a timeout or missing ID, check those logs before manually following up. There is no automatic resend. A crash between save and notification can leave a saved response without an email.

## Verify

Stop the development server first. With Microsoft Edge installed, run

```powershell
npm.cmd run typecheck
npm.cmd run build
npm.cmd test
```

Tests start Next on loopback port 4177 and a local API on 4178. They run the migration in PGlite, simulate Supabase REST and Resend, exercise the three decisions and save ignored test screenshots. No cloud account needed. Use npm.cmd start after building for a production preview.

## Publish and share

1. Review git status. Keep personal content in a private repository if preferred. This checkout already points to shaineshnand/Application- on GitHub. From PowerShell run

```powershell
git add .gitignore .env.example app public supabase tests package.json package-lock.json next.config.ts tsconfig.json postcss.config.mjs README.md AGENTS.md
git commit -m "Build romantic application and recruiter decision workflow"
git push -u origin main
```

2. At [Vercel New Project](https://vercel.com/new), import the GitHub repository. Select Next.js, root directory ./ and Node 22.x. Add all eight variables from the table to Production. Use a fresh production token and separate production database. Keep production credentials out of preview deployments. Leave LOCAL_MAIL_TEST unset. Deploy and copy the production domain. Redeploy after changing variables.
3. Visit the production domain in a private browser. Check the public content and ensure the Decision buttons are disabled. Open the invite below and verify that choices are enabled. Cancel the dialog to avoid using up the application.
4. Replace both placeholders and send this full link privately. The fragment is removed on opening and the token stays in session storage for that tab. Reuse the original link on another device. Rotate RECRUITER_TOKEN and redeploy if the link leaks.

```text
https://YOUR-PRODUCTION-DOMAIN/#invite=YOUR_TOKEN
```

