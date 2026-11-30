// Avisos por e-mail do processo de adoção.
//
// A ONG fica sabendo quando chega um pedido novo, e o adotante fica sabendo
// cada vez que o pedido dele muda de etapa. São só avisos: quem decide e
// conversa continua sendo o sistema, e o e-mail só chama a pessoa para lá.
const email = require('../../comum/email');
const { ResponsavelOng, Usuario } = require('../../models');

const linkDaSolicitacao = (id) => `${email.enderecoDoSite()}/solicitacoes/${id}`;

// O que o adotante lê para cada status novo.
const TEXTO_DO_STATUS = {
  'Em análise': (animal) => [
    `A ONG começou a analisar o seu pedido de adoção de ${animal}.`,
    'Nessa etapa a equipe pode mandar perguntas pela conversa do pedido. Fique de olho para responder.',
  ],
  'Aprovada': (animal) => [
    `Boa notícia: o seu pedido de adoção de ${animal} foi aprovado!`,
    'A ONG vai combinar com você, pela conversa do pedido, o dia de buscar o animal.',
  ],
  'Concluída': (animal) => [
    `A adoção de ${animal} foi concluída. Obrigado por adotar!`,
    'Se surgir qualquer dúvida de cuidados, o assistente do site e a ONG continuam à disposição.',
  ],
  'Recusada': (animal) => [
    `O seu pedido de adoção de ${animal} não foi aprovado desta vez.`,
  ],
};

// ONG: chegou um pedido novo.
// Nunca lança: um aviso que falha não pode derrubar o pedido já gravado.
async function pedidoNovo(solicitacao) {
  let responsavel;
  try {
    responsavel = await ResponsavelOng.findOne({
      where: { idOng: solicitacao.animal.idOng },
      include: [{ model: Usuario, as: 'usuario', attributes: ['nome', 'email', 'ativo'] }],
    });
  } catch (e) {
    console.error(`[aviso] não achei o responsável da ONG: ${e.message}`);
    return;
  }
  const destino = responsavel?.usuario;
  if (!destino || !destino.ativo) return;

  email.avisar({
    para: destino.email,
    nome: destino.nome,
    assunto: `Novo pedido de adoção: ${solicitacao.animal.nome}`,
    paragrafos: [
      `Olá, ${destino.nome}.`,
      `${solicitacao.adotante?.usuario?.nome || 'Uma pessoa'} pediu para adotar ${solicitacao.animal.nome}.`,
      'Os dados de quem pediu e a conversa estão no painel da ONG.',
    ],
    botao: { texto: 'Ver o pedido', url: linkDaSolicitacao(solicitacao.id) },
  });
}

// Adotante: o pedido mudou de etapa.
// motivo: o texto que a ONG escreveu ao recusar, quando escreveu.
// outroAdotou: o pedido foi encerrado porque o animal foi adotado por outra pessoa.
function statusNovo(solicitacao, { motivo, outroAdotou } = {}) {
  const pessoa = solicitacao.adotante?.usuario;
  const montar = TEXTO_DO_STATUS[solicitacao.status];
  if (!pessoa?.email || !montar) return;

  const animal = solicitacao.animal.nome;
  let paragrafos = montar(animal);
  if (solicitacao.status === 'Recusada') {
    if (outroAdotou) {
      paragrafos = [
        `${animal} foi adotado por outra família, então o seu pedido foi encerrado.`,
        'Ainda há outros animais esperando um lar no catálogo do ConnectPatas.',
      ];
    } else if (motivo) {
      paragrafos = [...paragrafos, `O que a ONG escreveu: "${motivo}"`];
    }
  }

  email.avisar({
    para: pessoa.email,
    nome: pessoa.nome,
    assunto: `Seu pedido de adoção de ${animal}: ${solicitacao.status.toLowerCase()}`,
    paragrafos: [`Olá, ${pessoa.nome}.`, ...paragrafos],
    botao: { texto: 'Ver o meu pedido', url: linkDaSolicitacao(solicitacao.id) },
  });
}

module.exports = { pedidoNovo, statusNovo };
