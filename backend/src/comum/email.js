// Envio de e-mail do ConnectPatas.
//
// Por que pela API HTTP do Brevo e não por SMTP: o plano gratuito do Render
// bloqueia as portas de SMTP (25, 465 e 587). Uma chamada HTTPS comum passa.
//
// Três modos, escolhidos sozinhos:
//   - com EMAIL_CHAVE_API e EMAIL_REMETENTE: envia de verdade pelo Brevo;
//   - sem a chave, nos testes: guarda o e-mail numa caixa em memória;
//   - sem a chave, fora dos testes: só escreve no log que teria enviado.
//
// E-mail é aviso, não parte do processo: se o Brevo cair, o pedido de adoção
// ou a troca de senha continuam valendo. Por isso enviar() nunca lança erro.

const URL_BREVO = 'https://api.brevo.com/v3/smtp/email';
const TEMPO_LIMITE_MS = 10000;

const caixaDeTeste = [];

const emTeste = () => process.env.NODE_ENV === 'test';
const ativo = () => Boolean(process.env.EMAIL_CHAVE_API && process.env.EMAIL_REMETENTE);

// Endereço público do site, usado nos links dos e-mails. Nunca sai do
// cabeçalho Host da requisição: quem forja o Host faria o link de troca de
// senha apontar para o site dele. O Render preenche RENDER_EXTERNAL_URL.
function enderecoDoSite() {
  const url = process.env.SITE_URL || process.env.RENDER_EXTERNAL_URL
    || process.env.ORIGEM_FRONTEND || 'http://localhost:5173';
  return url.replace(/\/+$/, '');
}

// Nome e texto vêm de usuários; no HTML eles entram escapados.
const escapar = (s) => String(s ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

// Monta o HTML a partir de parágrafos de texto e de um botão opcional.
function montarHtml(paragrafos, botao) {
  const ps = paragrafos
    .map((p) => `<p style="margin:0 0 14px;line-height:1.5">${escapar(p)}</p>`).join('');
  const link = botao
    ? `<p style="margin:20px 0"><a href="${escapar(botao.url)}" style="background:#2F6B5A;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none;display:inline-block">${escapar(botao.texto)}</a></p>`
    : '';
  return `<div style="font-family:Arial,sans-serif;font-size:15px;color:#1E2B26;max-width:560px">
<p style="font-size:20px;font-weight:bold;color:#1E3A32;margin:0 0 18px">ConnectPatas</p>
${ps}${link}
<p style="color:#6B716C;font-size:12px;margin-top:28px">Este é um aviso automático do ConnectPatas. Não é preciso responder.</p>
</div>`;
}

// Monta o texto puro, para leitores de e-mail sem HTML.
function montarTexto(paragrafos, botao) {
  return [...paragrafos, ...(botao ? [`${botao.texto}: ${botao.url}`] : [])].join('\n\n');
}

/**
 * Envia um e-mail. Nunca lança: devolve true se foi aceito, false se não.
 * @param {{para: string, nome?: string, assunto: string, paragrafos: string[],
 *          botao?: {texto: string, url: string}, sigiloso?: boolean}} msg
 *   sigiloso: o conteúdo (um link de troca de senha, por exemplo) não pode
 *   aparecer no log em produção.
 */
async function enviar(msg) {
  const { para, nome, assunto, paragrafos = [], botao, sigiloso } = msg;
  if (!para) return false;

  if (!ativo()) {
    if (emTeste()) {
      caixaDeTeste.push({ para, assunto, texto: montarTexto(paragrafos, botao), botao });
      return true;
    }
    const mostrarConteudo = !sigiloso || process.env.NODE_ENV !== 'production';
    console.info(`[e-mail não enviado: EMAIL_CHAVE_API não configurada] para=${para} assunto="${assunto}"`
      + (mostrarConteudo && botao ? ` link=${botao.url}` : ''));
    return false;
  }

  try {
    const resposta = await fetch(URL_BREVO, {
      method: 'POST',
      headers: {
        'api-key': process.env.EMAIL_CHAVE_API,
        'content-type': 'application/json',
        accept: 'application/json',
      },
      body: JSON.stringify({
        sender: { email: process.env.EMAIL_REMETENTE, name: process.env.EMAIL_NOME || 'ConnectPatas' },
        to: [{ email: para, ...(nome ? { name: nome } : {}) }],
        subject: assunto,
        htmlContent: montarHtml(paragrafos, botao),
        textContent: montarTexto(paragrafos, botao),
      }),
      signal: AbortSignal.timeout(TEMPO_LIMITE_MS),
    });
    if (!resposta.ok) {
      // O corpo da resposta do Brevo explica o motivo (remetente não
      // confirmado, chave errada); não traz dado do destinatário.
      const motivo = (await resposta.text().catch(() => '')).slice(0, 300);
      console.error(`[e-mail] Brevo recusou (${resposta.status}): ${motivo}`);
      return false;
    }
    return true;
  } catch (e) {
    console.error(`[e-mail] falha ao enviar: ${e.message}`);
    return false;
  }
}

// Dispara sem fazer quem chamou esperar a resposta do Brevo.
function avisar(msg) {
  enviar(msg).catch(() => {});
}

module.exports = {
  enviar, avisar, ativo, enderecoDoSite, montarHtml,
  caixaDeTeste,
  limparCaixa: () => { caixaDeTeste.length = 0; },
};
