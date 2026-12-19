import { CalendarPlus, CheckCircle2, ChevronRight, Clock3, Stethoscope, TestTube, X, XCircle } from "lucide-react";
import HistoricoDecisoes from "./HistoricoDecisoes.jsx";
import Dialogo from "./Dialogo.jsx";
import { dataSolicitacao, nomeSolicitacao, nomeUnidade } from "../utils/solicitacoes.js";

const estados = {
  PENDENTE: { label: "Pendente", Icon: Clock3 },
  APROVADA: { label: "Aprovada", Icon: CheckCircle2 },
  REJEITADA: { label: "Rejeitada", Icon: XCircle },
};

export function StatusSolicitacao({ status }) {
  const estado = estados[status];
  if (!estado) return null;
  const { label, Icon } = estado;
  return <span className={`saude-status saude-status-${status.toLowerCase()}`}><Icon size={15} aria-hidden="true" />{label}</span>;
}

export function IconeSolicitacao({ tipo }) {
  const Icon = tipo === "EXAME" ? TestTube : tipo === "SERVICO" ? CalendarPlus : Stethoscope;
  return <span className="saude-tile-icon"><Icon aria-hidden="true" /></span>;
}

export function LinhaSolicitacao({ item, abrir }) {
  return (
    <button type="button" className="saude-request-row" onClick={() => abrir(item)}>
      <IconeSolicitacao tipo={item.tipo} />
      <span className="saude-request-text">
        <strong>{nomeSolicitacao(item)}</strong>
        <span>Solicitação nº {item.id}</span>
        <time dateTime={item.criadoEm}>{dataSolicitacao(item.criadoEm)}</time>
      </span>
      <StatusSolicitacao status={item.status} />
      <ChevronRight className="saude-row-arrow" size={18} aria-hidden="true" />
    </button>
  );
}

export function DetalheSolicitacao({ item, fechar }) {
  return (
    <Dialogo fechar={fechar} tituloId="saude-detalhe-solicitacao" largura="max-w-lg">
      <div className="saude-menu-dialog saude-request-detail">
        <div className="saude-menu-heading">
          <div>
            <h2 id="saude-detalhe-solicitacao">Solicitação nº {item.id}</h2>
            <p>{nomeSolicitacao(item)}</p>
          </div>
          <button type="button" className="saude-icon-button" aria-label="Fechar detalhes" onClick={fechar}>
            <X size={23} aria-hidden="true" />
          </button>
        </div>
        <StatusSolicitacao status={item.status} />
        <dl className="saude-request-metadata">
          <div><dt>Solicitada em</dt><dd>{dataSolicitacao(item.criadoEm, true)}</dd></div>
          <div><dt>Unidade de saúde</dt><dd>{nomeUnidade(item.confirmUnidade)}</dd></div>
        </dl>
        {item.descricao && <p className="saude-detail-note">{item.descricao}</p>}
        {!item.decisoes?.length && item.feedbackResposta && (
          <div className="saude-detail-note"><strong>Resposta da unidade</strong><p>{item.feedbackResposta}</p></div>
        )}
        <HistoricoDecisoes decisoes={item.decisoes} />
      </div>
    </Dialogo>
  );
}

export function EstadoSolicitacoes({ status, retry, empty }) {
  if (status === "loading") return <p role="status" className="saude-empty">Carregando solicitações…</p>;
  if (status === "error") {
    return (
      <div className="saude-empty">
        <p role="alert">Não foi possível carregar as solicitações.</p>
        <button type="button" className="saude-button" onClick={retry}>Tentar novamente</button>
      </div>
    );
  }
  return <p className="saude-empty">{empty}</p>;
}
