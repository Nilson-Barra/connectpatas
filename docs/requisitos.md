# Requisitos e situação de cada um

Esta é a lista de requisitos do Documento Técnico do ConnectPatas (Seções 2.1,
2.2 e 2.4), com a situação de cada um na versão atual e onde ele é verificado.
Os nomes dos testes automáticos são os de `backend/tests/api.test.js`, e o
teste de fumaça é o `backend/scripts/fumaca.sh`.

Situações usadas:

- **Pronto:** funciona no sistema publicado e tem teste.
- **Parcial:** existe uma parte, e o que falta está no `TODO.md`.

## Requisitos funcionais

| ID | Requisito | Situação | Onde está e como é verificado |
|---|---|---|---|
| RF01 | Cadastro de ONGs parceiras e dos dados institucionais | Parcial | A API lê e edita os dados da ONG (`GET` e `PUT /api/ong`), e só o responsável pode editar. A ONG de demonstração vem da carga inicial: ainda não há tela para criar uma ONG nova nem para editar os dados dela. Teste de fumaça: "dados da ONG" e "voluntário NÃO edita os dados da ONG". |
| RF02 | Cadastro de animais acolhidos | Pronto | Tela "Animais acolhidos", na área da ONG. Testes "voluntário cadastra animal" e "recusa animal sem nome". |
| RF03 | Informações do animal (espécie, idade, saúde, situação) | Pronto | Mesma tela, com foto do animal. Testes do grupo "foto do animal (RF03)" e "permite editar os demais campos". |
| RF04 | Status do animal: disponível, em processo, adotado | Pronto | O status acompanha o processo de adoção sozinho, e não pode ser trocado à mão enquanto há pedido aberto. Testes "não deixa editar à mão o status de animal em processo de adoção" e "percorre o processo até a adoção e marca o animal como adotado". |
| RF05 | Cadastro de interessados em adoção | Pronto | Tela "Criar conta". Grupo de testes "criar conta pela tela (adotante)", com 10 testes. |
| RF06 | Registro de solicitações de adoção | Pronto | Botão "Solicitar adoção" na ficha do animal. Testes "adotante abre solicitação e o animal sai do catálogo público" e "não deixa solicitar animal que já está em processo". |
| RF07 | Acompanhamento das etapas da adoção | Pronto | Fila da ONG e "Minhas solicitações" do adotante, com as etapas e avisos por e-mail. Testes "recusa pular etapas do processo" e "avisa o adotante a cada etapa, e o motivo quando recusa". |
| RF08 | Registro das informações do processo entre ONG e interessado | Pronto | Dados do pedido (moradia, outros animais, disponibilidade), observações e motivo da recusa. Testes do grupo "processo de adoção". |
| RF09 | Canal de comunicação entre ONG e adotante | Pronto | Conversa dentro de cada solicitação, além dos avisos por e-mail. Testes do grupo "mensagens da solicitação (UC08)". |
| RF10 | ONG consulta os animais cadastrados e as situações | Pronto | Tela "Animais acolhidos", com todos os status. Teste de fumaça "lista de animais da ONG". |
| RF11 | Painel de acompanhamento da ONG | Pronto | Tela "Painel", só do responsável. Testes "responsável acessa o painel" e "o painel traz o resumo das solicitações". |
| RF12 | Divulgação dos animais disponíveis | Pronto | Catálogo público com fotos, filtro "Gato ou cachorro", porte, busca e páginas de 12. Grupo de testes "consulta pública de animais (UC04)" e "catálogo em páginas". |

## Requisitos não funcionais

| ID | Requisito | Situação | Como é atendido |
|---|---|---|---|
| RNF01 | Interface simples, sem exigir conhecimento técnico | Pronto | Telas com poucos campos, textos curtos e mensagens de erro em linguagem comum. |
| RNF02 | Informações organizadas e claras | Pronto | Ficha do animal, etapas do pedido em linha do tempo e painel com totais. |
| RNF03 | Controle de acesso por perfil | Pronto | Três perfis (responsável, voluntário e adotante), conferidos no servidor. Grupos de testes "autenticação" e "autorização por perfil", mais 8 verificações do teste de fumaça. |
| RNF04 | Dados consistentes, sem perda | Pronto | Transações no banco: pedido e status do animal mudam juntos ou não mudam. Banco PostgreSQL no Neon. |
| RNF05 | Tempo de resposta adequado | Pronto | Catálogo em páginas de 12, fotos reduzidas para 800 px em WebP e índice de busca na base de conhecimento. No plano gratuito do Render o primeiro acesso depois de 15 minutos parado demora cerca de um minuto. |
| RNF06 | Compatível com os principais navegadores | Pronto | Telas em React com HTML e CSS padrão, testadas no Chromium. |
| RNF07 | Fácil de manter e evoluir | Pronto | Arquitetura em camadas, padrão Repository e um módulo por assunto no backend. |
| RNF08 | Informações fáceis de consultar pela ONG | Pronto | Filtro por status na fila de solicitações e totais por status no painel. |
| RNF09 | Controle de versão | Pronto | Git e GitHub, com proteção da branch `main`: nada entra sem pull request e sem a esteira verde. |
| RNF10 | Estrutura que permita testar | Pronto | 100 testes automáticos, teste de fumaça com 28 verificações e esteira com SAST, SCA e DAST. |

Requisitos do assistente com IA, que entraram depois de os stakeholders
pedirem uma funcionalidade com agente de IA (os números seguem os comentários
do código):

| ID | Requisito | Como é atendido |
|---|---|---|
| RNF12 | A resposta do assistente guarda de onde veio e o quanto se sustenta, e manda procurar o veterinário em sinal de urgência | Toda resposta traz a fonte e a nota de confiança. O aviso de urgência é colocado pelo código, e não depende de a IA lembrar. |
| RNF14 | O assistente só fala de animais e de adoção | Uma trava de palavras recusa a pergunta antes de buscar. Na busca pela internet, a própria IA recebe a mesma regra. |
| RNF15 | Item da base de conhecimento só entra com fonte e com quem validou | Campos obrigatórios no banco. Teste "recusa item de conhecimento sem fonte nem validador". |

## Casos de uso

| Caso de uso | Situação |
|---|---|
| UC01 Cadastrar ONG | Parcial (ver RF01) |
| UC02 Cadastrar animal | Pronto |
| UC03 Atualizar dados do animal | Pronto |
| UC04 Consultar animais disponíveis | Pronto |
| UC05 Solicitar adoção | Pronto |
| UC06 Gerenciar solicitações de adoção | Pronto |
| UC07 Acompanhar processo de adoção | Pronto |
| UC08 Comunicar-se com o interessado | Pronto |
| UC09 Consultar painel de acompanhamento | Pronto |
| UC10 Divulgar animal para adoção | Pronto |
| UC11 Perguntar ao assistente de cuidados | Pronto |
| UC12 Encaminhar a dúvida para a ONG | Pronto |
| UC13 Manter a base de conhecimento | Pronto |

Além do que estava nos requisitos, também foram entregues: recuperar senha
pelo e-mail, avisos por e-mail do processo de adoção, fotos dos animais e
publicação do site no Render.
