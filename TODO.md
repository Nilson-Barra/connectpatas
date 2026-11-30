# O que ainda falta

Lista do que está em aberto no ConnectPatas, da mais importante para a menos
importante. Ao terminar um item, mova-o para "Feito" com o número do pull
request.

## Para o uso real

- [ ] Piloto com uma ONG parceira da região (ver `docs/extensao.md`).
- [ ] Tela para cadastrar uma ONG nova e editar os dados dela (RF01 e UC01 estão
      parciais: a API já edita, mas não há tela, e a ONG vem da carga inicial).
- [ ] Aviso de privacidade (LGPD) e um jeito de o adotante pedir a exclusão dos
      dados dele.
- [ ] Apagar as contas de demonstração, ou trocar as senhas delas, antes de
      usar com dados reais.
- [ ] Trocar a senha do banco no Neon e as chaves do Groq e do Brevo se alguma
      tiver aparecido fora do Render.
- [ ] Base de conhecimento revisada por um veterinário parceiro da ONG.

## Melhorias

- [ ] Relatórios para a ONG: adoções por mês e quanto tempo cada etapa leva.
- [ ] Acompanhamento depois da adoção: lembrar a família das vacinas e saber
      como o animal está.
- [ ] Permitir instalar o site no celular, como um aplicativo.
- [ ] Teste automático com duas solicitações ao mesmo tempo para o mesmo animal
      (CT12 do Documento Técnico).
- [ ] Testes das telas pelo navegador (o Documento Técnico prevê o Cypress).
- [ ] Atualizar o react-router para a versão 7 e o vite para a 8 (ver
      `docs/seguranca/triagem.md`).

## Feito

- [x] Avisos por e-mail, recuperar senha e varredura semanal do ZAP (#24)
- [x] Filtro "Gato ou cachorro" no catálogo (#22)
- [x] Site publicado no Render (#21)
- [x] Assistente com IA e busca na internet, fotos dos animais e criar conta
      pela tela (#20)
