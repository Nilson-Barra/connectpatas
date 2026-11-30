# Relatório de desenvolvimento do ConnectPatas

Equipe: Letícia Capovila, Luri Serdan e Nilson Barra.
Disciplina: Práticas de Sociedade e Informática III, ADS, IFSP Hortolândia.
Professor: Carlos Eduardo Pagani.

Este relatório conta como o ConnectPatas foi construído: o que foi feito em
cada fase, como a IA do assistente foi ajustada até funcionar bem, quais falhas
apareceram e como foram corrigidas, e como o sistema é testado. Os requisitos
e a situação de cada um estão em [requisitos.md](requisitos.md), a proposta de
extensão em [extensao.md](extensao.md) e o que ainda falta em
[TODO.md](../TODO.md).

## 1. O projeto em poucas palavras

O ConnectPatas é um sistema web para ONGs de proteção animal. A ONG cadastra
os animais acolhidos e mostra os disponíveis num catálogo público. Ela também
acompanha cada pedido de adoção, da solicitação até a entrega, e conversa com
o adotante dentro do próprio sistema. Quem vai adotar cria a conta pela tela,
pede a adoção, acompanha as etapas e recebe avisos por e-mail. Também pode
tirar dúvidas de cuidados com um assistente que usa IA.

Tecnologias: React (telas), Node.js com Express (API), Sequelize e PostgreSQL
(banco no Neon), Groq (IA do assistente), Brevo (e-mails) e Render
(publicação). O código fica no GitHub, com uma esteira de testes e de
segurança que roda a cada mudança.

## 2. Linha do tempo

| Quando | O que aconteceu |
|---|---|
| Agosto de 2026 | Documento de Planejamento: escopo, cronograma de 12 semanas, riscos e a metodologia de desenvolvimento com apoio de ferramentas de IA. |
| Setembro de 2026 | Documento Técnico: requisitos, histórias de usuário, casos de uso, diagramas UML, arquitetura, modelo de dados e plano de testes. Os stakeholders pediram uma funcionalidade com agente de IA para a apresentação na SNCT, e a equipe escolheu um assistente de cuidados com os animais. |
| 19/10/2026 | Primeira versão no GitHub, já com a esteira de testes, SAST, SCA e DAST. A primeira rodada achou falhas, que foram corrigidas no mesmo dia (seção 5). O Dependabot passou a abrir pedidos de atualização das bibliotecas. |
| 26/10/2026 | Pull request #20: assistente com a IA do Groq e busca na internet, fotos dos animais, 50 animais a mais na demonstração e criar conta pela tela. PR #21: publicação no Render. PR #22: filtro "Gato ou cachorro" no catálogo. Entrega da apresentação da SNCT. |
| 30/11/2026 | Pull request #24: avisos por e-mail, recuperar senha e varredura de segurança completa toda semana. |

Os detalhes de cada mudança estão nos pull requests do repositório.

## 3. Como a IA foi usada

A IA aparece em dois lugares no projeto.

**Dentro do sistema**, no assistente de cuidados. Ele responde dúvidas de quem
vai adotar (vacina, castração, alimentação, comportamento) usando a base de
conhecimento que a ONG escreveu e validou, que hoje tem 20 temas. A seção 4
conta como ele foi ajustado.

**No desenvolvimento**, como ajudante de programação, seguindo a metodologia
do Documento de Planejamento: desenvolvimento guiado por especificação, com
apoio supervisionado de IA. A IA ajudou a escrever e revisar código, criar os
testes automáticos, corrigir o que as varreduras de segurança apontaram,
montar os dados de demonstração e publicar o site. As decisões ficaram com a
equipe: o que o sistema faz, as regras de negócio e a revisão de cada mudança.
Nada entra na branch `main` sem pull request e sem a esteira verde, então todo
código gerado com apoio de IA passou pelos mesmos testes e varreduras que o
resto.

## 4. Refinamento do assistente com IA

O assistente foi construído em etapas, e cada etapa corrigiu um problema da
anterior.

1. **Primeiro, sem IA nenhuma (modo simulado).** O assistente procurava a
   pergunta na base da ONG por palavras-chave, dava uma nota de confiança para
   cada tema e respondia com o próprio texto do tema, mostrando a fonte. Já
   nessa fase entraram as travas que valem até hoje: pergunta fora do assunto
   de pets é recusada, sinal de urgência ("sangue", "não come") manda
   procurar o veterinário, e sem resposta confiável o assistente não arrisca e
   oferece encaminhar a dúvida para a equipe da ONG.
2. **Nota mínima de confiança.** A nota leva em conta o quanto cada palavra é
   rara na base, para que palavras comuns não puxem o tema errado. O corte
   ficou em 0,34. Abaixo disso o assistente prefere dizer que não sabe.
3. **A IA do Groq entra para escrever a resposta.** O texto da base era
   correto, mas duro de ler. A IA passou a receber só os trechos escolhidos e
   a reescrever em linguagem natural, com a instrução de não inventar nada,
   não dar dose de remédio nem diagnóstico. O primeiro modelo planejado
   (`llama-3.3-70b-versatile`) foi aposentado pelo Groq em 16/08/2026, e o
   assistente passou a usar o `openai/gpt-oss-120b`.
4. **O aviso de urgência saiu da IA e foi para o código.** Pedir para a IA
   lembrar do aviso deixava o aviso dependendo dela. Agora o próprio sistema
   coloca o aviso antes da resposta, e a IA é instruída a não escrever o dela.
5. **Base ampliada de 8 para 20 temas**, com castração, leishmaniose,
   carrapatos, lírio, passeio no calor, medo de fogos, RG animal, guarda
   responsável, como funciona a adoção, caixa de areia, telas de proteção e
   animal idoso.
6. **Perguntas que caíam errado.** "O que faço se achei um carrapato?" e "Como
   faço o RG do meu pet?" recebiam nota baixa. Palavras como "faço", "achei",
   "encontrei" e "acontece" pesavam na nota sem dizer nada sobre o assunto, e
   "RG", com só duas letras, era descartada. A correção foi ignorar essas
   palavras vazias e aceitar siglas curtas. Cada caso ganhou um teste.
7. **Busca na internet quando a base não cobre.** Com o Groq ligado, o
   assistente pesquisa na internet antes de desistir, usando a ferramenta de
   busca do próprio Groq. A IA recebe regras próprias para isso: só fala de
   pets, prefere fontes confiáveis (conselhos de veterinária, universidades,
   governo), nunca indica dose e lista as páginas usadas. Resposta da internet
   sem nenhuma fonte não é mostrada. Como não foi validada pela ONG, continua
   aparecendo o botão de encaminhar a dúvida para a equipe.
8. **Se a IA cair, o assistente continua.** Se o Groq demorar (mais de 10
   segundos para escrever ou 25 para pesquisar), devolver erro ou acabar o
   limite grátis, o assistente responde direto com o texto da base. A chave do
   Groq fica só no servidor.

Todas essas regras têm teste automático. Os testes simulam o Groq, então dá
para conferir tudo sem gastar a chave e sem depender da internet.

## 5. Falhas encontradas e como foram corrigidas

| Falha | Como apareceu | Correção |
|---|---|---|
| Login aceitava tentativas sem limite | DAST (ZAP) na primeira rodada da esteira | Bloqueio por 15 minutos depois de 10 erros seguidos no mesmo e-mail e endereço, sem atrapalhar quem acerta a senha. Tem teste. |
| Cookie de sessão com `SameSite=None` em produção, abrindo espaço para CSRF | SAST (Semgrep) | Cookie com `SameSite=Lax` e `HttpOnly`. Tem teste. |
| Segredo da sessão com um valor reserva fixo no código | SAST | Sem `SESSION_SECRET` forte, o sistema não sobe em produção. |
| CORS aceitando qualquer origem quando a variável não estava configurada | Revisão do SAST | Sem a variável, o CORS fica desligado. Tem teste. |
| Servidor anunciando "Express" e faltando cabeçalhos de proteção | DAST | Cabeçalho removido e proteções contra clickjacking e conteúdo trocado. Tem teste. |
| Bibliotecas com falhas graves (incluindo body-parser e sharp) | SCA (npm audit) | Atualizadas. A biblioteca zod, que não era usada, foi removida. |
| Esteira quebrando por detalhes de ambiente: teste de fumaça sem permissão de execução, Gitleaks sem permissão em pull request e Node 20 sem suporte | Primeiras rodadas no GitHub | Fumaça chamada pelo `bash`, permissão ajustada e Node 22. |
| Testes sem rodar no Windows (`spawnSync npx ENOENT`) | Rodando no computador da equipe | O preparo dos testes passou a chamar o sequelize-cli direto pelo Node. |
| Varredura do ZAP falhando de vez em quando sem motivo no código | Pull request #20 | Falha da ferramenta, não do sistema: rodada de novo e passou. |
| Carga de demonstração com uma categoria que não existe ("Cuidados") | Ao rodar a carga | Temas encaixados nas cinco categorias existentes. |
| "Ver mais animais" repetia uns animais e pulava outros | Testando o catálogo em páginas | Animais cadastrados no mesmo instante mudavam de ordem. A ordem passou a desempatar pelo id. Tem teste. |
| Testes quebraram quando o catálogo passou a ter páginas | Suíte automática | Os testes passaram a pedir a lista inteira. |
| Assistente sem entender perguntas sobre carrapato e RG | Testando perguntas reais | Seção 4, item 6. |
| Modelo de IA planejado foi aposentado | Documentação do Groq | Seção 4, item 3. |
| O Render não encontrava o `render.yaml` | Primeira tentativa de publicar | O arquivo ainda estava só numa branch. Depois do merge do PR #21 na `main`, o Render leu a configuração e publicou. |
| Buscar "gato" trazia cachorros | Uso do site | A busca procurava a palavra na história dos animais ("convive bem com gatos"). Foi criado o filtro "Gato ou cachorro". |
| Render gratuito bloqueia o envio de e-mail por SMTP | Planejando os avisos por e-mail | E-mails enviados pela API do Brevo, por HTTPS. |

Achados que não viraram correção, como falsos positivos, estão justificados em
[seguranca/triagem.md](seguranca/triagem.md).

## 6. Testes

**Testes automáticos:** 100, todos passando. Eles rodam num banco separado,
recriado do zero a cada execução.

| Área | Testes |
|---|---|
| Autenticação e autorização por perfil | 10 |
| Criar conta pela tela | 10 |
| Catálogo público, páginas e cadastro de animal | 7 |
| Processo de adoção | 10 |
| Mensagens da solicitação | 3 |
| Fotos dos animais | 9 |
| Assistente (base, travas, encaminhamento) | 16 |
| Assistente com a IA do Groq e busca na internet | 11 |
| Proteções vindas da esteira de segurança | 7 |
| Avisos por e-mail e envio pelo Brevo | 6 |
| Recuperar senha | 11 |

**Teste de fumaça:** 28 verificações da API de ponta a ponta, com os três
perfis.

**Esteira no GitHub**, a cada pull request: testes, SAST (Semgrep e Gitleaks),
SCA (npm audit e revisão de dependências) e DAST (teste de fumaça e ZAP). O
check "Portão" só fica verde com os quatro, e sem ele não há merge. Toda
segunda de manhã roda também a varredura completa do ZAP, que ataca o sistema
de verdade e abre uma issue com o que encontrar.

**Casos de teste do Documento Técnico (Seção 9.4):**

| Caso | Situação |
|---|---|
| CT01 e CT02 (cadastrar ONG) | Não automatizados: falta a tela de cadastro de ONG (RF01 parcial). |
| CT03 (cadastrar animal) | Coberto: "voluntário cadastra animal". |
| CT04 (alterar status do animal) | Coberto: o status muda pelo processo de adoção ("adotante abre solicitação e o animal sai do catálogo público"). |
| CT05 (consultar disponíveis) | Coberto: "lista somente animais disponíveis". |
| CT06 (registrar solicitação) | Coberto: "adotante abre solicitação e o animal sai do catálogo público". |
| CT07 (animal que deixou de estar disponível) | Coberto: "não deixa solicitar animal que já está em processo". |
| CT08 (atualizar e consultar o andamento) | Coberto: "percorre o processo até a adoção e marca o animal como adotado". |
| CT09 (mensagem da ONG para o interessado) | Coberto: "os dois lados conversam dentro da solicitação". |
| CT10 (painel) | Coberto: "o painel traz o resumo das solicitações". |
| CT11 (acesso sem o perfil) | Coberto: grupo "autorização por perfil". |
| CT12 (duas solicitações ao mesmo tempo) | Coberto em parte: o banco e a transação impedem o segundo pedido, testado em sequência. Não há teste com os dois pedidos ao mesmo tempo. |

## 7. O que ficou em aberto

Está no [TODO.md](../TODO.md). Os principais pontos são o piloto com uma ONG
de verdade e a tela de cadastro de ONG.
