const { Router } = require('express');
const envolver = require('../../comum/async');
const { autenticado } = require('../../middlewares/autenticacao');
const {
  autenticar, comPerfil, paraSessao, cadastrarAdotante, pedirTrocaDeSenha, redefinirSenha,
} = require('./servico');
const { erro, ErroDeAplicacao } = require('../../comum/erros');
const {
  bloqueado, registrarFalha, limparFalhas, cadastroBloqueado, registrarCadastro,
  freioEsqueciIp, freioEsqueciEmail, freioRedefinir,
} = require('../../middlewares/protecao');

const rotas = Router();

rotas.post('/login', envolver(async (req, res) => {
  const { email, senha } = req.body || {};
  if (!email || !senha) throw erro.requisicao('Informe e-mail e senha.');

  // Achado do DAST: 30 tentativas seguidas eram todas processadas. Agora,
  // depois de 10 falhas no mesmo e-mail a partir do mesmo IP, a porta fecha
  // por 15 minutos. A resposta não diz se o e-mail existe.
  const espera = bloqueado(req, email);
  if (espera) {
    res.set('Retry-After', String(espera));
    throw new ErroDeAplicacao(429, 'Muitas tentativas. Tente de novo em alguns minutos.');
  }

  let usuario;
  try {
    usuario = await autenticar(email, senha);
  } catch (e) {
    registrarFalha(req, email);
    throw e;
  }
  limparFalhas(req, email);

  // Trocar o id da sessão no login fecha a porta para fixação de sessão.
  await new Promise((ok, falha) => req.session.regenerate((e) => (e ? falha(e) : ok())));
  req.session.usuario = paraSessao(usuario);

  res.json({ usuario: req.session.usuario });
}));

// Criar conta de adotante pela tela. A pessoa já sai logada.
rotas.post('/cadastro', envolver(async (req, res) => {
  const espera = cadastroBloqueado(req);
  if (espera) {
    res.set('Retry-After', String(espera));
    throw new ErroDeAplicacao(429, 'Muitas contas criadas a partir desta rede. Tente mais tarde.');
  }
  const usuario = await cadastrarAdotante(req.body);
  registrarCadastro(req);

  await new Promise((ok, falha) => req.session.regenerate((e) => (e ? falha(e) : ok())));
  req.session.usuario = paraSessao(usuario);
  res.status(201).json({ usuario: req.session.usuario });
}));

// ---- esqueci minha senha
//
// A resposta é sempre a mesma, exista a conta ou não, e sai antes de o
// trabalho terminar: assim nem o texto nem o tempo de resposta contam a
// ninguém quais e-mails têm conta no ConnectPatas.
const RESPOSTA_ESQUECI = 'Se houver uma conta com este e-mail, enviamos um link para trocar a senha. Confira a caixa de entrada e o spam.';

const muitasTentativas = (res, espera) => {
  res.set('Retry-After', String(espera));
  return new ErroDeAplicacao(429, 'Muitas tentativas. Tente de novo em alguns minutos.');
};

rotas.post('/esqueci-senha', envolver(async (req, res) => {
  const endereco = String((req.body || {}).email || '').trim().toLowerCase();
  if (!endereco) throw erro.requisicao('Informe o seu e-mail.');

  const espera = freioEsqueciIp.espera(req.ip);
  if (espera) throw muitasTentativas(res, espera);
  freioEsqueciIp.registrar(req.ip);

  // Passou do limite deste e-mail: responde igual e não manda nada. Dizer
  // "muitas tentativas" aqui contaria que o e-mail já foi pedido antes.
  if (!freioEsqueciEmail.espera(endereco)) {
    freioEsqueciEmail.registrar(endereco);
    pedirTrocaDeSenha(endereco).catch((e) => console.error(`[senha] ${e.message}`));
  }
  res.json({ mensagem: RESPOSTA_ESQUECI });
}));

rotas.post('/redefinir-senha', envolver(async (req, res) => {
  const espera = freioRedefinir.espera(req.ip);
  if (espera) throw muitasTentativas(res, espera);

  const { codigo, senha } = req.body || {};
  try {
    await redefinirSenha(codigo, senha);
  } catch (e) {
    // Só link errado conta para o freio; errar a regra da senha nova não.
    if (e.status === 400 && !e.detalhes) freioRedefinir.registrar(req.ip);
    throw e;
  }
  res.json({ mensagem: 'Senha trocada. Entre com a senha nova.' });
}));

rotas.post('/logout', envolver(async (req, res) => {
  // Sessão no banco: destruir apaga a linha, então o cookie antigo não serve mais.
  await new Promise((ok) => req.session.destroy(() => ok()));
  res.clearCookie('connectpatas.sid');
  res.status(204).end();
}));

rotas.get('/eu', autenticado, envolver(async (req, res) => {
  const usuario = await comPerfil(req.session.usuario.id);
  if (!usuario) throw erro.naoAutenticado();
  res.json({ usuario: { ...usuario.toJSON(), idOng: req.session.usuario.idOng } });
}));

module.exports = rotas;
