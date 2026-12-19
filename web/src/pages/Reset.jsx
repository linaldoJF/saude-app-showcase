import { useMemo, useState } from "react";
import api from "../lib/api"; // << default import
import { useSearchParams, Link, useNavigate } from "react-router-dom";
import AuthPage, { AuthMessage, AuthPassword } from "../components/AuthPage.jsx";

export default function Reset() {
  const [sp] = useSearchParams();
  const token = useMemo(() => sp.get("token") || "", [sp]);

  const [senha, setSenha] = useState("");
  const [confirm, setConfirm] = useState("");
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const disabled = !token || !senha || senha !== confirm || msg?.type === "success";
  const passwordsDiffer = Boolean(confirm) && senha !== confirm;

  async function onSubmit(e) {
    e.preventDefault();
    setMsg("");
    setLoading(true);
    try {
      await api.post("/auth/reset", { token, senha });
      setMsg({ type: "success", text: "Senha redefinida com sucesso. Redirecionando para o login…" });
      setTimeout(() => navigate("/login"), 1000);
    } catch (err) {
      setMsg({
        type: "error",
        text: err.response?.status === 404
          ? "A redefinição de senha está indisponível."
          : err.response?.data?.message || "Não foi possível redefinir a senha.",
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthPage title="Redefinir senha" description="Escolha uma nova senha para a sua conta.">
      {token ? (
        <form onSubmit={onSubmit} className="auth-form">
          <AuthPassword
            id="reset-password"
            name="senha"
            label="Nova senha"
            autoComplete="new-password"
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
            minLength={6}
            required
          />
          <AuthPassword
            id="reset-confirm"
            name="confirmacao"
            label="Confirmar nova senha"
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            aria-describedby={passwordsDiffer ? "reset-confirm-help" : undefined}
            aria-invalid={passwordsDiffer || undefined}
            minLength={6}
            required
          >
            {passwordsDiffer && (
              <p id="reset-confirm-help" className="auth-password-guide">As senhas precisam ser iguais.</p>
            )}
          </AuthPassword>
          <AuthMessage type={msg?.type}>{msg?.text}</AuthMessage>
          <button type="submit" className="auth-submit" disabled={loading || disabled}>
            {loading ? "Salvando…" : "Salvar nova senha"}
          </button>
        </form>
      ) : (
        <AuthMessage>Link inválido ou ausente.</AuthMessage>
      )}
      <div className="auth-alternative">
        <Link to="/login" className="auth-link">Voltar ao login</Link>
      </div>
    </AuthPage>
  );
}
