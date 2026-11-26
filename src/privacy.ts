export const PRIVACY_NOTICE_PATH = '/privacy/hiring'
export const PRIVACY_NOTICE_VERSION = '2026-11-26'
export const PRIVACY_CONTACT = 'contato@enerlab.com.br'

export function privacyNoticeHtml(): string {
  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Aviso de privacidade — Recrutamento Enerlab</title>
<style>
  body { font-family: system-ui, sans-serif; max-width: 640px; margin: 40px auto; padding: 0 16px; line-height: 1.6; color: #1a1a1a; background: #fff; }
  @media (prefers-color-scheme: dark) { body { color: #e8e8e8; background: #111; } a { color: #8ab4f8; } }
  .version { color: #777; font-size: 0.9em; }
</style>
</head>
<body>
<h1>Aviso de privacidade — processo seletivo</h1>
<p class="version">Versão de 26/11/2026</p>
<p>A ENERLAB EFICIENCIA ENERGETICA LTDA usa os dados que você envia na candidatura (nome, e-mail, perfis do LinkedIn e do GitHub e suas respostas) e os resultados do teste técnico somente para conduzir este processo seletivo e entrar em contato com você.</p>
<p>Os dados são analisados apenas pela equipe da Enerlab responsável pela seleção.</p>
<p>Todos os seus dados são excluídos até 90 dias após o encerramento do processo seletivo.</p>
<p>Para pedir acesso, correção ou exclusão dos seus dados, ou para tirar dúvidas, escreva para <a href="mailto:${PRIVACY_CONTACT}">${PRIVACY_CONTACT}</a>.</p>
</body>
</html>`
}
