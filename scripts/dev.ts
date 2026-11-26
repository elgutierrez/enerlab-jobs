// Local dev server. On Vercel, src/index.ts is served directly; this file is only for `pnpm dev`.
import 'dotenv/config'
import { serve } from '@hono/node-server'
import app from '../src/index.js'

const port = Number(process.env.PORT ?? 3000)

serve({ fetch: app.fetch, port }, (info) => {
  console.log(`Enerlab Jobs API on http://localhost:${info.port}`)
})
