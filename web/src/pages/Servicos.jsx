import { useState } from "react";
import { Link } from "react-router-dom";
import { CalendarPlus, ChevronRight, ClipboardList, FlaskConical, HeartHandshake, LayoutGrid, MessageCircle, Pill, Syringe, UserRound } from "lucide-react";
import { useAuth } from "../stores/auth-context.js";
import useSolicitacoes from "../stores/useSolicitacoes.jsx";
import { DetalheSolicitacao, EstadoSolicitacoes, LinhaSolicitacao } from "../components/SolicitacaoVisual.jsx";
import { dataSolicitacao, nomeSolicitacao } from "../utils/solicitacoes.js";

const shortcuts = [
  { to: "/lista-servicos", title: "Solicitar atendimento", text: "Escolha um serviço da sua unidade.", Icon: CalendarPlus },
  { to: "/exames", title: "Solicitar exame", text: "Peça um exame e acompanhe o andamento.", Icon: FlaskConical },
  { href: "#outros-servicos", title: "Ver serviços", text: "Consulte outros serviços disponíveis.", Icon: LayoutGrid },
];

const otherServices = [
  { to: "/unidades", name: "Vacinação", Icon: Syringe },
  { to: "/lista-servicos?service=CRAS", name: "CRAS", Icon: HeartHandshake },
  { to: "/lista-servicos?service=MEDICAMENTOS", name: "Medicamentos", Icon: Pill },
];

function Shortcut({ to, href, title, text, Icon }) {
  const content = (
    <>
      <span className="saude-tile-icon"><Icon aria-hidden="true" /></span>
      <span><strong>{title}</strong><small>{text}</small></span>
      <ChevronRight className="saude-row-arrow" size={20} aria-hidden="true" />
    </>
  );
  return href
    ? <a className="saude-card saude-shortcut saude-shortcut-tertiary" href={href}>{content}</a>
    : <Link className="saude-card saude-shortcut" to={to}>{content}</Link>;
}

function recentReplies(items) {
  return items.flatMap((item) =>
    item.decisoes?.length
      ? item.decisoes.filter((decision) => decision.resposta).map((decision) => ({
        key: decision.id, item, date: decision.criadoEm, response: decision.resposta,
      }))
      : item.feedbackResposta ? [{
        key: "legado-" + item.id, item, date: item.atualizadoEm, response: item.feedbackResposta,
      }] : [],
  ).sort((a, b) => Date.parse(b.date) - Date.parse(a.date)).slice(0, 2);
}

export default function Servicos() {
  const { user } = useAuth();
  const { items, status, retry } = useSolicitacoes("/solicitacoes/minhas");
  const [selected, setSelected] = useState(null);
  const firstName = user?.nome?.trim().split(/\s+/)[0];
  const replies = recentReplies(items);
  const recent = [...items].sort((a, b) => Date.parse(b.criadoEm) - Date.parse(a.criadoEm)).slice(0, 3);

  return (
    <div className="saude-page saude-citizen">
      <div className="saude-page-title saude-citizen-greeting" data-enter>
        <h1>{firstName ? `Olá, ${firstName}` : "Olá"}</h1>
        <p>Acompanhe seus atendimentos e serviços de saúde.</p>
      </div>

      <nav className="saude-citizen-shortcuts" aria-label="Atalhos para serviços">
        {shortcuts.map((shortcut) => <Shortcut key={shortcut.title} {...shortcut} />)}
      </nav>

      <div className="saude-citizen-panels">
        <section className="saude-card saude-citizen-panel" aria-labelledby="saude-recentes">
          <div className="saude-panel-heading">
            <div><h2 id="saude-recentes">Minhas solicitações</h2><p>Acompanhe o andamento das suas solicitações.</p></div>
            <Link to="/solicitacoes" className="saude-underlined-link">Ver todas</Link>
          </div>
          {recent.length ? (
            <ul className="saude-request-list">
              {recent.map((item) => <li key={item.id}><LinhaSolicitacao item={item} abrir={setSelected} /></li>)}
            </ul>
          ) : <EstadoSolicitacoes status={status} retry={retry} empty="Você ainda não possui solicitações." />}
        </section>

        <section className="saude-card saude-citizen-panel" aria-labelledby="saude-respostas">
          <div className="saude-panel-heading">
            <div><h2 id="saude-respostas">Últimas respostas</h2><p>Retornos da equipe de saúde sobre suas solicitações.</p></div>
          </div>
          {replies.length ? (
            <ul className="saude-reply-list">
              {replies.map(({ key, item, date, response }) => (
                <li key={key}>
                  <button type="button" className="saude-reply" onClick={() => setSelected(item)}>
                    <MessageCircle size={29} aria-hidden="true" />
                    <span><strong>{nomeSolicitacao(item)}</strong><span>{response}</span><time dateTime={date}>{dataSolicitacao(date, true)}</time></span>
                    <ChevronRight size={18} aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          ) : <EstadoSolicitacoes status={status} retry={retry} empty="Você ainda não recebeu respostas." />}
        </section>
      </div>

      <div className="saude-citizen-panels saude-citizen-secondary">
        <section id="outros-servicos" className="saude-card saude-citizen-panel" aria-labelledby="saude-servicos-extras">
          <div className="saude-panel-heading"><div><h2 id="saude-servicos-extras">Outros serviços</h2></div></div>
          <ul className="saude-service-links">
            {otherServices.map(({ to, name, Icon }) => (
              <li key={to}><Link to={to}><Icon size={20} aria-hidden="true" /><span>{name}</span><ChevronRight size={17} aria-hidden="true" /></Link></li>
            ))}
          </ul>
        </section>
        <section className="saude-card saude-citizen-panel" aria-labelledby="saude-acessos">
          <div className="saude-panel-heading"><div><h2 id="saude-acessos">Acesse também</h2></div></div>
          <ul className="saude-service-links">
            <li><Link to="/historico"><ClipboardList size={20} aria-hidden="true" /><span>Histórico de solicitações</span><ChevronRight size={17} aria-hidden="true" /></Link></li>
            <li><Link to="/perfil"><UserRound size={20} aria-hidden="true" /><span>Meu perfil</span><ChevronRight size={17} aria-hidden="true" /></Link></li>
          </ul>
        </section>
      </div>
      {selected && <DetalheSolicitacao item={selected} fechar={() => setSelected(null)} />}
    </div>
  );
}
