import { consultarStatusHistorico } from '../services/historico-status.service.js';
import { AssistenteIndisponivel, modoAssistente, proporConsultaHistorico } from '../services/assistente-flash.service.js';
import { buscarDocumentosHistorico } from '../services/assistente-documentos.service.js';
import { medirEtapa, registrarFallback } from '../middlewares/observabilidade.middleware.js';

function unico(body, campo) {
  return body && typeof body === 'object' && !Array.isArray(body) && Object.keys(body).length === 1 && Object.hasOwn(body, campo);
}

function indisponivel(req, res, canal, erro) {
  const codigo = registrarFallback(req, canal, erro);
  return res.status(503).json({ codigo, message: 'Assistente indisponível. Consulte os cartões do Histórico.' });
}

export function configurarAssistenteHistorico(req, res) {
  return res.json({ modo: modoAssistente(), buscaLocal: process.env.HISTORICO_IA_BGE === '1' });
}

export async function consultarAssistenteHistorico(req, res) {
  const { id } = req.body ?? {};
  if (!req.is('application/json') || !unico(req.body, 'id') || !Number.isInteger(id) || id < 1 || id > 2147483647) {
    return res.status(400).json({ message: 'Selecione uma solicitação válida.' });
  }
  const modo = modoAssistente();
  try {
    if (modo === 'desativado') throw new AssistenteIndisponivel('desativado');
    const resultado = await consultarStatusHistorico(req.user, id);
    if (!resultado) return res.status(404).json({ message: 'Solicitação indisponível.' });
    // O protocolo sintético valida apenas a intenção. A consulta acima usou o ID selecionado e a sessão.
    await medirEtapa(req, modo === 'gemini' ? 'inferencia' : 'simulacao', () =>
      proporConsultaHistorico(modo, process.env.GEMINI_API_KEY, Number(process.env.HISTORICO_IA_MAX_CHAMADAS)));
    return res.json({ modo, resultado });
  } catch (erro) { return indisponivel(req, res, 'transacional', erro); }
}

export async function buscarAssistenteHistorico(req, res) {
  const consulta = typeof req.body?.consulta === 'string' ? req.body.consulta.trim() : '';
  if (!req.is('application/json') || !unico(req.body, 'consulta') || !consulta || consulta.length > 160) {
    return res.status(400).json({ message: 'Informe uma consulta de até 160 caracteres.' });
  }
  try {
    if (process.env.HISTORICO_IA_BGE !== '1') throw new AssistenteIndisponivel('desativado');
    const trechos = await medirEtapa(req, 'documental', () => buscarDocumentosHistorico(consulta));
    return res.json({ modo: 'busca_local', trechos });
  } catch (erro) { return indisponivel(req, res, 'documental', erro); }
}
