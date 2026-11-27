import { z } from 'zod'
import type { JobChallenge, ChallengeResponse, ValidationResult } from '../types/challenge.js'
import { sendSlackNotification } from '../utils/notifications.js'
import { PRIVACY_NOTICE_PATH, PRIVACY_NOTICE_VERSION } from '../privacy.js'

const BASE_URL = 'https://jobs.enerlab.io'
const PRIVACY_URL = `${BASE_URL}${PRIVACY_NOTICE_PATH}`

// Printed only next to the salary and hybrid lines, so sending it shows the candidate read them.
export const CONDITIONS_KEY = '2DIAS-4294'

const normalizeKey = (value: string) => value.replace(/\s+/g, '').toUpperCase()

export function expectedSecret(email: string): string {
  return `ENERLAB_${email.trim().toLowerCase().split('@')[0].toUpperCase()}`
}

function isProfileUrl(value: string, hostOk: (host: string) => boolean, path: RegExp): boolean {
  try {
    const url = new URL(value)
    return (url.protocol === 'https:' || url.protocol === 'http:') && hostOk(url.hostname.toLowerCase()) && path.test(url.pathname)
  } catch {
    return false
  }
}

// Accepts country subdomains such as br.linkedin.com.
const isLinkedin = (v: string) =>
  isProfileUrl(v, (h) => h === 'linkedin.com' || h.endsWith('.linkedin.com'), /^\/in\/[^/]+\/?$/)
const isGithub = (v: string) =>
  isProfileUrl(v, (h) => h === 'github.com' || h === 'www.github.com', /^\/[A-Za-z0-9-]+\/?$/)

const text = { required_error: 'Campo obrigatório', invalid_type_error: 'Deve ser um texto' }
const bool = { required_error: 'Campo obrigatório', invalid_type_error: 'Use true ou false' }

const Schema = z.object(
  {
    fullName: z.string(text).trim().min(3, 'Informe seu nome completo').max(120, 'Máximo de 120 caracteres'),
    email: z.string(text).trim().toLowerCase().max(254, 'E-mail muito longo').email('E-mail inválido'),
    linkedinProfile: z.string(text).trim().max(300, 'URL muito longa')
      .refine(isLinkedin, 'Use a URL do seu perfil, ex.: https://www.linkedin.com/in/seu-usuario'),
    githubProfile: z.preprocess(
      (v) => (v === '' || v === null ? undefined : v),
      z.string(text).trim().max(300, 'URL muito longa')
        .refine(isGithub, 'Use a URL do seu perfil, ex.: https://github.com/seu-usuario')
        .optional()
    ),
    hasTypeScriptExperience: z.boolean(bool),
    conditionsKey: z.string(text).trim().max(100, 'Máximo de 100 caracteres'),
    acknowledgesPrivacyNotice: z.boolean(bool),
    secret: z.string(text).trim()
  },
  { required_error: 'Envie um objeto JSON', invalid_type_error: 'O corpo deve ser um objeto JSON' }
)

function secretHint(secret: string, expected: string): string {
  if (secret.toUpperCase() === expected) return 'A parte do e-mail deve estar em MAIÚSCULAS.'
  return 'Formato esperado: ENERLAB_ seguido da parte do seu e-mail antes do @, em MAIÚSCULAS.'
}

export class JuniorFullstackChallenge implements JobChallenge {
  slug = 'junior-fullstack'
  level = 'Desenvolvedor(a) Full Stack Júnior — Ferramentas Internas e Automação'

  getChallenge(): ChallengeResponse {
    const exampleEmail = 'maria.souza@exemplo.com.br'
    return {
      title: this.level,
      description:
        'Você vai construir e manter as ferramentas internas da Enerlab, como o CRM e a folha de pagamento, além de integrações e automações.',
      companyPage: 'https://www.linkedin.com/company/enerlab',
      conditions: [
        'Salário mensal: R$ 4.294,52 (CLT)',
        'Modelo híbrido: 2 dias por semana no escritório da Av. Francisco Matarazzo, São Paulo – SP',
        `Chave de candidatura: ${CONDITIONS_KEY}. Se você está de acordo com o salário e o modelo híbrido, envie essa chave no campo conditionsKey.`
      ],
      requirements: [
        'TypeScript na prática',
        'Bons fundamentos de programação',
        'Usamos Claude Code no dia a dia',
        'Não exigimos diploma nem ano de formatura'
      ],
      steps: [
        '1. Envie sua candidatura com um POST válido para este endpoint (leva cerca de 10 minutos).',
        '2. Se seu perfil for selecionado, você receberá por e-mail o convite para um teste online de 30 minutos. O teste é individual e sem uso de IA, e pode haver monitoramento de trocas de aba e de textos colados.',
        '3. Quem for selecionado após o teste faz uma entrevista técnica com o nosso time.'
      ],
      instructions: [
        `Faça um POST para ${BASE_URL}/${this.slug}/apply com um JSON contendo:`,
        'fullName: seu nome completo',
        'email: seu e-mail',
        'linkedinProfile: URL do seu perfil no LinkedIn (https://www.linkedin.com/in/...)',
        'githubProfile: URL do seu perfil no GitHub (opcional)',
        'hasTypeScriptExperience: true ou false (informativo, não elimina ninguém)',
        'conditionsKey: a chave de candidatura que aparece junto ao salário e ao modelo híbrido',
        `acknowledgesPrivacyNotice: true depois de ler o aviso de privacidade em ${PRIVACY_URL}`,
        'secret: "ENERLAB_" seguido da parte do seu e-mail antes do @, em MAIÚSCULAS'
      ],
      privacyNotice: PRIVACY_URL,
      exampleInput: {
        fullName: 'Maria Souza',
        email: exampleEmail,
        linkedinProfile: 'https://www.linkedin.com/in/maria-souza',
        githubProfile: 'https://github.com/mariasouza',
        hasTypeScriptExperience: true,
        conditionsKey: 'CHAVE_DE_CANDIDATURA',
        acknowledgesPrivacyNotice: true,
        secret: expectedSecret(exampleEmail)
      }
    }
  }

  async validateSolution(data: unknown): Promise<ValidationResult> {
    const parsed = Schema.safeParse(data)
    if (!parsed.success) {
      const errors: Record<string, string> = {}
      for (const issue of parsed.error.issues) {
        const field = issue.path.join('.') || 'body'
        errors[field] ??= issue.message
      }
      return { success: false, message: 'Há campos inválidos. Corrija e envie de novo.', errors }
    }

    const app = parsed.data
    const errors: Record<string, string> = {}
    if (normalizeKey(app.conditionsKey) !== CONDITIONS_KEY) {
      errors.conditionsKey = 'Chave incorreta. Ela aparece nas condições da vaga, junto ao salário e ao modelo híbrido.'
    }
    if (!app.acknowledgesPrivacyNotice) {
      errors.acknowledgesPrivacyNotice = `Leia o aviso em ${PRIVACY_URL} e envie true.`
    }
    const expected = expectedSecret(app.email)
    if (app.secret !== expected) {
      errors.secret = `Segredo incorreto. ${secretHint(app.secret, expected)}`
    }
    if (Object.keys(errors).length > 0) {
      return { success: false, message: 'Há campos inválidos. Corrija e envie de novo.', errors }
    }

    try {
      await sendSlackNotification({
        position: this.level,
        fullName: app.fullName,
        email: app.email,
        linkedinProfile: app.linkedinProfile,
        githubProfile: app.githubProfile,
        hasTypeScriptExperience: app.hasTypeScriptExperience,
        privacyNoticeVersion: PRIVACY_NOTICE_VERSION
      })
    } catch (err) {
      console.error('Slack notification failed:', err instanceof Error ? err.message : String(err))
      return {
        success: false,
        status: 503,
        message: 'Não conseguimos registrar sua candidatura agora. Tente de novo em alguns minutos.'
      }
    }

    const firstName = app.fullName.split(/\s+/)[0]
    return {
      success: true,
      message: `Candidatura recebida, ${firstName}! Se seu perfil for selecionado, você receberá por e-mail o convite para o teste online.`
    }
  }
}
