# My Application to Your Heart

Application 001 uses email only. No Supabase setup is needed. The previous SQL migration is unused.

## Send decisions to your inbox

1. Create a [Resend sending key](https://resend.com/api-keys). For production, verify a [sending domain](https://resend.com/domains) and choose a sender on it. For testing only, onboarding@resend.dev can send to the email associated with your Resend account.
2. In Vercel open the project, then Settings > Environment Variables. Add these three values for Production.

| Name | Value |
| --- | --- |
| RESEND_API_KEY | Resend sending key |
| EMAIL_FROM | Address on your verified sending domain |
| NOTIFY_EMAIL | Your receiving email address |

3. Redeploy the latest main commit after saving. Keep these variables server-side. Never add NEXT_PUBLIC to them or commit .env.local.
4. Share the production URL privately. Anyone with the link can submit. To inspect the confirmation dialog without sending mail, choose Cancel. Check Resend logs for delivery.

The server validates the decision and emails the choice, reference and UTC timestamp. A provider message ID confirms acceptance. The same browser remembers an accepted decision in local storage. The endpoint permits six valid requests per minute per running server instance. Resend uses one [idempotency key](https://resend.com/docs/dashboard/emails/idempotency-keys) for application 001 for 24 hours. A conflicting submission during that window shows a warning. A different browser or cleared storage can submit again after that window. There is no permanent shared decision record.

## Customize and run locally

Edit app/content.ts for the letter, CV and outcomes. Set NEXT_PUBLIC_PARTNER_NAME and NEXT_PUBLIC_PORTRAIT for public display. Add a centered portrait to public and use a path such as /shainesh.jpg.

Use Node 22 and npm. Run npm.cmd ci, copy .env.example to .env.local if missing, fill in the email settings and run npm.cmd run dev. Open http://localhost:3000. Live email uses the same application key as production, so use a separate Resend account for live trials.

Stop the development server before running npm.cmd test. Tests use Edge, ports 4177 and 4178, and a local mock email endpoint. No real email is sent. Run npm.cmd run typecheck and npm.cmd run build before deploying. Import the GitHub repository in Vercel using the Next.js defaults and root directory ./.
