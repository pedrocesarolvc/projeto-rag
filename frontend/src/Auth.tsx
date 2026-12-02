import { useEffect, useRef, useState, type FormEvent, type MouseEvent } from "react";
import { login, registrar } from "./api";

// Etapa 7, seção 7.5: no cadastro adiado, a tela de cadastro/login só
// aparece quando o usuário já subiu um documento e tenta fazer a primeira
// pergunta — nunca antes. Os dois detalhes que fazem essa interrupção não
// irritar: explicar o porquê na própria tela, e (em App.tsx) reenviar a
// pergunta já digitada assim que autenticar, sem pedir para redigitar.
//
// A mesma tela serve a quem já tem conta (botão "Entrar") e à sessão
// vencida. Em todos os casos ela é uma janela SOBRE a tela principal, não
// um bloco dentro dela: o <dialog> nativo escurece o fundo, prende o foco
// do teclado dentro da janela e fecha com Esc, sem código nosso para isso.

interface AuthProps {
  onAutenticado: () => void;
  // Quem já tem conta (entrar, sessão vencida) começa em "login"; quem
  // vem da primeira pergunta ainda não tem, e começa em "registrar".
  modoInicial?: "registrar" | "login";
  // Uma linha de contexto acima da explicação padrão, ex.: "Sua sessão expirou."
  aviso?: string;
  // Chamado quando a janela é dispensada (×, Esc ou clique no fundo).
  onFechar: () => void;
}

export default function Auth({ onAutenticado, modoInicial = "registrar", aviso, onFechar }: AuthProps) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const [modo, setModo] = useState<"registrar" | "login">(modoInicial);
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  // Só existe ao criar conta: quem digita a senha às cegas pode errar uma
  // letra e ficar trancado fora de uma conta que acabou de criar.
  const [confirmacao, setConfirmacao] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  // showModal() só funciona uma vez por abertura; o desenvolvimento
  // (StrictMode) monta duas vezes, então o guard evita o erro na segunda.
  useEffect(() => {
    if (dialogo.current && !dialogo.current.open) dialogo.current.showModal();
  }, []);

  // O fundo escurecido (::backdrop) pertence ao próprio <dialog>: um clique
  // nele chega com o alvo sendo o <dialog>; um clique dentro do conteúdo,
  // não — o contêiner interno ocupa toda a janela.
  function handleCliqueNoFundo(evento: MouseEvent<HTMLDialogElement>) {
    if (evento.target === evento.currentTarget) dialogo.current?.close();
  }

  async function handleSubmit(evento: FormEvent) {
    evento.preventDefault();
    // A confirmação é só do formulário: o servidor recebe uma senha, não
    // duas. Conferir aqui evita criar uma conta com a senha errada.
    if (modo === "registrar" && senha !== confirmacao) {
      setErro("As senhas não coincidem.");
      return;
    }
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
    <dialog
      ref={dialogo}
      className="modal-auth"
      aria-labelledby="auth-titulo"
      onClose={onFechar}
      onClick={handleCliqueNoFundo}
    >
      <div className="modal-conteudo">
        <button
          type="button"
          className="modal-fechar"
          aria-label="Fechar"
          onClick={() => dialogo.current?.close()}
        >
          ×
        </button>

        <h2 id="auth-titulo" className="modal-titulo">
          {modo === "registrar" ? "Criar conta" : "Entrar"}
        </h2>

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
            autoFocus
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
          {modo === "registrar" && (
            <input
              type="password"
              value={confirmacao}
              onChange={(e) => setConfirmacao(e.target.value)}
              placeholder="confirmar senha"
              aria-label="Confirmar senha"
              autoComplete="new-password"
              required
              disabled={enviando}
            />
          )}
          <button type="submit" disabled={enviando}>
            {enviando ? "Enviando…" : modo === "registrar" ? "Criar conta" : "Entrar"}
          </button>
        </form>

        {erro && <p className="erro">{erro}</p>}

        <button
          type="button"
          className="auth-alternar"
          onClick={() => {
            setModo(modo === "registrar" ? "login" : "registrar");
            // um erro do modo anterior ("senhas não coincidem") não vale no outro
            setErro(null);
            setConfirmacao("");
          }}
        >
          {modo === "registrar" ? "Já tenho conta" : "Ainda não tenho conta"}
        </button>
      </div>
    </dialog>
  );
}
