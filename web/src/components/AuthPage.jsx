import { useState } from "react";
import {
  ClipboardList,
  Cross,
  Eye,
  EyeOff,
  Lock,
  MessageCircle,
  ShieldCheck,
  Users,
} from "lucide-react";
import MarcaSaude from "./MarcaSaude.jsx";
import "./AuthPage.css";

const features = [
  [ClipboardList, "Acompanhe solicitações", "Veja o andamento dos seus atendimentos."],
  [MessageCircle, "Consulte respostas", "Acesse os retornos da equipe de saúde."],
  [Users, "Acesso por perfil", "Use os serviços disponíveis para o seu perfil."],
];

export default function AuthPage({ title, description, children, variant = "compact" }) {
  const isLogin = variant === "login";

  return (
    <main className={`auth-page auth-page--${variant}`}>
      <div className="auth-intro">
        {isLogin && (
          <div className="auth-intro-art" aria-hidden="true">
            <Cross className="auth-intro-cross" strokeWidth={0.16} />
            <div className="auth-intro-photo" />
            <div className="auth-intro-wave" />
          </div>
        )}
        <div className="auth-intro-content">
          <MarcaSaude />
          {isLogin && (
            <>
              <p className="auth-intro-title" data-enter>Atendimento digital com clareza, do pedido à resposta.</p>
              <ul className="auth-features">
                {features.map(([Icon, name, detail]) => (
                  <li key={name}>
                    <span className="auth-feature-icon"><Icon aria-hidden="true" /></span>
                    <div>
                      <p className="auth-feature-title">{name}</p>
                      <p>{detail}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </div>

      <div className="auth-content">
        <section className="auth-card" aria-labelledby="auth-title">
          <h1 id="auth-title">{title}</h1>
          <p className="auth-description">{description}</p>
          {children}
          {isLogin && (
            <div className="auth-demo">
              <ShieldCheck aria-hidden="true" />
              <div>
                <p className="auth-demo-title">Ambiente demonstrativo</p>
                <p>Utilize somente dados fictícios.</p>
              </div>
            </div>
          )}
        </section>
        <footer className="auth-footer">Saúde App · Plataforma de atendimento em saúde</footer>
      </div>
    </main>
  );
}

export function AuthField({ id, label, icon: Icon, action, className = "", children, ...inputProps }) {
  return (
    <div className={`auth-field ${className}`}>
      <label htmlFor={id}>{label}</label>
      <div className="auth-field-control">
        {Icon && <Icon className="auth-field-icon" size={21} aria-hidden="true" />}
        <input id={id} {...inputProps} />
        {action}
      </div>
      {children}
    </div>
  );
}

export function AuthPassword({ toggle = false, ...inputProps }) {
  const [visible, setVisible] = useState(false);

  return (
    <AuthField
      {...inputProps}
      icon={Lock}
      type={visible ? "text" : "password"}
      action={toggle && (
        <button
          type="button"
          className="auth-password-toggle"
          aria-label={visible ? "Ocultar senha" : "Mostrar senha"}
          onClick={() => setVisible(!visible)}
        >
          {visible ? <Eye size={21} aria-hidden="true" /> : <EyeOff size={21} aria-hidden="true" />}
        </button>
      )}
    />
  );
}

export function AuthMessage({ type = "error", children }) {
  return children ? (
    <p className={`auth-message auth-message--${type}`} role={type === "error" ? "alert" : "status"}>
      {children}
    </p>
  ) : null;
}
