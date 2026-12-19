import HistoricoDecisoes from "../components/HistoricoDecisoes.jsx";
import AssistenteHistorico from "../components/AssistenteHistorico.jsx";
import { EstadoSolicitacoes, IconeSolicitacao, StatusSolicitacao } from "../components/SolicitacaoVisual.jsx";
import useSolicitacoes from "../stores/useSolicitacoes.jsx";
import { dataSolicitacao, nomeSolicitacao, nomeUnidade } from "../utils/solicitacoes.js";

export default function Historico() {
  const { items, status, retry } = useSolicitacoes("/solicitacoes/historico");

  return (
    <section className="saude-page">
      <div className="saude-page-title">
        <h1>Histórico de solicitações</h1>
        <p>Consulte as respostas e decisões registradas.</p>
      </div>
      {import.meta.env.VITE_HISTORICO_IA === '1' && <AssistenteHistorico items={items} />}
      {items.length ? (
        <div className="saude-history-list">
          {items.map((item) => (
            <article key={item.id} className="saude-card saude-history-card" aria-labelledby={`solicitacao-${item.id}`}>
              <div className="saude-history-heading">
                <IconeSolicitacao tipo={item.tipo} />
                <div>
                  <h2 id={`solicitacao-${item.id}`}>{nomeSolicitacao(item)}</h2>
                  <p>Solicitação nº {item.id} · <time dateTime={item.criadoEm}>{dataSolicitacao(item.criadoEm, true)}</time></p>
                </div>
                <StatusSolicitacao status={item.status} />
              </div>
              <dl className="saude-request-metadata"><div><dt>Unidade</dt><dd>{nomeUnidade(item.confirmUnidade)}</dd></div></dl>
              {item.descricao && <p className="saude-detail-note">{item.descricao}</p>}
              {!item.decisoes?.length && item.feedbackResposta && (
                <div className="saude-detail-note"><strong>Resposta da unidade</strong><p>{item.feedbackResposta}</p></div>
              )}
              <HistoricoDecisoes decisoes={item.decisoes} />
            </article>
          ))}
        </div>
      ) : <div className="saude-card"><EstadoSolicitacoes status={status} retry={retry} empty="Nenhuma solicitação encontrada." /></div>}
    </section>
  );
}
