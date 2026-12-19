import assert from 'node:assert/strict';
import test from 'node:test';
import { EventEmitter } from 'node:events';
import { criarReadiness } from '../src/controllers/health.controller.js';
import { medirEtapa, obterMetricas, observabilidadeHttp, registrarFallback } from '../src/middlewares/observabilidade.middleware.js';
import { criarProponente } from '../src/services/assistente-flash.service.js';

const resposta = () => Object.assign(new EventEmitter(), {
  headers: {}, statusCode: 200,
  set(key, value) { this.headers[key] = value; return this; },
  status(code) { this.statusCode = code; return this; },
  json(body) { this.body = structuredClone(body); return this; },
});

test('ID gerado no servidor, tempos e contadores excluem corpo, query, headers e mensagens de erro', async (t) => {
  const logs = [];
  for (const level of ['info', 'warn']) t.mock.method(console, level, (linha) => logs.push(JSON.parse(linha)));
  const req = { route: { path: '/historico/assistente/documentos' }, url: '/segredo-m07?cpf=teste',
    headers: { 'x-correlation-id': 'segredo-m07', cookie: 'segredo-m07' }, body: { consulta: 'segredo-m07' } };
  const res = resposta();
  observabilidadeHttp(req, res, () => {});
  assert.match(res.headers['X-Correlation-ID'], /^[a-f0-9-]{36}$/);
  assert.notEqual(req.correlationId, req.headers['x-correlation-id']);
  const falha = Object.assign(new Error('segredo-m07'), { codigo: 'timeout' });
  await assert.rejects(medirEtapa(req, 'documental', () => { throw falha; }), { codigo: 'timeout' });
  registrarFallback(req, 'documental', falha);
  res.status(503).emit('finish');
  const metricas = resposta();
  obterMetricas(req, metricas);
  assert.deepEqual(logs.map(({ correlationId }) => correlationId), Array(3).fill(req.correlationId));
  assert.ok(logs.filter((log) => log.duracaoMs !== undefined).every((log) => log.duracaoMs >= 0));
  assert.ok(!JSON.stringify(logs).includes('segredo-m07'));
  assert.equal(metricas.body.contadores.documental.timeouts, 1);
  assert.equal(metricas.body.contadores.api.erros, 1);
  assert.equal(metricas.body.fallback.documental.porCodigo.timeout, 1);
});

test('readiness evita consultas concorrentes sob timeout e volta a responder após recuperação', async (t) => {
  t.mock.method(console, 'info', () => {});
  let n = 0;
  let liberar;
  const ready = criarReadiness(() => ++n === 1 ? new Promise((resolve) => { liberar = resolve; }) : 1, 10);
  const req = { correlationId: 'teste' };
  const a = resposta(), b = resposta();
  await Promise.all([ready(req, a), ready(req, b)]);
  assert.deepEqual([a.statusCode, b.statusCode, n], [503, 503, 1]);
  assert.deepEqual(a.body, { status: 'indisponivel' });
  liberar(1);
  await new Promise((resolve) => setImmediate(resolve));
  const recuperada = resposta();
  await ready(req, recuperada);
  assert.deepEqual(recuperada.body, { status: 'pronto' });
  assert.equal(n, 2);
});

test('inferência correlaciona status remoto e rejeição sem registrar conteúdo do provedor', async (t) => {
  const logs = [];
  t.mock.method(console, 'info', (linha) => logs.push(JSON.parse(linha)));
  const req = { correlationId: 'teste-inferencia' };
  const respostaNativa = (name, protocolo) => Response.json({
    candidates: [{ finishReason: 'STOP', content: { parts: [
      { text: '' }, { functionCall: { name, id: 'id-sigiloso', args: { protocolo } },
        partMetadata: { origem: 'metadado-sigiloso' } },
    ] } }],
  });
  const cenarios = [
    [new Response('corpo-sigiloso'), 200, 'resposta_invalida', 'json_invalido'],
    [Response.json({ segredo: 'corpo-sigiloso' }), 200, 'resposta_invalida', 'estrutura_invalida'],
    [Response.json({ candidates: [{ finishReason: 'MALFORMED_FUNCTION_CALL', finishMessage: 'erro-sigiloso' }] }),
      200, 'resposta_invalida', 'chamada_malformada_pelo_provedor'],
    [respostaNativa('nome-sigiloso', 73107), 200, 'resposta_invalida', 'ferramenta_nao_permitida'],
    [respostaNativa('consultar_status', 'argumento-sigiloso'), 200, 'resposta_invalida', 'argumentos_invalidos'],
    [new Response('corpo-sigiloso', { status: 403 }), 403, 'provedor', null],
    [new Response('corpo-sigiloso', { status: 429 }), 429, 'limite', null],
    [new DOMException('erro-sigiloso', 'TimeoutError'), null, 'timeout', null],
    [respostaNativa('consultar_status', 73107), 200, null, null],
  ];
  for (const [upstream, statusRemoto, codigo, rejeicao] of cenarios) {
    const propor = criarProponente({ fetchImpl: async () => {
      if (upstream instanceof Error) throw upstream;
      return upstream;
    } });
    const etapa = medirEtapa(req, 'inferencia', () => propor('gemini', 'chave-sigilosa', 1));
    if (codigo) await assert.rejects(etapa, { codigo });
    else assert.deepEqual(await etapa, { statusRemoto });
    assert.deepEqual(logs.at(-1), {
      evento: 'api_etapa', correlationId: req.correlationId, canal: 'inferencia', codigo,
      duracaoMs: logs.at(-1).duracaoMs, statusRemoto, rejeicao,
    });
  }
  await assert.rejects(medirEtapa(req, 'inferencia', () => {
    throw Object.assign(new Error('erro-sigiloso'), {
      statusRemoto: 'status-sigiloso', codigo: 'codigo-sigiloso', rejeicao: 'rejeicao-sigilosa',
    });
  }));
  assert.equal(logs.at(-1).statusRemoto, null);
  assert.equal(logs.at(-1).rejeicao, null);
  assert.doesNotMatch(JSON.stringify(logs), /sigilos|73107|consultar_status/);
});
