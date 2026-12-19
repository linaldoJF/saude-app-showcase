import { randomUUID } from 'node:crypto';

const limitesMs = [5, 10, 25, 50, 100, 250, 500, 1000, 3000, 8000];
const canais = ['api', 'documental', 'inferencia', 'simulacao', 'postgres'];
const motivos = new Set(['desativado', 'limite', 'provedor', 'resposta_invalida', 'timeout', 'modelo_inesperado']);
const rejeicoesInferencia = new Set(['json_invalido', 'estrutura_invalida', 'resposta_incompleta', 'ferramenta_ausente',
  'ferramentas_multiplas', 'texto_inesperado', 'ferramenta_nao_permitida', 'argumentos_invalidos', 'argumento_incompativel',
  'chamada_malformada_pelo_provedor']);
const contadores = Object.fromEntries(canais.map((canal) => [canal,
  { total: 0, erros: 0, timeouts: 0, somaMs: 0, maxMs: 0, faixas: Array(limitesMs.length + 1).fill(0) }]));
const fallback = { transacional: { total: 0, porCodigo: {} }, documental: { total: 0, porCodigo: {} } };

const codigoSeguro = (codigo) => motivos.has(codigo) ? codigo : 'interno';
const ms = (inicio) => Math.round((performance.now() - inicio) * 1000) / 1000;
function registrar(canal, duracaoMs, erro, timeout = false) {
  const item = contadores[canal];
  const faixa = limitesMs.findIndex((limite) => duracaoMs <= limite);
  item.total++;
  item.erros += Number(erro);
  item.timeouts += Number(timeout);
  item.somaMs += duracaoMs;
  item.maxMs = Math.max(item.maxMs, duracaoMs);
  item.faixas[faixa < 0 ? limitesMs.length : faixa]++;
}

export function observabilidadeHttp(req, res, next) {
  const correlationId = randomUUID();
  const inicio = performance.now();
  req.correlationId = correlationId;
  res.set('X-Correlation-ID', correlationId);
  res.once('finish', () => {
    const duracaoMs = ms(inicio);
    const status = res.statusCode;
    registrar('api', duracaoMs, status >= 400);
    // Evita I/O a cada leitura convencional. A duração de todas as respostas entra no histograma.
    if (status >= 400 || process.env.OBS_HTTP_LOGS === '1') {
      const rota = typeof req.route?.path === 'string' ? req.route.path : null;
      console.info(JSON.stringify({ evento: 'api_resposta', correlationId, rota, status, duracaoMs }));
    }
  });
  next();
}

export async function medirEtapa(req, canal, executar) {
  const inicio = performance.now();
  let codigo = null;
  let diagnostico;
  try {
    diagnostico = await executar();
    return diagnostico;
  } catch (erro) {
    codigo = codigoSeguro(erro?.codigo);
    diagnostico = erro;
    throw erro;
  }
  finally {
    const duracaoMs = ms(inicio);
    registrar(canal, duracaoMs, codigo !== null, codigo === 'timeout');
    const log = { evento: 'api_etapa', correlationId: req.correlationId, canal, codigo, duracaoMs };
    if (canal === 'inferencia') {
      const { statusRemoto, rejeicao } = diagnostico ?? {};
      log.statusRemoto = Number.isInteger(statusRemoto) && statusRemoto >= 100 && statusRemoto <= 599 ? statusRemoto : null;
      log.rejeicao = rejeicoesInferencia.has(rejeicao) ? rejeicao : null;
    }
    console.info(JSON.stringify(log));
  }
}

export function registrarFallback(req, canal, erro) {
  const codigo = codigoSeguro(erro?.codigo);
  const item = fallback[canal];
  item.total++;
  item.porCodigo[codigo] = (item.porCodigo[codigo] ?? 0) + 1;
  console.warn(JSON.stringify({ evento: 'historico_assistente_indisponivel', correlationId: req.correlationId, canal, codigo }));
  return codigo;
}

export function obterMetricas(_req, res) {
  res.json({ limitesMs, contadores, fallback });
}
