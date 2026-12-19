import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../stores/auth-context.js";
import { Mail } from "lucide-react";
import AuthPage, { AuthField, AuthMessage, AuthPassword } from "../components/AuthPage.jsx";

export default function Login() {
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  async function onSubmit(e) {
    e.preventDefault();
    setMsg("");
    setLoading(true);
    try {
      const user = await login(email, senha);
      if (location.state?.from) {
        navigate(location.state.from, { replace: true });
      } else if (user.tipo === "SECUNDARIO") {
        navigate("/servicos", { replace: true });
      } else if (["FISIOTERAPIA", "NUTRICIONISTA", "PSICOLOGO", "CRAS", "MEDICAMENTOS"].includes(user.tipo)) {
        navigate("/painel-especializado", { replace: true });
      } else {
        navigate("/painel", { replace: true });
      }
    } catch (err) {
      setMsg(err?.response?.data?.message || "Falha no login");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthPage
      variant="login"
      title="Acesse sua conta"
      description="Entre no Saúde App para gerenciar seus atendimentos e serviços de saúde."
    >
      <form onSubmit={onSubmit} className="auth-form">
        <AuthField
          id="login-email"
          name="email"
          label="E-mail"
          icon={Mail}
          type="email"
          autoComplete="username"
          placeholder="Digite seu e-mail"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <AuthPassword
          id="login-password"
          name="senha"
          label="Senha"
          autoComplete="current-password"
          placeholder="Digite sua senha"
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
          required
          toggle
        />

        <div className="auth-login-recovery">
          <Link to="/forgot" className="auth-link">Recuperar acesso</Link>
        </div>
        <AuthMessage>{msg}</AuthMessage>
        <button type="submit" className="auth-submit" disabled={loading}>
          {loading ? "Entrando…" : "Entrar"}
        </button>
      </form>

      <div className="auth-alternative">
        <span>Ainda não tem uma conta?</span>
        <Link to="/register" className="auth-link">Criar conta</Link>
      </div>
      <Link to="/forgot" className="auth-link auth-mobile-recovery">Recuperar acesso</Link>
    </AuthPage>
  );
}
