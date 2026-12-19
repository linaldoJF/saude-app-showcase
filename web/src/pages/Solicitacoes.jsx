import { useState } from "react";
import { Link } from "react-router-dom";
import useSolicitacoes from "../stores/useSolicitacoes.jsx";
import { DetalheSolicitacao, EstadoSolicitacoes, LinhaSolicitacao } from "../components/SolicitacaoVisual.jsx";

export default function Solicitacoes() {
  const { items, status, retry } = useSolicitacoes("/solicitacoes/minhas");
  const [selected, setSelected] = useState(null);

  return (
    <section className="saude-page">
      <div className="saude-page-title">
        <h1>Minhas solicitações</h1>
        <p>Acompanhe seus pedidos e as respostas da unidade.</p>
      </div>
      <section className="saude-card saude-citizen-panel" aria-labelledby="saude-lista-solicitacoes">
        <div className="saude-panel-heading">
          <h2 id="saude-lista-solicitacoes">Solicitações</h2>
          <Link className="saude-underlined-link" to="/historico">Ver histórico</Link>
        </div>
        {items.length ? (
          <ul className="saude-request-list">
            {items.map((item) => <li key={item.id}><LinhaSolicitacao item={item} abrir={setSelected} /></li>)}
          </ul>
        ) : <EstadoSolicitacoes status={status} retry={retry} empty="Você ainda não possui solicitações." />}
      </section>
      {selected && <DetalheSolicitacao item={selected} fechar={() => setSelected(null)} />}
    </section>
  );
}
