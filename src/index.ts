import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { logger } from 'hono/logger'
import { bodyLimit } from 'hono/body-limit'
import { getJobChallenge, getAllJobs, getClosedJob } from './jobs/registry.js'
import { PRIVACY_NOTICE_PATH, privacyNoticeHtml } from './privacy.js'

const app = new Hono()

app.use('*', cors())
app.use('*', logger())

app.get('/', (c) => {
  return c.json({
    message: 'Welcome to Enerlab Jobs API',
    availableJobs: getAllJobs(),
    usage: 'GET /{slug}/apply to get challenge instructions, POST /{slug}/apply to submit your solution',
    privacyNotice: PRIVACY_NOTICE_PATH
  })
})

app.get(PRIVACY_NOTICE_PATH, (c) => c.html(privacyNoticeHtml()))

// Closed openings answer 410 on both GET and POST.
app.use('/:slug/apply', async (c, next) => {
  const closedTitle = getClosedJob(c.req.param('slug'))
  if (!closedTitle) return next()
  return c.json(
    {
      error: 'Vaga encerrada',
      message: `A vaga "${closedTitle}" foi encerrada e não recebe mais candidaturas. Obrigado pelo interesse!`,
      availableJobs: getAllJobs(),
      companyPage: 'https://www.linkedin.com/company/enerlab'
    },
    410
  )
})

app.use(
  '/:slug/apply',
  bodyLimit({
    maxSize: 16 * 1024,
    onError: (c) => c.json({ success: false, message: 'Requisição muito grande (máximo de 16 KB).' }, 413)
  })
)

app.get('/:slug/apply', (c) => {
  const challenge = getJobChallenge(c.req.param('slug'))
  if (!challenge) {
    return c.json({ error: 'Job position not found', availableJobs: getAllJobs() }, 404)
  }
  return c.json(challenge.getChallenge())
})

app.post('/:slug/apply', async (c) => {
  const challenge = getJobChallenge(c.req.param('slug'))
  if (!challenge) {
    return c.json({ error: 'Job position not found', availableJobs: getAllJobs() }, 404)
  }

  let body: unknown
  try {
    body = await c.req.json()
  } catch (err) {
    // Let the body-limit middleware turn an oversized streamed body into a 413.
    if (err instanceof Error && err.name === 'BodyLimitError') throw err
    return c.json(
      { success: false, message: 'JSON inválido. Envie um objeto JSON com Content-Type: application/json.' },
      400
    )
  }

  const { status, ...result } = await challenge.validateSolution(body)
  return c.json(result, status ?? (result.success ? 200 : 400))
})

app.notFound((c) => {
  return c.json(
    {
      error: 'Not found',
      availableEndpoints: ['GET /', 'GET /{slug}/apply', 'POST /{slug}/apply', `GET ${PRIVACY_NOTICE_PATH}`],
      availableJobs: getAllJobs()
    },
    404
  )
})

export default app
