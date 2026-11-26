# Enerlab Jobs API

Candidates apply to Enerlab openings with an HTTP request instead of a form (https://jobs.enerlab.io).

- `GET /` lists the open positions.
- `GET /{slug}/apply` returns the opening, its conditions, the steps and the instructions (PT-BR).
- `POST /{slug}/apply` validates the application and posts it to the private #hiring Slack channel.
  If Slack fails, the candidate gets a 503 and is asked to retry: Slack is the only record of an application.
- `GET /privacy/hiring` is the privacy notice candidates must acknowledge.

Open openings live in `src/jobs/` and are registered in `src/jobs/registry.ts`.
To close one, remove its registration and add its slug to `closedJobs` (its `/apply` route then answers 410).

## Hiring flow

1. Candidate POSTs a valid application → message in #hiring.
2. We pick who gets the test and invite them from the HackerRank UI (by email, not the public test link).
3. HackerRank should email the report to whoever sent the invite (its docs say so for API invites;
   confirm on the first one). Test admins also get summary emails.
4. 90 days after the opening closes, delete its #hiring messages and the candidates' HackerRank data
   (that's what the privacy notice promises).

## Environment

- `SLACK_BOT_TOKEN`: bot token with `chat:write`, invited to the channel.
- `SLACK_CHANNEL_ID`: channel to post to (defaults to `#hiring`).

Locally they're read from `.env`.

## Commands

```
pnpm install
pnpm dev     # http://localhost:3000
pnpm test
vc deploy    # needs the project linked to elgutierrezs-projects/enerlab-jobs
```
