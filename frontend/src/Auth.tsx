import { useState, type FormEvent } from "react";
import { login, registrar } from "./api";

// Etapa 7, seção 7.5: no cadastro adiado, a tela de cadastro/login só
// aparece quando o usuário já subiu um documento e tenta fazer a primeira
// pergunta — nunca antes. Os dois detalhes que fazem essa interrupção não
// irritar: explicar o porquê na própria tela, e (em App.tsx) reenviar a
// pergunta já digitada assim que autenticar, sem pedir para redigitar.
//
// A mesma tela também serve a quem já tem conta: pelo botão "Entrar" da
// estante, e quando a sessão vence no meio do uso. Nesses casos ela abre
// já em "entrar" (e não em "criar conta") e pode ser dispensada.

interface AuthProps {
  onAutenticado: () => void;
  // Quem já tem conta (entrar, sessão vencida) começa em "login"; quem
  // vem da primeira pergunta ainda não tem, e começa em "registrar".
  modoInicial?: "registrar" | "login";
  // Uma linha de contexto acima da explicação padrão, ex.: "Sua sessão expirou."
  aviso?: string;
  // Presente quando a tela pode ser dispensada ("agora não").
  onFechar?: () => void;
}

export default function Auth({ onAutenticado, modoInicial = "registrar", aviso, onFechar }: AuthProps) {
  const [modo, setModo] = useState<"registrar" | "login">(modoInicial);
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function handleSubmit(evento: FormEvent) {
    evento.preventDefault();
    setEnviando(true);
    setErro(null);
    try {
      if (modo === "registrar") {
        await registrar(email, senha);
      } else {
        await login(email, senha);
      }
      onAutenticado();
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Falha ao autenticar.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <section className="cartao auth">
      {aviso && <p className="auth-aviso">{aviso}</p>}
      <p className="auth-explicacao">
        {modo === "registrar"
          ? "Crie uma conta para salvar este documento e suas perguntas."
          : "Entre na sua conta para continuar."}
      </p>

      <form onSubmit={handleSubmit} className="form-auth">
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="e-mail"
          aria-label="E-mail"
          autoComplete="email"
          required
          disabled={enviando}
        />
        <input
          type="password"
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
          placeholder="senha (mínimo 8 caracteres)"
          aria-label="Senha"
          autoComplete={modo === "registrar" ? "new-password" : "current-password"}
          minLength={8}
          required
          disabled={enviando}
        />
        <button type="submit" disabled={enviando}>
          {enviando ? "Enviando…" : modo === "registrar" ? "Criar conta" : "Entrar"}
        </button>
      </form>

      {erro && <p className="erro">{erro}</p>}

      <div className="auth-links">
        <button
          type="button"
          className="auth-alternar"
          onClick={() => setModo(modo === "registrar" ? "login" : "registrar")}
        >
          {modo === "registrar" ? "Já tenho conta" : "Criar uma conta"}
        </button>
        {onFechar && (
          <button type="button" className="auth-alternar" onClick={onFechar}>
            Agora não
          </button>
        )}
      </div>
    </section>
  );
}
