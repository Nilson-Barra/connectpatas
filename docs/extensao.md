# Aplicabilidade e extensão

## Onde o ConnectPatas se aplica

O sistema foi pensado para ONGs e protetores independentes que cuidam de
animais acolhidos e fazem adoções, mas que hoje organizam tudo em caderno,
planilha e conversa de celular. Para elas o ConnectPatas resolve três coisas:

- **Os dados dos animais ficam num lugar só:** espécie, idade, saúde, foto e
  situação de cada um.
- **Cada adoção fica registrada,** do pedido até a entrega, com as etapas, a
  conversa com o adotante e o motivo quando o pedido é recusado.
- **O adotante é bem atendido sem sobrecarregar a equipe:** acompanha o pedido
  pelo site, recebe avisos por e-mail e tira dúvidas de cuidados com o
  assistente, que só usa conteúdo validado pela ONG.

Ele roda inteiro em serviços com plano gratuito (Render, Neon, Groq e Brevo),
então uma ONG pequena consegue usar sem pagar hospedagem, dentro dos limites
desses planos.

## Plano de extensão

1. **Ouvir uma ONG parceira da região.** Entrevistas e reuniões para validar
   os requisitos com quem vai usar no dia a dia.
2. **Piloto com quem usa.** A equipe da ONG e alguns adotantes usam o sistema
   por algumas semanas e respondem a um questionário curto. O que aparecer vira
   ajuste.
3. **Ensinar a usar.** Uma oficina curta para a equipe da ONG e um guia simples
   de uso, com prints das telas.
4. **Base de conhecimento da própria ONG.** A ONG troca os 20 temas de
   demonstração pelos dela, revisados por um veterinário parceiro, e passa a
   manter a base pela tela.
5. **Abrir para outras ONGs.** O código é aberto (licença Apache 2.0) e a
   documentação é livre (CC0). Qualquer ONG pode publicar a própria cópia
   seguindo o passo a passo do README.

## O que precisa mudar para uso real

- **Cadastro de ONG pela tela.** Hoje a ONG vem da carga inicial (RF01
  parcial).
- **Dados reais exigem cuidado com a LGPD.** O sistema guarda nome, e-mail e
  telefone de adotantes. Antes do piloto é preciso um aviso de privacidade e
  uma forma de a pessoa pedir a exclusão dos dados.
- **Planos gratuitos têm limites.** No Render o site dorme depois de 15
  minutos parado, e o primeiro acesso seguinte demora cerca de um minuto. O
  Brevo grátis manda até 300 e-mails por dia. Para uma ONG pequena isso basta,
  mas com mais movimento vale um plano pago.
- **Trocar as senhas e chaves de demonstração.** As contas de demonstração usam
  a mesma senha, que está no README. Num uso real elas precisam ser apagadas
  ou ter as senhas trocadas.

Os itens que ainda faltam estão no [TODO.md](../TODO.md).
