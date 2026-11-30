import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../api';
import { Erro, Sucesso } from '../componentes';

// As duas telas de "esqueci minha senha": pedir o link e escolher a senha nova.

function Moldura({ titulo, texto, children }) {
  return (
    <div className="grid" style={{
      gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
      gap: 28, alignItems: 'center', paddingBlock: 18,
    }}>
      <div className="stack" style={{ gap: 18 }}>
        <span className="eyebrow">Recuperar acesso</span>
        <h1 style={{ fontSize: 'clamp(28px, 5vw, 42px)', lineHeight: 1.12 }}>{titulo}</h1>
        <p className="lede">{texto}</p>
      </div>
      {children}
    </div>
  );
}

export function EsqueciSenha() {
  const [email, setEmail] = useState('');
  const [erro, setErro] = useState('');
  const [resposta, setResposta] = useState('');
  const [enviando, setEnviando] = useState(false);

  async function enviar(e) {
    e.preventDefault();
    setErro('');
    setEnviando(true);
    try {
      const r = await api.esqueciSenha(email);
      setResposta(r.mensagem);
    } catch (erroApi) {
      setErro(erroApi.message);
    }
    setEnviando(false);
  }

  return (
    <Moldura
      titulo="Esqueceu a senha? A gente manda um link."
      texto="Digite o e-mail da sua conta. Você recebe um link para escolher uma senha nova, que vale por 1 hora."
    >
      <form className="card stack" style={{ gap: 16 }} onSubmit={enviar}>
        <div className="stack" style={{ gap: 5 }}>
          <h2>Esqueci minha senha</h2>
          <p className="meta">Lembrou? <Link to="/entrar">Entrar</Link></p>
        </div>

        <div className="f">
          <label htmlFor="re">E-mail</label>
          <input id="re" type="email" autoComplete="email" required maxLength={120}
                 value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>

        <Sucesso>{resposta}</Sucesso>
        <Erro>{erro}</Erro>

        <button className="btn pri wide" type="submit" disabled={enviando}>
          {enviando ? 'Enviando…' : resposta ? 'Enviar de novo' : 'Enviar link'}
        </button>
      </form>
    </Moldura>
  );
}

export function RedefinirSenha() {
  const [busca] = useSearchParams();
  const navegar = useNavigate();
  const codigo = busca.get('codigo') || '';
  const [senha, setSenha] = useState('');
  const [confirmar, setConfirmar] = useState('');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);

  // A mesma regra do servidor, conferida antes para dar o aviso na hora.
  const senhaOk = senha.length >= 8 && /[a-zA-Z]/.test(senha) && /\d/.test(senha);
  const confereOk = confirmar === senha;

  async function enviar(e) {
    e.preventDefault();
    setErro('');
    if (!senhaOk) { setErro('A senha precisa ter pelo menos 8 caracteres, com letras e números.'); return; }
    if (!confereOk) { setErro('As duas senhas não são iguais.'); return; }
    setEnviando(true);
    try {
      await api.redefinirSenha(codigo, senha);
      navegar('/entrar?senha=trocada');
    } catch (erroApi) {
      setErro(erroApi.message);
      setEnviando(false);
    }
  }

  if (!codigo) {
    return (
      <Moldura titulo="Este link está incompleto." texto="Abra o link direto do e-mail, ou peça um novo.">
        <div className="card stack" style={{ gap: 16 }}>
          <Link className="btn pri wide" to="/esqueci-senha">Pedir um link novo</Link>
        </div>
      </Moldura>
    );
  }

  return (
    <Moldura
      titulo="Escolha uma senha nova."
      texto="Depois de trocar, todos os aparelhos que estavam conectados à sua conta saem, e você entra de novo com a senha nova."
    >
      <form className="card stack" style={{ gap: 16 }} onSubmit={enviar} noValidate>
        <h2>Senha nova</h2>

        <div className="f">
          <label htmlFor="ns">Senha nova</label>
          <input id="ns" type="password" autoComplete="new-password" required maxLength={72}
                 value={senha} onChange={(e) => setSenha(e.target.value)} aria-describedby="regra-nova" />
          <span id="regra-nova" className="meta" style={{ color: senha && !senhaOk ? 'var(--acc)' : undefined }}>
            Pelo menos 8 caracteres, com letras e números.
          </span>
        </div>
        <div className="f">
          <label htmlFor="nc">Repita a senha nova</label>
          <input id="nc" type="password" autoComplete="new-password" required maxLength={72}
                 value={confirmar} onChange={(e) => setConfirmar(e.target.value)} />
          {confirmar && !confereOk && (
            <span className="meta" style={{ color: 'var(--acc)' }}>As senhas não são iguais.</span>
          )}
        </div>

        <Erro>{erro}</Erro>
        {erro && /link/i.test(erro) && <Link to="/esqueci-senha">Pedir um link novo</Link>}

        <button className="btn pri wide" type="submit" disabled={enviando}>
          {enviando ? 'Trocando…' : 'Trocar a senha'}
        </button>
      </form>
    </Moldura>
  );
}
