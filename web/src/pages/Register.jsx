import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../stores/auth-context.js";
import { formatPhoneNumber, validatePhoneNumber } from "../utils/phone";
import { validatePassword, sanitizeInput, isValidEmail, isValidCPF } from "../utils/security";
import AuthPage, { AuthField, AuthMessage, AuthPassword } from "../components/AuthPage.jsx";

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    nome: "",
    cpf: "",
    endereco: "",
    telefone: "",
    email: "",
    login: "",
    senha: "",
    unidadeSaude: "UNIDADE_1",
    notificacoesSMS: true,
    notificacoesWhatsApp: true,
  });
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);
  const [passwordErrors, setPasswordErrors] = useState([]);
  const [passwordStrength, setPasswordStrength] = useState(0);

  function setField(field, v) {
    // Sanitiza inputs de texto
    const sanitized = typeof v === 'string' ? sanitizeInput(v) : v;
    setForm((p) => ({ ...p, [field]: sanitized }));
  }

  function handlePasswordChange(value) {
    setForm((prev) => ({ ...prev, senha: value }));
    const validation = validatePassword(value);
    setPasswordErrors(validation.errors);
    
    // Calcula força da senha (0-4)
    let strength = 0;
    if (value.length >= 8) strength++;
    if (/[A-Z]/.test(value)) strength++;
    if (/[a-z]/.test(value) && /[0-9]/.test(value)) strength++;
    if (/[!@#$%^&*(),.?":{}|<>]/.test(value)) strength++;
    setPasswordStrength(strength);
  }

  function handlePhoneChange(value) {
    setForm((prev) => ({ ...prev, telefone: formatPhoneNumber(value) }));
  }

  function handleCheckboxChange(field, checked) {
    setForm((prev) => ({ ...prev, [field]: checked }));
  }

  async function onSubmit(e) {
    e.preventDefault();
    setMsg("");
    setLoading(true);

    // Validação de email
    if (!isValidEmail(form.email)) {
      setMsg("E-mail inválido");
      setLoading(false);
      return;
    }

    // Validação de CPF
    if (form.cpf && !isValidCPF(form.cpf)) {
      setMsg("CPF inválido");
      setLoading(false);
      return;
    }

    // Validação de telefone
    if (form.telefone && !validatePhoneNumber(form.telefone)) {
      setMsg("Número de telefone inválido. Use o formato (XX) XXXXX-XXXX");
      setLoading(false);
      return;
    }

    // Validação de senha forte
    const passwordValidation = validatePassword(form.senha);
    if (!passwordValidation.isValid) {
      setMsg(passwordValidation.errors[0]);
      setLoading(false);
      return;
    }

    try {
      await register(form);
      navigate("/servicos", { replace: true });
    } catch (err) {
      const errorData = err?.response?.data;
      if (errorData?.errors) {
        setMsg(errorData.errors.join(", "));
      } else {
        setMsg(errorData?.message || "Erro ao registrar.");
      }
    } finally {
      setLoading(false);
    }
  }

  const strengthLabel = ["Fraca", "Fraca", "Média", "Boa", "Forte"][passwordStrength];

  return (
    <AuthPage variant="register" title="Criar conta" description="Cadastre-se para acessar os serviços de saúde como cidadão.">
      <form onSubmit={onSubmit} className="auth-form auth-form--register">
        <AuthField
          className="auth-span"
          id="register-name"
          name="nome"
          label="Nome completo"
          autoComplete="name"
          value={form.nome}
          onChange={(e) => setField("nome", e.target.value)}
          required
        />
        <AuthField
          id="register-cpf"
          name="cpf"
          label="CPF"
          inputMode="numeric"
          value={form.cpf}
          onChange={(e) => setField("cpf", e.target.value)}
          placeholder="Somente números"
        />
        <AuthField
          id="register-phone"
          name="telefone"
          label="Telefone"
          type="tel"
          autoComplete="tel-national"
          value={form.telefone}
          onChange={(e) => handlePhoneChange(e.target.value)}
        />
        <AuthField
          className="auth-span"
          id="register-address"
          name="endereco"
          label="Endereço"
          autoComplete="street-address"
          value={form.endereco}
          onChange={(e) => setField("endereco", e.target.value)}
        />
        <AuthField
          id="register-email"
          name="email"
          label="E-mail"
          type="email"
          autoComplete="email"
          value={form.email}
          onChange={(e) => setField("email", e.target.value)}
          required
        />
        <AuthField
          id="register-login"
          name="login"
          label="Login"
          autoComplete="username"
          value={form.login}
          onChange={(e) => setField("login", e.target.value)}
        />
        <AuthPassword
          id="register-password"
          name="senha"
          label="Senha"
          autoComplete="new-password"
          value={form.senha}
          onChange={(e) => handlePasswordChange(e.target.value)}
          aria-describedby={form.senha ? "register-password-guide" : undefined}
          required
          toggle
        >
          {form.senha && (
            <div id="register-password-guide" className="auth-password-guide">
              {/* Barra de força da senha */}
              <div className="auth-password-meter" aria-hidden="true">
                {[1, 2, 3, 4].map((level) => (
                  <span key={level} data-filled={passwordStrength >= level} />
                ))}
              </div>
              <p>Força da senha: {strengthLabel}</p>
              {/* Lista de requisitos */}
              {passwordErrors.length > 0 && (
                <ul>
                  {passwordErrors.map((error) => <li key={error}>{error}</li>)}
                </ul>
              )}
            </div>
          )}
        </AuthPassword>

        <div className="auth-field">
          <label htmlFor="register-unit">Unidade de saúde</label>
          <select
            id="register-unit"
            name="unidadeSaude"
            value={form.unidadeSaude}
            onChange={(e) => setField("unidadeSaude", e.target.value)}
          >
            <option value="UNIDADE_1">Unidade Básica Belo Jardim</option>
            <option value="UNIDADE_2">Unidade Básica Mangueira</option>
            <option value="UNIDADE_3">Unidade Básica Aristheu</option>
          </select>
        </div>

        {/* Notification Preferences */}
        <fieldset className="auth-prefs auth-span" aria-describedby="register-notification-help">
          <legend>Preferências de notificação</legend>
          <div className="auth-prefs-options">
            <label>
              <input
                type="checkbox"
                name="notificacoesSMS"
                checked={form.notificacoesSMS}
                onChange={(e) => handleCheckboxChange("notificacoesSMS", e.target.checked)}
              />
              Receber notificações por SMS
            </label>
            <label>
              <input
                type="checkbox"
                name="notificacoesWhatsApp"
                checked={form.notificacoesWhatsApp}
                onChange={(e) => handleCheckboxChange("notificacoesWhatsApp", e.target.checked)}
              />
              Receber notificações por WhatsApp
            </label>
          </div>
          <p id="register-notification-help">As notificações informam sobre mudanças no status das solicitações.</p>
        </fieldset>

        {msg && <div className="auth-span"><AuthMessage>{msg}</AuthMessage></div>}
        <button type="submit" className="auth-submit auth-span" disabled={loading}>
          {loading ? "Criando conta…" : "Criar conta"}
        </button>
      </form>

      <div className="auth-alternative">
        <span>Já tem conta?</span>
        <Link to="/login" className="auth-link">Entrar</Link>
      </div>
    </AuthPage>
  );
}
