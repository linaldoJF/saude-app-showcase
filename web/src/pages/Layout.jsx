import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  ChevronDown, ClipboardList, Clock3, HeartHandshake, House, LayoutDashboard,
  LayoutGrid, LogOut, Menu, Moon, Sun, User, Users, UserPlus, X,
} from "lucide-react";
import { useAuth } from "../stores/auth-context.js";
import { useTheme } from "../stores/theme";
import MarcaSaude from "../components/MarcaSaude.jsx";
import IdentidadeSaude from "../components/IdentidadeSaude.jsx";
import Dialogo from "../components/Dialogo.jsx";

const citizenLinks = [
  { to: "/servicos", label: "Início", Icon: House },
  { to: "/lista-servicos", label: "Serviços", Icon: LayoutGrid },
  { to: "/solicitacoes", label: "Solicitações", Icon: ClipboardList },
  { to: "/historico", label: "Histórico", Icon: Clock3 },
  { to: "/perfil", label: "Perfil", Icon: User },
  { to: "/suporte", label: "Suporte", Icon: HeartHandshake },
];
const mobileLinks = citizenLinks.filter(({ to }) => to !== "/historico" && to !== "/suporte");
const roles = {
  ADMIN: "Administrador",
  PRIMARIO: "Profissional",
  FISIOTERAPIA: "Fisioterapia",
  NUTRICIONISTA: "Nutrição",
  PSICOLOGO: "Psicologia",
  CRAS: "CRAS",
  MEDICAMENTOS: "Medicamentos",
  SECUNDARIO: "Cidadão",
};

function teamLinks(role, panel) {
  const links = [
    { to: panel, label: "Painel", Icon: LayoutDashboard },
    { to: "/historico", label: "Histórico", Icon: Clock3 },
  ];

  if (role === "ADMIN") links.push({ to: "/gerenciar-usuarios", label: "Usuários", Icon: Users });
  if (["ADMIN", "PRIMARIO"].includes(role)) {
    links.push({ to: "/register-admin", label: "Cadastrar usuário", Icon: UserPlus });
  }
  return [...links, ...citizenLinks.slice(-2)];
}

function Navigation({ links, label, className, fechar }) {
  const { pathname } = useLocation();
  return (
    <nav aria-label={label} className={className}>
      {links.map(({ to, label, Icon }) => {
        const active = pathname === to
          || (to === "/solicitacoes" && pathname === "/minhas")
          || (to === "/lista-servicos" && ["/exames", "/unidades"].includes(pathname));
        return (
          <NavLink key={to} to={to} onClick={fechar} className={active ? "saude-nav-active" : undefined}>
            <Icon size={22} aria-hidden="true" />
            <span>{label}</span>
          </NavLink>
        );
      })}
    </nav>
  );
}

export default function Layout() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [menu, setMenu] = useState("");
  const [saindo, setSaindo] = useState(false);
  const [erroSaida, setErroSaida] = useState("");
  const citizen = user?.tipo === "SECUNDARIO";
  const home = citizen ? "/servicos" : ["ADMIN", "PRIMARIO"].includes(user?.tipo) ? "/painel" : "/painel-especializado";
  const links = citizen ? citizenLinks : teamLinks(user?.tipo, home);
  const nome = user?.nome?.trim() || "";
  const iniciais = nome.split(/\s+/).slice(0, 2).map((palavra) => palavra[0]).join("").toUpperCase();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  function fechar() {
    if (!saindo) setMenu("");
  }

  async function sair() {
    setSaindo(true);
    setErroSaida("");
    try {
      await logout();
      navigate("/login", { replace: true });
    } catch {
      setErroSaida("Não foi possível encerrar a sessão. Tente novamente.");
    } finally {
      setSaindo(false);
    }
  }

  return (
    <div className={`saude-shell ${citizen ? "saude-shell-citizen" : "saude-shell-team"}`}>
      <a className="saude-skip" href="#conteudo">Pular para o conteúdo</a>
      <aside className="saude-sidebar">
        <IdentidadeSaude />
        <Link className="saude-sidebar-brand" to={home}><MarcaSaude /></Link>
        <Navigation className="saude-navigation" links={links} label="Navegação principal" />
      </aside>

      <div className="saude-workspace">
        <header className="saude-header">
          <Link className="saude-mobile-brand" to={home}><MarcaSaude /></Link>
          <span className="saude-header-area">{citizen ? "Área do cidadão" : "Área da equipe"}</span>
          <button
            aria-label="Opções da conta"
            aria-haspopup="dialog"
            aria-expanded={menu === "conta"}
            className={`saude-account-button ${citizen ? "" : "saude-account-desktop"}`}
            onClick={() => setMenu("conta")}
          >
            <span className="saude-avatar" aria-hidden="true">{iniciais || <User size={18} />}</span>
            <span className="saude-account-name"><b>{nome}</b><small>{roles[user?.tipo]}</small></span>
            <ChevronDown size={18} aria-hidden="true" />
          </button>
          {!citizen && (
            <button className="saude-mobile-menu" aria-label="Abrir menu" aria-haspopup="dialog"
              aria-expanded={menu === "navegacao"} onClick={() => setMenu("navegacao")}>
              <Menu size={25} aria-hidden="true" />
            </button>
          )}
        </header>

        <main id="conteudo" tabIndex={-1} className="saude-content"><Outlet /></main>
      </div>

      {citizen && <Navigation className="saude-bottom-nav" links={mobileLinks} label="Navegação móvel" />}

      {menu && (
        <Dialogo fechar={fechar} tituloId="saude-menu-titulo" largura="max-w-sm">
          <div className="saude-menu-dialog">
            <div className="saude-menu-heading">
              <h2 id="saude-menu-titulo">{menu === "conta" ? "Minha conta" : "Menu"}</h2>
              <button className="saude-icon-button" aria-label="Fechar menu" disabled={saindo} onClick={fechar}>
                <X size={22} aria-hidden="true" />
              </button>
            </div>
            <Navigation className="saude-account-links" label="Opções da conta"
              links={menu === "conta" ? citizenLinks.slice(-2) : links} fechar={fechar} />
            <button className="saude-menu-option" onClick={toggleTheme}>
              {theme === "dark" ? <Sun size={21} /> : <Moon size={21} />}
              {theme === "dark" ? "Modo claro" : "Modo escuro"}
            </button>
            <button className="saude-menu-option saude-menu-logout" disabled={saindo} onClick={sair}>
              <LogOut size={21} aria-hidden="true" />
              {saindo ? "Encerrando sessão…" : "Sair da conta"}
            </button>
            {erroSaida && <p role="alert" className="saude-error">{erroSaida}</p>}
          </div>
        </Dialogo>
      )}
    </div>
  );
}
