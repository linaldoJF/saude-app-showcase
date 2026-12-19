import { useState } from "react";
import api from "../lib/api"; // << default import (corrigido)
import { Link } from "react-router-dom";
import { Mail } from "lucide-react";
import AuthPage, { AuthField, AuthMessage } from "../components/AuthPage.jsx";

export default function Forgot() {
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setMsg("");
    setLoading(true);
    try {
      await api.post("/auth/forgot", { email });
      setMsg({ type: "success", text: "Se o e-mail existir, enviaremos as instruções de recuperação." });
    } catch (err) {
      setMsg({
        type: "error",
        text: err.response?.status === 404
          ? "A recuperação de senha está indisponível."
          : err.response?.data?.message || "Não foi possível solicitar a recuperação de senha.",
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthPage title="Recuperar acesso" description="Informe o e-mail da sua conta para solicitar a redefinição de senha.">
      <form onSubmit={onSubmit} className="auth-form">
        <AuthField
          id="forgot-email"
          name="email"
          label="E-mail"
          icon={Mail}
          type="email"
          autoComplete="email"
          placeholder="Digite seu e-mail"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <AuthMessage type={msg?.type}>{msg?.text}</AuthMessage>
        <button type="submit" className="auth-submit" disabled={loading}>
          {loading ? "Enviando…" : "Solicitar recuperação"}
        </button>
      </form>
      <div className="auth-alternative">
        <Link to="/login" className="auth-link">Voltar ao login</Link>
      </div>
    </AuthPage>
  );
}
