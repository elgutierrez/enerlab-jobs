import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('../src/utils/notifications.js', () => ({ sendSlackNotification: vi.fn() }))

import app from '../src/index.js'
import { CONDITIONS_KEY } from '../src/jobs/junior-fullstack.js'
import { sendSlackNotification } from '../src/utils/notifications.js'

const slack = vi.mocked(sendSlackNotification)

const valid = {
  fullName: 'Maria Souza',
  email: 'Maria.Souza@Exemplo.com.br',
  linkedinProfile: 'https://br.linkedin.com/in/maria-souza',
  githubProfile: 'https://github.com/mariasouza',
  hasTypeScriptExperience: false,
  conditionsKey: CONDITIONS_KEY,
  acknowledgesPrivacyNotice: true,
  secret: 'ENERLAB_MARIA.SOUZA'
}

const post = (body: unknown, raw?: string) =>
  app.request('/junior-fullstack/apply', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: raw ?? JSON.stringify(body)
  })

beforeEach(() => {
  slack.mockReset()
  slack.mockResolvedValue(undefined)
})

describe('openings', () => {
  it('lists junior-fullstack and not intern-junior', async () => {
    const res = await app.request('/')
    const slugs = (await res.json()).availableJobs.map((j: { slug: string }) => j.slug)
    expect(slugs).toEqual(['junior-fullstack'])
  })

  it.each(['GET', 'POST'])('answers 410 for intern-junior on %s', async (method) => {
    const res = await app.request('/intern-junior/apply', { method })
    expect(res.status).toBe(410)
    expect((await res.json()).error).toBe('Vaga encerrada')
  })

  it('serves the privacy notice', async () => {
    const res = await app.request('/privacy/hiring')
    const html = await res.text()
    expect(res.status).toBe(200)
    expect(html).toContain('ENERLAB EFICIENCIA ENERGETICA LTDA')
    expect(html).toContain('90 dias')
    expect(html).toContain('contato@enerlab.com.br')
  })
})

describe('POST /junior-fullstack/apply', () => {
  it('accepts the example from GET once the conditions key is filled in', async () => {
    const example = (await (await app.request('/junior-fullstack/apply')).json()).exampleInput
    expect((await post(example)).status).toBe(400)
    const res = await post({ ...example, conditionsKey: CONDITIONS_KEY })
    expect(res.status).toBe(200)
    expect(slack).toHaveBeenCalledTimes(1)
  })

  it('shows the conditions key only next to the salary and hybrid lines', async () => {
    const job = await (await app.request('/junior-fullstack/apply')).json()
    const keyLine = job.conditions.findIndex((c: string) => c.includes(CONDITIONS_KEY))
    expect(job.conditions[keyLine - 2]).toContain('R$ 4.294,52')
    expect(job.conditions[keyLine - 1]).toContain('2 dias por semana')
    const { conditions, ...rest } = job
    expect(JSON.stringify(rest)).not.toContain(CONDITIONS_KEY)
  })

  it('accepts the conditions key in any case and with stray spaces', async () => {
    const res = await post({ ...valid, conditionsKey: ` ${CONDITIONS_KEY.toLowerCase().replace('-', ' - ')} ` })
    expect(res.status).toBe(200)
  })

  it('accepts a valid application, normalizing the email', async () => {
    const res = await post(valid)
    expect(res.status).toBe(200)
    expect(slack.mock.calls[0][0]).toMatchObject({ email: 'maria.souza@exemplo.com.br', githubProfile: valid.githubProfile })
  })

  it('treats an empty GitHub as absent', async () => {
    const res = await post({ ...valid, githubProfile: '' })
    expect(res.status).toBe(200)
    expect(slack.mock.calls[0][0].githubProfile).toBeUndefined()
  })

  it('gives field-level errors', async () => {
    const res = await post({ ...valid, email: 'nope', linkedinProfile: 'https://evil.com/?linkedin.com', githubProfile: 'https://gitlab.com/x' })
    const body = await res.json()
    expect(res.status).toBe(400)
    expect(Object.keys(body.errors).sort()).toEqual(['email', 'githubProfile', 'linkedinProfile'])
    expect(slack).not.toHaveBeenCalled()
  })

  it('reports missing fields', async () => {
    const res = await post({})
    const body = await res.json()
    expect(res.status).toBe(400)
    expect(body.errors.fullName).toBe('Campo obrigatório')
    expect(body.errors.secret).toBe('Campo obrigatório')
    expect(body.errors.conditionsKey).toBe('Campo obrigatório')
  })

  it.each([
    ['ENERLAB_2026_MARIA.SOUZA', 'Formato esperado'],
    ['ENERLAB_maria.souza', 'MAIÚSCULAS'],
    ['whatever', 'Formato esperado']
  ])('rejects secret %s with a hint', async (secret, hint) => {
    const res = await post({ ...valid, secret })
    expect(res.status).toBe(400)
    expect((await res.json()).errors.secret).toContain(hint)
  })

  it('requires the conditions key and the privacy notice, without leaking the key', async () => {
    const res = await post({ ...valid, conditionsKey: 'true', acknowledgesPrivacyNotice: false })
    const body = await res.json()
    expect(res.status).toBe(400)
    expect(Object.keys(body.errors).sort()).toEqual(['acknowledgesPrivacyNotice', 'conditionsKey'])
    expect(JSON.stringify(body)).not.toContain(CONDITIONS_KEY)
  })

  it('returns 503 when Slack fails, so the candidate retries', async () => {
    slack.mockRejectedValueOnce(new Error('channel_not_found'))
    const res = await post(valid)
    expect(res.status).toBe(503)
    expect(await res.json()).toEqual({ success: false, message: expect.stringContaining('Tente de novo') })
  })

  it('rejects invalid JSON', async () => {
    const res = await post(null, '{not json')
    expect(res.status).toBe(400)
  })

  it('rejects bodies over 16 KB, streamed or with Content-Length', async () => {
    const big = JSON.stringify({ ...valid, fullName: 'x'.repeat(20_000) })
    expect((await post(null, big)).status).toBe(413)
    const withLength = await app.request('/junior-fullstack/apply', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'content-length': String(big.length) },
      body: big
    })
    expect(withLength.status).toBe(413)
    expect(slack).not.toHaveBeenCalled()
  })
})
