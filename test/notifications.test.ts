import { describe, it, expect, vi } from 'vitest'

const postMessage = vi.fn().mockResolvedValue({ ok: true })
vi.mock('@slack/web-api', () => ({
  WebClient: vi.fn(function () {
    return { chat: { postMessage } }
  })
}))

import { sendSlackNotification } from '../src/utils/notifications.js'

const data = {
  position: 'Vaga',
  fullName: '<!channel> Maria',
  email: 'maria@exemplo.com.br',
  linkedinProfile: 'https://www.linkedin.com/in/maria?a=1&b=<x>',
  hasTypeScriptExperience: true,
  privacyNoticeVersion: '2026-11-26'
}

describe('sendSlackNotification', () => {
  it('escapes candidate input so it cannot ping the channel', async () => {
    process.env.SLACK_BOT_TOKEN = 'xoxb-test'
    await sendSlackNotification(data)
    const sent = JSON.stringify(postMessage.mock.calls[0][0])
    expect(sent).not.toContain('<!channel>')
    expect(sent).toContain('&lt;!channel&gt; Maria')
    expect(sent).toContain('a=1&amp;b=&lt;x&gt;')
  })

  it('throws when the token is missing', async () => {
    delete process.env.SLACK_BOT_TOKEN
    await expect(sendSlackNotification(data)).rejects.toThrow('SLACK_BOT_TOKEN')
  })
})
