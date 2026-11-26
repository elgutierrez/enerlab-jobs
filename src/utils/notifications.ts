import { WebClient } from '@slack/web-api'

export interface ApplicationData {
  position: string
  fullName: string
  email: string
  linkedinProfile: string
  githubProfile?: string
  hasTypeScriptExperience: boolean
  privacyNoticeVersion: string
}

// Slack mrkdwn treats <...> as links and mentions (<!channel>), so escape candidate input.
export function escapeSlack(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

// Slack is the only record of an application, so this throws on failure and the caller
// tells the candidate to try again instead of reporting success. No client retries: a retry
// after a lost response would double-post, and the candidate retries anyway.
export async function sendSlackNotification(data: ApplicationData): Promise<void> {
  const token = process.env.SLACK_BOT_TOKEN
  const channel = process.env.SLACK_CHANNEL_ID || '#hiring'
  if (!token) throw new Error('SLACK_BOT_TOKEN is not set')

  const slack = new WebClient(token, { timeout: 8000, retryConfig: { retries: 0 } })
  const receivedAt = new Date().toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })
  const e = escapeSlack

  await slack.chat.postMessage({
    channel,
    text: `Nova candidatura: ${e(data.position)} — ${e(data.fullName)}`,
    blocks: [
      { type: 'header', text: { type: 'plain_text', text: '🎯 Nova candidatura' } },
      {
        type: 'section',
        fields: [
          { type: 'mrkdwn', text: `*Vaga:* ${e(data.position)}` },
          { type: 'mrkdwn', text: `*Nome:* ${e(data.fullName)}` },
          { type: 'mrkdwn', text: `*E-mail:* ${e(data.email)}` },
          { type: 'mrkdwn', text: `*LinkedIn:* ${e(data.linkedinProfile)}` },
          { type: 'mrkdwn', text: `*GitHub:* ${data.githubProfile ? e(data.githubProfile) : '—'}` },
          { type: 'mrkdwn', text: `*TypeScript:* ${data.hasTypeScriptExperience ? 'sim' : 'não'}` },
          { type: 'mrkdwn', text: `*Aviso de privacidade:* versão ${data.privacyNoticeVersion}` },
          { type: 'mrkdwn', text: `*Recebida em:* ${receivedAt}` }
        ]
      }
    ]
  })
}
