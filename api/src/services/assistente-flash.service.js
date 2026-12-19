const endpoint = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent';
const proposta = Object.freeze({ name: 'consultar_status', args: Object.freeze({ protocolo: 73107 }) });
const corpo = JSON.stringify({
  systemInstruction: { parts: [{ text: 'Classifique o pedido administrativo sintético em português. Use exatamente uma chamada de leitura, sem texto.' }] },
  contents: [{ role: 'user', parts: [{ text: 'Quero acompanhar o estado do protocolo 73107.' }] }],
  tools: [{ functionDeclarations: [{ name: proposta.name, description: 'Propõe leitura do estado de um único protocolo explicitamente pedido.',
    parametersJsonSchema: { type: 'object', properties: { protocolo: { type: 'integer', minimum: 1, maximum: 2147483647 } },
      required: ['protocolo'], additionalProperties: false } }] }],
  toolConfig: { functionCallingConfig: { mode: 'AUTO' } },
  generationConfig: { candidateCount: 1, maxOutputTokens: 1024, thinkingConfig: { thinkingLevel: 'low' } },
});

export class AssistenteIndisponivel extends Error {
  constructor(codigo, { statusRemoto = null, rejeicao = null } = {}) {
    super(codigo);
    this.codigo = codigo;
    this.statusRemoto = statusRemoto;
    this.rejeicao = rejeicao;
  }
}

const objeto = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

function camposExatos(value, fields) {
  return objeto(value) &&
    Object.keys(value).length === fields.length && fields.every((key) => Object.hasOwn(value, key));
}

export function rejeicaoProposta(resposta) {
  const candidatos = resposta?.candidates;
  if (!Array.isArray(candidatos) || candidatos.length !== 1 || !objeto(candidatos[0])) return 'estrutura_invalida';
  const { finishReason, content } = candidatos[0];
  if (typeof finishReason !== 'string') return 'estrutura_invalida';
  if (finishReason === 'MALFORMED_FUNCTION_CALL') return 'chamada_malformada_pelo_provedor';
  if (finishReason !== 'STOP') return 'resposta_incompleta';
  const parts = content?.parts;
  if (!Array.isArray(parts)) return 'estrutura_invalida';

  const chamadas = [];
  let textoPublico = false;
  for (const part of parts) {
    if (!objeto(part)) return 'estrutura_invalida';
    const { functionCall, text, thought, thoughtSignature, partMetadata, ...outrosCampos } = part;
    const temChamada = Object.hasOwn(part, 'functionCall');
    if (thought === true && !temChamada) continue;
    if ((thought !== undefined && thought !== false) || Object.keys(outrosCampos).length ||
      (thoughtSignature !== undefined && typeof thoughtSignature !== 'string') ||
      (partMetadata !== undefined && !objeto(partMetadata))) return 'estrutura_invalida';
    if (temChamada) {
      if (Object.hasOwn(part, 'text') || !objeto(functionCall)) return 'estrutura_invalida';
      chamadas.push(functionCall);
    } else {
      if (typeof text !== 'string') return 'estrutura_invalida';
      if (text.trim()) textoPublico = true;
    }
  }
  if (!chamadas.length) return 'ferramenta_ausente';
  if (chamadas.length > 1) return 'ferramentas_multiplas';
  if (textoPublico) return 'texto_inesperado';

  const { name, args, id, ...outrosCampos } = chamadas[0];
  if (typeof name !== 'string' || Object.keys(outrosCampos).length ||
    (id !== undefined && typeof id !== 'string')) return 'estrutura_invalida';
  if (name !== proposta.name) return 'ferramenta_nao_permitida';
  if (!camposExatos(args, ['protocolo']) || !Number.isInteger(args.protocolo)) return 'argumentos_invalidos';
  if (args.protocolo !== proposta.args.protocolo) return 'argumento_incompativel';
  return null;
}

export function modoAssistente(env = process.env) {
  if (env.HISTORICO_IA_MODO === 'simulado') return 'simulado';
  if (env.HISTORICO_IA_MODO === 'gemini' && env.HISTORICO_IA_REMOTO_AUTORIZADO === '1' && env.GEMINI_API_KEY?.trim() &&
    /^[1-5]$/.test(env.HISTORICO_IA_MAX_CHAMADAS ?? '')) return 'gemini';
  return 'desativado';
}

export function criarProponente({ fetchImpl = fetch, agora = Date.now } = {}) {
  let ocupado = false;
  let proximo = 0;
  let tentativas = 0;
  return async function propor(modo, chave, teto) {
    if (modo === 'simulado') {
      if (rejeicaoProposta({ candidates: [{ finishReason: 'STOP', content: { parts: [{ functionCall: proposta }] } }] })) {
        throw new AssistenteIndisponivel('resposta_invalida');
      }
      return;
    }
    if (modo !== 'gemini' || !chave || !Number.isInteger(teto) || teto < 1 || teto > 5) throw new AssistenteIndisponivel('desativado');
    if (ocupado || agora() < proximo || tentativas >= teto) throw new AssistenteIndisponivel('limite');
    ocupado = true;
    tentativas++;
    proximo = agora() + 12_100;
    const signal = AbortSignal.timeout(8_000);
    let statusRemoto = null;
    try {
      const resposta = await fetchImpl(endpoint, { method: 'POST', redirect: 'error', signal,
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': chave }, body: corpo });
      statusRemoto = resposta.status;
      if (statusRemoto === 429) {
        const retry = resposta.headers.get('Retry-After');
        const delta = /^\d+$/.test(retry ?? '') ? Number(retry) * 1000 : Date.parse(retry ?? '') - agora();
        proximo = Math.max(proximo, agora() + (Number.isFinite(delta) ? Math.max(0, delta) : 60_100));
        throw new AssistenteIndisponivel('limite', { statusRemoto });
      }
      if (!resposta.ok) throw new AssistenteIndisponivel('provedor', { statusRemoto });
      let dados;
      try {
        dados = await resposta.json();
      } catch (erro) {
        if (erro instanceof SyntaxError) {
          throw new AssistenteIndisponivel('resposta_invalida', { statusRemoto, rejeicao: 'json_invalido' });
        }
        throw erro;
      }
      const rejeicao = rejeicaoProposta(dados);
      if (rejeicao) throw new AssistenteIndisponivel('resposta_invalida', { statusRemoto, rejeicao });
      return { statusRemoto };
    } catch (erro) {
      if (erro instanceof AssistenteIndisponivel) throw erro;
      const timeout = erro?.name === 'TimeoutError' || signal.aborted;
      throw new AssistenteIndisponivel(timeout ? 'timeout' : 'provedor', { statusRemoto });
    } finally { ocupado = false; }
  };
}

export const proporConsultaHistorico = criarProponente();
