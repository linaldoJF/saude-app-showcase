import { useEffect, useRef, useState } from 'react';
import api from '../lib/api.js';
import { dataSolicitacao, nomeSolicitacao } from '../utils/solicitacoes.js';
import { StatusSolicitacao } from './SolicitacaoVisual.jsx';

const caminho = '/solicitacoes/historico/assistente';
const falha = 'Assistente indisponível. Você pode consultar os cartões do Histórico.';

export default function AssistenteHistorico({ items }) {
  const [aberto, setAberto] = useState(false);
  const [config, setConfig] = useState(null);
  const [id, setId] = useState('');
  const [consulta, setConsulta] = useState('');
  const [transacional, setTransacional] = useState({ fase: 'inicial' });
  const [documental, setDocumental] = useState({ fase: 'inicial' });
  const ativo = useRef(null);

  useEffect(() => {
    if (!aberto) return;
    const controller = new AbortController();
    api.get(caminho, { signal: controller.signal }).then(({ data }) => { if (!controller.signal.aborted) setConfig(data); })
      .catch(() => { if (!controller.signal.aborted) setConfig({ modo: 'desativado', buscaLocal: false }); });
    return () => { controller.abort(); ativo.current?.abort(); };
  }, [aberto]);

  function alternar(event) {
    const open = event.currentTarget.open;
    if (!open) {
      ativo.current?.abort();
      ativo.current = null;
      setConfig(null);
      setTransacional({ fase: 'inicial' });
      setDocumental({ fase: 'inicial' });
    }
    setAberto(open);
  }

  async function consultar(event, canal, payload, setResultado) {
    event.preventDefault();
    if (ativo.current) return;
    const controller = new AbortController();
    ativo.current = controller;
    setResultado({ fase: 'carregando' });
    try {
      const { data } = await api.post(`${caminho}/${canal}`, payload, { signal: controller.signal });
      if (!controller.signal.aborted) setResultado({ fase: 'pronto', data });
    } catch (erro) {
      if (!controller.signal.aborted) setResultado({ fase: 'erro', mensagem: erro.response?.status === 404
        ? 'Solicitação indisponível. Atualize o Histórico e selecione outra solicitação.' : falha });
    } finally { if (ativo.current === controller) ativo.current = null; }
  }

  const ocupado = transacional.fase === 'carregando' || documental.fase === 'carregando';
  const resultado = transacional.data?.resultado;
  return (
    <details className="saude-card saude-history-card saude-history-assistant" onToggle={alternar}>
      <summary>Assistente do Histórico</summary>
      {aberto && (config === null ? <p role="status">Verificando disponibilidade…</p> : config.modo === 'desativado' && !config.buscaLocal ?
        <p role="status">{falha}</p> : (
          <>
            {config.modo === 'simulado' && <p className="saude-assistant-mode">Modo simulado · Propostas de ferramenta sem inferência remota.</p>}
            <div className="saude-assistant-grid">
              <section aria-labelledby="assistente-status">
                <h2 id="assistente-status">Consulta transacional</h2>
                {config.modo === 'desativado' ? <p>{falha}</p> : <>
                <form onSubmit={(event) => consultar(event, 'status', { id: Number(id) }, setTransacional)}>
                  <label htmlFor="assistente-id">Solicitação</label>
                  <select id="assistente-id" required value={id} disabled={ocupado || !items.length} onChange={(event) => {
                    setId(event.target.value); setTransacional({ fase: 'inicial' });
                  }}>
                    <option value="">{items.length ? 'Selecione uma solicitação' : 'Nenhuma solicitação disponível'}</option>
                    {items.map((item) => <option key={item.id} value={item.id}>Nº {item.id} · {nomeSolicitacao(item)}</option>)}
                  </select>
                  <button className="saude-button" disabled={!id || ocupado}>Consultar status</button>
                </form>
                <div role="status">
                  {transacional.fase === 'carregando' && <p>Consultando status…</p>}
                  {transacional.fase === 'erro' && <p>{transacional.mensagem}</p>}
                  {resultado && <div className="saude-assistant-protocolo">
                    <p>Solicitação nº {resultado.id} · {nomeSolicitacao(resultado)}</p>
                    <StatusSolicitacao status={resultado.status} />
                    <p>Atualização: <time dateTime={resultado.atualizadoEm}>{dataSolicitacao(resultado.atualizadoEm, true)}</time></p>
                  </div>}
                </div>
                </>}
              </section>
              <section aria-labelledby="assistente-documentos">
                <h2 id="assistente-documentos">Busca documental local</h2>
                {!config.buscaLocal ? <p>Busca local desativada.</p> : <>
                <form onSubmit={(event) => consultar(event, 'documentos', { consulta: consulta.trim() }, setDocumental)}>
                  <label htmlFor="assistente-consulta">Buscar no guia do Histórico</label>
                  <input id="assistente-consulta" type="search" maxLength={160} required value={consulta} disabled={ocupado}
                    onChange={(event) => { setConsulta(event.target.value); setDocumental({ fase: 'inicial' }); }} />
                  <button className="saude-button" disabled={!consulta.trim() || ocupado}>Buscar trechos</button>
                </form>
                <div role="status">
                  {documental.fase === 'carregando' && <p>Buscando trechos…</p>}
                  {documental.fase === 'erro' && <p>{documental.mensagem}</p>}
                  {documental.fase === 'pronto' && !documental.data.trechos.length && <p>Nenhum trecho encontrado.</p>}
                  {documental.data?.trechos.map((item) => <article className="saude-assistant-source" key={item.id}>
                    <h3>{item.titulo}</h3><blockquote>{item.trecho}</blockquote>
                    <p>{item.fonte} · v{item.versao}</p>
                    <details><summary>Proveniência</summary><p>{item.uri}</p><p>SHA-256: {item.sha256}</p></details>
                  </article>)}
                </div>
                </>}
              </section>
            </div>
          </>))}
    </details>
  );
}
