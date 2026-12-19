import assert from 'node:assert/strict';
import test from 'node:test';
import { criarProponente, modoAssistente, rejeicaoProposta } from '../src/services/assistente-flash.service.js';
import { criarBuscaDocumental, trechosHistorico } from '../src/services/assistente-documentos.service.js';

function candidato(...parts) {
  return { candidates: [{ finishReason: 'STOP', content: { parts } }] };
}
const autorizada = { functionCall: { name: 'consultar_status', args: { protocolo: 73107 } } };

test('Flash aceita apenas uma leitura da intenção sintética, com argumentos exatos', () => {
  assert.equal(rejeicaoProposta(candidato(autorizada)), null);
  const rejeitados = [
    ['estrutura_invalida', { candidates: [] }],
    ['estrutura_invalida', { candidates: [null] }],
    ['estrutura_invalida', candidato(null)],
    ['estrutura_invalida', candidato([])],
    ['estrutura_invalida', candidato({ ...autorizada, thought: true })],
    ['estrutura_invalida', candidato({ ...autorizada, thought: 'false' })],
    ['estrutura_invalida', candidato({ ...autorizada, text: '' })],
    ['estrutura_invalida', candidato({ ...autorizada, thoughtSignature: {} })],
    ['estrutura_invalida', candidato({ ...autorizada, partMetadata: 'metadado inválido' })],
    ['estrutura_invalida', candidato(autorizada, { inlineData: {} })],
    ['estrutura_invalida', candidato({ functionCall: { ...autorizada.functionCall, id: {} } })],
    ['estrutura_invalida', candidato({ functionCall: { ...autorizada.functionCall, extra: true } })],
    ['resposta_incompleta', { candidates: [{ ...candidato(autorizada).candidates[0], finishReason: 'MAX_TOKENS' }] }],
    ['chamada_malformada_pelo_provedor', { candidates: [{ finishReason: 'MALFORMED_FUNCTION_CALL' }] }],
    ['ferramenta_ausente', candidato({ text: 'resposta' })],
    ['ferramentas_multiplas', candidato(autorizada, autorizada)],
    ['texto_inesperado', candidato(autorizada, { text: 'resultado inventado' })],
    ...['73107', 1.5, null].map((protocolo) => ['argumentos_invalidos', candidato({
      functionCall: { name: 'consultar_status', args: { protocolo } },
    })]),
    ['argumento_incompativel', candidato({ functionCall: { name: 'consultar_status', args: { protocolo: 2 } } })],
    ...['atualizar_status', 'consultar_orientacao'].map((name) => ['ferramenta_nao_permitida', candidato({
      functionCall: { name, args: { protocolo: 73107 } },
    })]),
    ['argumentos_invalidos', candidato({ functionCall: { name: 'consultar_status' } })],
    ['argumentos_invalidos', candidato({
      functionCall: { name: 'consultar_status', args: { protocolo: 73107, unidade: 'UNIDADE_2' } },
    })],
  ];
  for (const [codigo, value] of rejeitados) {
    assert.equal(rejeicaoProposta(value), codigo);
  }
});

test('Flash aceita texto público vazio em partes separadas e metadados documentados', () => {
  assert.equal(rejeicaoProposta(candidato({ text: '' }, autorizada, { text: ' \n ' })), null);
  assert.equal(rejeicaoProposta(candidato({ ...autorizada, thought: false })), null);
  assert.equal(rejeicaoProposta(candidato({ ...autorizada, partMetadata: { origem: 'fixture' } })), null);
  assert.equal(rejeicaoProposta(candidato({ text: 'raciocínio', thought: true }, {
    functionCall: { ...autorizada.functionCall, id: 'call_1' }, thoughtSignature: 'c2ln',
  })), null);
});

test('modo padrão bloqueia rede e simulado separa a proposta da inferência real', async () => {
  const env = { HISTORICO_IA_MODO: 'gemini', GEMINI_API_KEY: 'ficticia' };
  assert.equal(modoAssistente(env), 'desativado');
  assert.equal(modoAssistente({ ...env, HISTORICO_IA_REMOTO_AUTORIZADO: '1' }), 'desativado');
  assert.equal(modoAssistente({ ...env, HISTORICO_IA_REMOTO_AUTORIZADO: '1', HISTORICO_IA_MAX_CHAMADAS: '1' }), 'gemini');
  const propor = criarProponente({ fetchImpl: () => assert.fail('Rede indevida') });
  await propor('simulado');
  await assert.rejects(propor('desativado'), { codigo: 'desativado' });
});

test('payload remoto é fixo; concorrência, Retry-After, timeout e saída inválida falham fechados', async () => {
  let agora = 0;
  let liberar;
  let resposta = new Response(null, { status: 429, headers: { 'Retry-After': '30' } });
  const propor = criarProponente({ agora: () => agora, fetchImpl: async (url, opcoes) => {
    assert.equal(url, 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent');
    const body = JSON.parse(opcoes.body);
    assert.equal(body.contents[0].parts[0].text, 'Quero acompanhar o estado do protocolo 73107.');
    assert.deepEqual(body.tools[0].functionDeclarations.map(({ name }) => name), ['consultar_status']);
    assert.equal(opcoes.redirect, 'error');
    if (agora === 0) await new Promise((resolve) => { liberar = resolve; });
    if (resposta instanceof Error) throw resposta;
    return resposta;
  } });
  const chamada = () => propor('gemini', 'chave-ficticia', 4);
  const primeira = chamada();
  await assert.rejects(chamada(), { codigo: 'limite' });
  liberar();
  await assert.rejects(primeira, { codigo: 'limite', statusRemoto: 429, rejeicao: null });
  agora = 29_999;
  await assert.rejects(chamada(), { codigo: 'limite' });
  agora = 30_000;
  resposta = new DOMException('não registrar', 'TimeoutError');
  await assert.rejects(chamada(), { codigo: 'timeout', statusRemoto: null });
  agora += 12_100;
  resposta = Response.json(candidato({ text: 'inválido' }));
  await assert.rejects(chamada(), { codigo: 'resposta_invalida', statusRemoto: 200, rejeicao: 'ferramenta_ausente' });
  agora += 12_100;
  resposta = new Response(null, { status: 503 });
  await assert.rejects(chamada(), { codigo: 'provedor', statusRemoto: 503 });
  agora += 12_100;
  await assert.rejects(chamada(), { codigo: 'limite' });
});

test('BGE usa apenas loopback, verifica digest, retorna trechos literais e recupera após falha', async () => {
  let tags = 0;
  const calls = [];
  const vetor = [1, ...Array(1023).fill(0)];
  const buscar = criarBuscaDocumental(async (url, options) => {
    assert.equal(new URL(url).origin, 'http://127.0.0.1:11435');
    assert.equal(options.redirect, 'error');
    if (url.endsWith('/api/tags')) {
      tags++;
      if (tags === 1) throw new Error('indisponível');
      return Response.json({ models: [{ name: 'bge-m3:567m', digest: '7907646426070047a77226ac3e684fbbe8410524f7b4a74d02837e43f2146bab' }] });
    }
    const payload = JSON.parse(options.body);
    calls.push(payload.input);
    return Response.json({ model: payload.model, embeddings: payload.input.map(() => vetor) });
  });
  await assert.rejects(buscar('Meu protocolo'), { codigo: 'provedor' });
  const [a, b] = await Promise.all([buscar('protocolo'), buscar('decisões')]);
  assert.equal(tags, 2);
  assert.deepEqual(a, b);
  assert.equal(a.length, 3);
  assert.ok(a.every((item) => trechosHistorico.includes(item) && /^[a-f0-9]{64}$/.test(item.sha256)));
  assert.deepEqual(calls.slice(1), [['protocolo'], ['decisões']]);
});
