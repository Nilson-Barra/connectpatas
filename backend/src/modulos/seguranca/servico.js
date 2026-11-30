const crypto = require('crypto');
const { Op } = require('sequelize');
const {
  Usuario, ResponsavelOng, VoluntarioOng, Adotante, TokenSenha, sequelize,
} = require('../../models');
const { erro } = require('../../comum/erros');
const email = require('../../comum/email');

// Carrega o usuário com o vínculo do perfil, que é de onde sai o idOng.
const comPerfil = (id) =>
  Usuario.findByPk(id, {
    include: [
      { model: ResponsavelOng, as: 'responsavel' },
      { model: VoluntarioOng, as: 'voluntario' },
      { model: Adotante, as: 'adotante' },
    ],
  });

const ongDo = (usuario) =>
  usuario.responsavel?.idOng ?? usuario.voluntario?.idOng ?? null;

async function autenticar(email, senha) {
  // Mensagem única para e-mail inexistente e senha errada: dizer qual dos
  // dois falhou entrega para quem tenta descobrir quais e-mails existem.
  const generico = erro.requisicao('E-mail ou senha incorretos.');

  const achado = await Usuario.findOne({
    where: { email: String(email || '').trim().toLowerCase() },
  });
  if (!achado || !achado.ativo) throw generico;
  if (!(await achado.conferirSenha(senha))) throw generico;

  return comPerfil(achado.id);
}

// ---- criar conta de adotante pela tela
//
// Só adotante se cadastra sozinho. Conta da equipe de uma ONG continua sendo
// criada pela própria ONG: deixar alguém se declarar voluntário daria acesso
// aos dados de todos os adotantes dela. Por isso o perfil não vem do
// formulário — é fixo aqui, e qualquer "tipoUsuario" enviado é ignorado.
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// A mesma regra no cadastro e na troca de senha. Devolve o problema, ou null.
function validarSenha(senha) {
  if (typeof senha !== 'string') return 'A senha precisa ter de 8 a 72 caracteres.';
  // 72 é o limite do bcrypt: acima disso o resto da senha seria ignorado
  // sem ninguém perceber.
  if (senha.length < 8 || senha.length > 72) return 'A senha precisa ter de 8 a 72 caracteres.';
  if (!/[a-zA-Z]/.test(senha) || !/\d/.test(senha)) return 'Use letras e números na senha.';
  return null;
}

function validarCadastro(corpo) {
  const nome = String(corpo.nome || '').trim().replace(/\s+/g, ' ');
  const email = String(corpo.email || '').trim().toLowerCase();
  const senha = typeof corpo.senha === 'string' ? corpo.senha : '';
  const telefone = String(corpo.telefone || '').trim();
  const infoAdocao = String(corpo.infoAdocao || '').trim();

  const problemas = [];
  if (nome.length < 2 || nome.length > 120) problemas.push({ campo: 'nome', mensagem: 'Informe seu nome.' });
  if (!EMAIL.test(email) || email.length > 120) problemas.push({ campo: 'email', mensagem: 'E-mail inválido.' });
  const problemaSenha = validarSenha(senha);
  if (problemaSenha) problemas.push({ campo: 'senha', mensagem: problemaSenha });
  if (telefone && !/^[\d\s()+-]{8,20}$/.test(telefone)) {
    problemas.push({ campo: 'telefone', mensagem: 'Telefone inválido.' });
  }
  if (infoAdocao.length > 500) {
    problemas.push({ campo: 'infoAdocao', mensagem: 'Resuma em até 500 caracteres.' });
  }
  if (problemas.length) throw erro.requisicao(problemas[0].mensagem, problemas);
  return { nome, email, senha, telefone: telefone || null, infoAdocao: infoAdocao || null };
}

async function cadastrarAdotante(corpo) {
  const dados = validarCadastro(corpo || {});
  const existente = await Usuario.findOne({ where: { email: dados.email } });
  if (existente) {
    throw erro.conflito('Já existe uma conta com este e-mail. Entre com ela ou use outro e-mail.');
  }
  const senhaHash = await Usuario.gerarHash(dados.senha);
  // Usuário e perfil de adotante nascem juntos ou não nascem.
  const criado = await sequelize.transaction(async (transaction) => {
    const usuario = await Usuario.create({
      nome: dados.nome, email: dados.email, senhaHash, tipoUsuario: 'adotante', ativo: true,
    }, { transaction });
    await Adotante.create({
      idUsuario: usuario.id, telefone: dados.telefone, infoAdocao: dados.infoAdocao,
    }, { transaction });
    return usuario;
  });
  return comPerfil(criado.id);
}

const paraSessao = (usuario) => ({
  id: usuario.id,
  nome: usuario.nome,
  tipoUsuario: usuario.tipoUsuario,
  idOng: ongDo(usuario),
});

// ---- recuperar senha pelo e-mail
//
// O código do link é aleatório (32 bytes), vai só no e-mail e no banco fica
// apenas o hash dele. Vale 1 hora e uma vez só.
const VALIDADE_DO_LINK_MS = 60 * 60 * 1000;
const hashDoCodigo = (codigo) => crypto.createHash('sha256').update(String(codigo)).digest('hex');

// Pede o link. Não diz se o e-mail tem conta: quem chama responde sempre a
// mesma coisa, para o formulário não servir de teste de "este e-mail existe?".
async function pedirTrocaDeSenha(emailInformado) {
  const endereco = String(emailInformado || '').trim().toLowerCase();
  if (!EMAIL.test(endereco) || endereco.length > 120) return;

  const usuario = await Usuario.findOne({ where: { email: endereco } });
  if (!usuario || !usuario.ativo) return;

  const codigo = crypto.randomBytes(32).toString('base64url');
  await sequelize.transaction(async (transaction) => {
    // Só o link mais novo vale: os anteriores que ainda estavam abertos morrem.
    await TokenSenha.update(
      { usadoEm: new Date() },
      { where: { idUsuario: usuario.id, usadoEm: null }, transaction }
    );
    await TokenSenha.create({
      idUsuario: usuario.id,
      tokenHash: hashDoCodigo(codigo),
      expiraEm: new Date(Date.now() + VALIDADE_DO_LINK_MS),
    }, { transaction });
  });

  email.avisar({
    para: usuario.email,
    nome: usuario.nome,
    assunto: 'Trocar a senha do ConnectPatas',
    paragrafos: [
      `Olá, ${usuario.nome}.`,
      'Recebemos um pedido para trocar a senha da sua conta. Clique no botão abaixo para escolher uma senha nova. O link vale por 1 hora e só pode ser usado uma vez.',
      'Se não foi você que pediu, pode ignorar este e-mail: a sua senha continua a mesma.',
    ],
    botao: {
      texto: 'Escolher senha nova',
      url: `${email.enderecoDoSite()}/redefinir-senha?codigo=${codigo}`,
    },
    sigiloso: true,
  });
}

const linkInvalido = () =>
  erro.requisicao('Este link não vale mais. Ele expira em 1 hora e só pode ser usado uma vez. Peça um novo.');

// Troca a senha com o código do link. Devolve true se trocou; lança 400 se o
// link não vale ou se a senha nova não segue a regra.
async function redefinirSenha(codigo, senhaNova) {
  if (typeof codigo !== 'string' || codigo.length < 20 || codigo.length > 100) throw linkInvalido();
  const problema = validarSenha(senhaNova);
  if (problema) throw erro.requisicao(problema, [{ campo: 'senha', mensagem: problema }]);

  const senhaHash = await Usuario.gerarHash(senhaNova);

  const usuario = await sequelize.transaction(async (transaction) => {
    // O UPDATE com "usado_em IS NULL" gasta o link e confere se ele ainda
    // valia num passo só: dois cliques ao mesmo tempo não trocam a senha duas vezes.
    const [, gastos] = await TokenSenha.update(
      { usadoEm: new Date() },
      {
        where: {
          tokenHash: hashDoCodigo(codigo),
          usadoEm: null,
          expiraEm: { [Op.gt]: new Date() },
        },
        returning: true,
        transaction,
      }
    );
    if (!gastos.length) throw linkInvalido();

    const dono = await Usuario.findByPk(gastos[0].idUsuario, { transaction });
    if (!dono || !dono.ativo) throw linkInvalido();
    dono.senhaHash = senhaHash;
    await dono.save({ transaction });

    // Quem estava logado com a senha antiga é desconectado em todos os
    // aparelhos: se a troca foi porque alguém descobriu a senha, essa pessoa
    // perde o acesso na hora.
    await sequelize.query(
      "DELETE FROM sessao WHERE (data::json -> 'usuario' ->> 'id') = :id",
      { replacements: { id: String(dono.id) }, transaction }
    );
    return dono;
  });

  // Aviso para o dono da conta: se não foi ele, fica sabendo.
  email.avisar({
    para: usuario.email,
    nome: usuario.nome,
    assunto: 'A senha do ConnectPatas foi trocada',
    paragrafos: [
      `Olá, ${usuario.nome}.`,
      'A senha da sua conta no ConnectPatas acabou de ser trocada, e todos os aparelhos que estavam conectados foram desconectados.',
      'Se não foi você, peça um novo link em "Esqueci minha senha" e avise a ONG.',
    ],
  });
  return true;
}

module.exports = {
  autenticar, comPerfil, ongDo, paraSessao, cadastrarAdotante,
  validarSenha, pedirTrocaDeSenha, redefinirSenha,
};
