import { createHash } from 'node:crypto';
import { Agent, request } from 'node:http';
import { AssistenteIndisponivel } from './assistente-flash.service.js';

const modelo = 'bge-m3:567m';
const digest = '7907646426070047a77226ac3e684fbbe8410524f7b4a74d02837e43f2146bab';
const base = 'http://127.0.0.1:11435';
const agenteLocal = new Agent({ keepAlive: false });

// Um agente próprio mantém consultas no loopback mesmo com proxy global configurado.
function requisicaoLocal(url, { method, headers, body, signal }) {
  return new Promise((resolve, reject) => {
    const req = request(url, { agent: agenteLocal, method, headers, signal }, (res) => {
      const partes = [];
      let bytes = 0;
      res.on('data', (data) => {
        bytes += data.length;
        if (bytes > 256 * 1024) req.destroy(new AssistenteIndisponivel('resposta_invalida'));
        else partes.push(data);
      });
      res.on('error', reject);
      res.on('end', () => resolve({ ok: res.statusCode === 200, status: res.statusCode,
        json: () => JSON.parse(Buffer.concat(partes).toString('utf8')) }));
    });
    req.on('error', reject);
    req.end(body);
  });
}

// Corpus editorial da demonstração. Cada seção é um trecho literal, versionado.
export const trechosHistorico = [
  ['protocolo', 'Número da solicitação', 'No Histórico, o número da solicitação aparece no cabeçalho do cartão, junto da data de envio.'],
  ['status', 'Status atual', 'O status atual da solicitação aparece no cartão do Histórico. Use Consulta transacional para conferir o status de uma solicitação selecionada.'],
  ['decisoes', 'Decisões registradas', 'O cartão do Histórico mostra as decisões que foram registradas para a solicitação, quando disponíveis.'],
  ['unidade', 'Unidade do atendimento', 'A unidade registrada na solicitação aparece no campo Unidade do cartão do Histórico.'],
  ['assistente', 'Disponibilidade do assistente', 'Se o assistente estiver indisponível, os cartões do Histórico continuam disponíveis pelo fluxo convencional.'],
].map(([id, titulo, trecho]) => Object.freeze({ id, titulo, trecho, fonte: 'Guia do Histórico · Saúde App 3.0',
  uri: `saude-app:guia-historico#${id}`, versao: '1.0.0', sha256: createHash('sha256').update(trecho).digest('hex') }));

function normalizar(vetor) {
  if (!Array.isArray(vetor) || vetor.length !== 1024 || !vetor.every(Number.isFinite)) throw new AssistenteIndisponivel('resposta_invalida');
  const norma = Math.sqrt(vetor.reduce((total, x) => total + x * x, 0));
  if (!norma || !Number.isFinite(norma)) throw new AssistenteIndisponivel('resposta_invalida');
  return vetor.map((x) => x / norma);
}

export function criarBuscaDocumental(fetchImpl = requisicaoLocal) {
  let indice;
  async function requisitar(path, input) {
    const signal = AbortSignal.timeout(3_000);
    try {
      const resposta = await fetchImpl(base + path, { redirect: 'error', signal,
        ...(input ? { method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ model: modelo, input, truncate: false, options: { num_ctx: 2048, num_gpu: 0, num_thread: 8 } }) } : {}) });
      if (resposta.status === 429) throw new AssistenteIndisponivel('limite');
      if (!resposta.ok) throw new AssistenteIndisponivel('provedor');
      return await resposta.json();
    } catch (erro) {
      if (erro instanceof AssistenteIndisponivel) throw erro;
      throw new AssistenteIndisponivel(signal.aborted || erro.name === 'TimeoutError' ? 'timeout' : erro instanceof SyntaxError ? 'resposta_invalida' : 'provedor');
    }
  }
  async function embedding(input) {
    const dados = await requisitar('/api/embed', input);
    if (dados?.model !== modelo || !Array.isArray(dados.embeddings) || dados.embeddings.length !== input.length) {
      throw new AssistenteIndisponivel('resposta_invalida');
    }
    return dados.embeddings.map(normalizar);
  }
  async function indexar() {
    const dados = await requisitar('/api/tags');
    if (!Array.isArray(dados?.models) || !dados.models.some((m) => m?.name === modelo && m.digest === digest)) {
      throw new AssistenteIndisponivel('modelo_inesperado');
    }
    return embedding(trechosHistorico.map(({ titulo, trecho }) => `${titulo}\n${trecho}`));
  }
  return async function buscar(consulta) {
    if (!indice) indice = indexar().catch((erro) => { indice = undefined; throw erro; });
    const vetores = await indice;
    const [query] = await embedding([consulta]);
    return trechosHistorico.map((trecho, i) => ({ trecho, score: vetores[i].reduce((total, x, j) => total + x * query[j], 0) }))
      .sort((a, b) => b.score - a.score || a.trecho.id.localeCompare(b.trecho.id, 'en'))
      .slice(0, 3).map(({ trecho }) => trecho);
  };
}

export const buscarDocumentosHistorico = criarBuscaDocumental();
