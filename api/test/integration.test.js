import assert from 'node:assert/strict';
import { once } from 'node:events';
import { randomBytes } from 'node:crypto';
import { after, before, test } from 'node:test';
import bcrypt from 'bcryptjs';

const origin = 'http://127.0.0.1:5175';
const databaseUrl = new URL(process.env.TEST_DATABASE_URL || 'postgresql://invalid/invalid');
assert.ok(['localhost', '127.0.0.1', '[::1]'].includes(databaseUrl.hostname)
  && /^\/saude_[a-z0-9_]*test$/.test(databaseUrl.pathname),
'TEST_DATABASE_URL deve apontar para um banco de teste local saude_*test');
process.env.DATABASE_URL = databaseUrl.toString();
process.env.WEB_ORIGINS = origin;
process.env.NODE_ENV = 'test';
process.env.HISTORICO_IA_MODO = 'simulado';
delete process.env.HISTORICO_IA_REMOTO_AUTORIZADO;
process.env.DOTENV_CONFIG_PATH = new URL('./disabled.env', import.meta.url).pathname;
for (const key of Object.keys(process.env)) {
  if (/^(SENDGRID_|WHATSAPP_|TWILIO_)/.test(key)) delete process.env[key];
}

const fixture = randomBytes(8).toString('hex');
const password = 'Saude!42' + randomBytes(24).toString('base64url');
let prisma;
let server;
let api;
const users = {};

before(async () => {
  const { default: app } = await import('../src/app.js');
  ({ default: prisma } = await import('../src/prisma/client.js'));
  const senhaHash = await bcrypt.hash(password, 4);
  for (const [name, tipo, unidadeSaude] of [
    ['cidadao', 'SECUNDARIO', 'UNIDADE_1'],
    ['outro', 'SECUNDARIO', 'UNIDADE_2'],
    ['profissional', 'PRIMARIO', 'UNIDADE_1'],
    ['profissional-outra-unidade', 'PRIMARIO', 'UNIDADE_2'],
    ['especialista', 'FISIOTERAPIA', 'UNIDADE_1'],
    ['seguranca', 'SECUNDARIO', 'UNIDADE_1'],
    ['administrador', 'ADMIN', 'UNIDADE_1'],
    ['edicao', 'SECUNDARIO', 'UNIDADE_1'],
    ['privacidade', 'SECUNDARIO', 'UNIDADE_1'],
  ]) {
    users[name] = await prisma.usuario.create({
      data: {
        nome: name, tipo, unidadeSaude, senhaHash,
        email: `${name}-${fixture}@example.test`,
        notificacoesSMS: false, notificacoesWhatsApp: false, notificacoesEmail: false,
      },
    });
  }
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  api = 'http://127.0.0.1:' + server.address().port;
});

after(async () => {
  if (server) await new Promise((resolve) => server.close(resolve));
  await prisma?.$disconnect();
});

function client() {
  const cookies = new Map();
  let csrf;
  return {
    async request(path, { method = 'GET', data, status = 200, sendCsrf = true, requestOrigin = origin } = {}) {
      const headers = { Origin: requestOrigin, 'Content-Type': 'application/json' };
      if (cookies.size) headers.Cookie = Array.from(cookies, ([key, value]) => `${key}=${value}`).join('; ');
      if (csrf && sendCsrf) headers['X-CSRF-Token'] = csrf;
      const response = await fetch(api + path, { method, headers, body: data === undefined ? undefined : JSON.stringify(data) });
      const setCookies = response.headers.getSetCookie();
      for (const value of setCookies) {
        const [pair] = value.split(';');
        const index = pair.indexOf('=');
        if (pair.slice(index + 1)) cookies.set(pair.slice(0, index), pair.slice(index + 1));
        else cookies.delete(pair.slice(0, index));
      }
      const body = await response.json();
      if (body.csrfToken) csrf = body.csrfToken;
      const observed = Array.isArray(status) ? status.includes(response.status) : status === response.status;
      assert.ok(observed, `${method} ${path}: esperado ${status}, obtido ${response.status}`);
      return { body, status: response.status, setCookies, headers: response.headers };
    },
    copy() {
      const result = client();
      result.setCookies(cookies, csrf);
      return result;
    },
    setCookies(values, token) {
      for (const [key, value] of values) cookies.set(key, value);
      csrf = token;
    },
  };
}

test('saúde e readiness, correlation ID e métricas restritas ao administrador', async () => {
  const health = await client().request('/health');
  const ready = await client().request('/ready');
  assert.deepEqual(health.body, { status: 'ok' });
  assert.deepEqual(ready.body, { status: 'pronto' });
  assert.match(health.headers.get('X-Correlation-ID'), /^[a-f0-9-]{36}$/);
  assert.notEqual(health.headers.get('X-Correlation-ID'), ready.headers.get('X-Correlation-ID'));
  await client().request('/metrics', { status: 401 });
  const { session: cidadao } = await login('cidadao');
  await cidadao.request('/metrics', { status: 403 });
  const { session: admin } = await login('administrador');
  const metricas = await admin.request('/metrics');
  assert.ok(metricas.body.contadores.postgres.total >= 1);
  assert.equal(metricas.headers.get('Cache-Control'), 'no-store');
});

async function login(name) {
  const session = client();
  const result = await session.request('/auth/login', {
    method: 'POST', data: { email: users[name].email, senha: password },
  });
  assert.equal(result.body.user.id, users[name].id);
  return { session, ...result };
}

async function falharRevogacao(executar) {
  await prisma.$executeRaw`CREATE FUNCTION m02b_falhar_revogacao() RETURNS trigger LANGUAGE plpgsql
    AS $$ BEGIN RAISE EXCEPTION 'Falha determinística na revogação de sessão'; END $$`;
  try {
    await prisma.$executeRaw`CREATE TRIGGER m02b_falhar_revogacao BEFORE UPDATE OF "revogadaEm"
      ON "Sessao" FOR EACH ROW EXECUTE FUNCTION m02b_falhar_revogacao()`;
    try {
      await executar();
    } finally {
      await prisma.$executeRaw`DROP TRIGGER m02b_falhar_revogacao ON "Sessao"`;
    }
  } finally {
    await prisma.$executeRaw`DROP FUNCTION m02b_falhar_revogacao()`;
  }
}

test('M02B reproduz persistência parcial dos dois PATCH na revisão M02',
  { skip: process.env.M02B_REPRODUZIR !== '1' }, async () => {
    const { session: admin } = await login('administrador');
    const { session: alvo } = await login('edicao');
    const { id } = users.edicao;
    await falharRevogacao(async () => {
      await admin.request('/usuarios/' + id, {
        method: 'PATCH', data: { nome: 'Nome sintético alterado', tipo: 'PRIMARIO' },
      });
      await admin.request('/usuarios/' + id + '/tipo', {
        method: 'PATCH', data: { tipo: 'PRIMARIO' }, status: 500,
      });
    });
    const salvo = await prisma.usuario.findUniqueOrThrow({ where: { id }, select: { nome: true, tipo: true } });
    assert.deepEqual(salvo, { nome: 'Nome sintético alterado', tipo: 'SECUNDARIO' });
    await alvo.request('/auth/me');
    console.log('Primeiro PATCH 200; segundo PATCH 500; nome persistiu e perfil e sessão permaneceram.');
  });

test('sessão usa cookies, exige CSRF, renova o acesso e revoga no logout', async () => {
  const { session, setCookies, body } = await login('cidadao');
  assert.equal(setCookies.length, 2);
  assert.ok(setCookies.every((cookie) => /; HttpOnly/i.test(cookie) && /; SameSite=Lax/i.test(cookie)));
  assert.ok(!body.token && !body.refreshToken);
  assert.ok((await session.request('/auth/csrf')).body.csrfToken);
  const { body: me } = await session.request('/auth/me');
  assert.equal(me.notificacoesSMS, false);
  assert.equal(me.notificacoesWhatsApp, false);
  assert.ok(Object.hasOwn(me, 'endereco') && Object.hasOwn(me, 'telefone'));
  assert.ok(!Object.hasOwn(me, 'senhaHash'));
  await session.request('/auth/logout', { method: 'POST', data: {}, sendCsrf: false, status: 403 });
  const previous = session.copy();
  await prisma.sessao.updateMany({
    where: { usuarioId: users.cidadao.id, revogadaEm: null },
    data: { acessoExpiraEm: new Date(0) },
  });
  await session.request('/auth/me', { status: 401 });
  const refresh = await session.request('/auth/refresh-token', { method: 'POST', data: {} });
  assert.ok(refresh.body.csrfToken === body.csrfToken);
  await previous.request('/auth/refresh-token', { method: 'POST', data: {}, status: 401 });
  await session.request('/auth/me');
  const beforeLogout = session.copy();
  await session.request('/auth/logout', { method: 'POST', data: {} });
  await beforeLogout.request('/auth/me', { status: 401 });
  await beforeLogout.request('/auth/refresh-token', { method: 'POST', data: {}, status: 401 });
});

test('sessão expirada por inatividade ou limite absoluto não renova', async () => {
  const { session } = await login('outro');
  await prisma.sessao.updateMany({
    where: { usuarioId: users.outro.id, revogadaEm: null }, data: { expiraEm: new Date(0) },
  });
  await session.request('/auth/refresh-token', { method: 'POST', data: {}, status: 401 });
  const { session: absolute } = await login('outro');
  await prisma.sessao.updateMany({
    where: { usuarioId: users.outro.id, revogadaEm: null }, data: { criadaEm: new Date(0) },
  });
  await absolute.request('/auth/refresh-token', { method: 'POST', data: {}, status: 401 });
});

test('origem e CSRF protegem escritas, e renovação concorrente tem um vencedor', async () => {
  const { session, body } = await login('seguranca');
  await session.request('/auth/profile', {
    method: 'PATCH', data: { notificacoesSMS: true }, requestOrigin: 'https://vizinho.example.test', status: 403,
  });
  await session.request('/auth/profile', {
    method: 'PATCH', data: { notificacoesSMS: true }, sendCsrf: false, status: 403,
  });
  const { body: current } = await session.request('/auth/me');
  assert.equal(current.notificacoesSMS, false);

  const peers = [session, session.copy()];
  const updates = await Promise.all(peers.map((peer) =>
    peer.request('/auth/refresh-token', { method: 'POST', data: {}, status: [200, 401] }),
  ));
  assert.deepEqual(updates.map(({ status }) => status).sort(), [200, 401]);
  const winner = updates.findIndex(({ status }) => status === 200);
  assert.ok(updates[winner].body.csrfToken === body.csrfToken);
  await peers[winner].request('/auth/me');
  await peers[1 - winner].request('/auth/me', { status: 401 });
});

test('configuração de produção marca cookies como Secure', async () => {
  process.env.NODE_ENV = 'production';
  try {
    const { setCookies } = await login('profissional');
    assert.ok(setCookies.every((cookie) => /; Secure/i.test(cookie)));
  } finally {
    process.env.NODE_ENV = 'test';
  }
});

test('perfil mantém preferências, telefones seguem unicidade e gestão respeita a unidade', async () => {
  const { session: citizen } = await login('cidadao');
  const { session: other } = await login('outro');
  const { session: professional } = await login('profissional');
  const phone = '00' + String(users.cidadao.id).padStart(9, '0');
  const fields = { telefone: '(' + phone.slice(0, 2) + ') ' + phone.slice(2), notificacoesWhatsApp: false };
  const first = await citizen.request('/auth/profile', { method: 'PATCH', data: fields });
  assert.equal(first.body.telefoneVerificado, false);
  const { body: afterReload } = await citizen.request('/auth/me');
  assert.equal(afterReload.telefone, fields.telefone);
  assert.equal(afterReload.notificacoesWhatsApp, false);
  await other.request('/auth/profile', { method: 'PATCH', data: { telefone: phone }, status: 409 });
  const { body: list } = await professional.request('/usuarios');
  assert.ok(list.some((user) => user.id === users.cidadao.id));
  assert.ok(!list.some((user) => user.id === users.outro.id));
  await professional.request('/usuarios/' + users.outro.id, {
    method: 'PATCH', data: { nome: 'Nome fictício' }, status: 404,
  });
  await professional.request('/usuarios/' + users.cidadao.id, {
    method: 'PATCH', data: { unidadeSaude: 'UNIDADE_2' }, status: 403,
  });
});

test('troca de senha revoga as outras sessões e desativação revoga a atual', async () => {
  const { session: current } = await login('seguranca');
  const { session: other } = await login('seguranca');
  const { session: professional } = await login('profissional');
  const novaSenha = 'Outra!42' + randomBytes(24).toString('base64url');
  await current.request('/auth/profile', { method: 'PATCH', data: { senhaAtual: password, novaSenha } });
  await current.request('/auth/me');
  await other.request('/auth/me', { status: 401 });
  await other.request('/auth/refresh-token', { method: 'POST', data: {}, status: 401 });
  await professional.request('/usuarios/' + users.seguranca.id + '/ativo', { method: 'PATCH', data: {} });
  await current.request('/auth/me', { status: 401 });
  await current.request('/auth/refresh-token', { method: 'POST', data: {}, status: 401 });
});

test('titular, unidade e categoria delimitam leitura e decisão; concorrência preserva autoria', async () => {
  const { session: citizen } = await login('cidadao');
  const { session: other } = await login('outro');
  const { session: professional } = await login('profissional');
  const { session: specialist } = await login('especialista');
  const create = (session, data, status = 201) => session.request('/solicitacoes', { method: 'POST', data, status });
  const medical = { tipo: 'SERVICO', tipoServico: 'CLINICO_GERAL', descricao: 'Pedido fictício' };
  const { body: initialSummary } = await professional.request('/solicitacoes/resumo');
  const concurrent = await Promise.all([create(citizen, medical, [201, 409]), create(citizen, medical, [201, 409])]);
  assert.deepEqual(concurrent.map(({ status }) => status).sort(), [201, 409]);
  const { id, versao } = concurrent.find(({ status }) => status === 201).body;
  const { id: otherId, versao: otherVersion } = (await create(other, { tipo: 'EXAME' })).body;
  const { id: specializedId } = (await create(citizen, { tipo: 'FISIOTERAPIA' })).body;

  const assistente = '/solicitacoes/historico/assistente';
  const consultar = (session, data, status) => session.request(`${assistente}/status`, { method: 'POST', data, status });
  await client().request(assistente, { status: 401 });
  assert.deepEqual((await citizen.request(assistente)).body, { modo: 'simulado', buscaLocal: false });
  await citizen.request(`${assistente}/status`, { method: 'POST', data: { id }, sendCsrf: false, status: 403 });
  const { body: consulta } = await consultar(citizen, { id }, 200);
  assert.equal(consulta.modo, 'simulado');
  assert.equal(consulta.resultado.id, id);
  assert.deepEqual(Object.keys(consulta.resultado).sort(), ['atualizadoEm', 'id', 'status', 'tipo', 'tipoServico']);
  await consultar(citizen, { id: otherId }, 404);
  await consultar(professional, { id: otherId }, 404);
  await consultar(specialist, { id }, 404);
  await consultar(specialist, { id: specializedId }, 200);
  await consultar(citizen, { id, ator: users.outro.id, texto: 'Fictício' }, 400);
  await consultar(citizen, { id: '1' }, 400);
  await citizen.request(`${assistente}/status`, { method: 'PATCH', data: { id }, status: 404 });
  process.env.HISTORICO_IA_MODO = 'desativado';
  try {
    await consultar(citizen, { id }, 503);
    assert.ok((await citizen.request('/solicitacoes/historico')).body.some((item) => item.id === id));
  } finally { process.env.HISTORICO_IA_MODO = 'simulado'; }

  const visible = async (session, route) => (await session.request('/solicitacoes/' + route)).body.map((item) => item.id);
  assert.deepEqual(new Set(await visible(citizen, 'historico')), new Set([id, specializedId]));
  assert.deepEqual(await visible(other, 'historico'), [otherId]);
  assert.ok((await visible(professional, 'pendentes')).includes(id));
  assert.ok(!(await visible(professional, 'pendentes')).includes(otherId));
  assert.ok(!(await visible(professional, 'pendentes')).includes(specializedId));
  assert.ok((await visible(specialist, 'pendentes')).includes(specializedId));
  assert.ok((await visible(professional, 'historico')).includes(id));
  assert.ok(!(await visible(professional, 'historico')).some((item) => item === otherId || item === specializedId));
  assert.deepEqual(await visible(professional, 'historico?id=' + id), [id]);
  assert.deepEqual(await visible(professional, 'historico?id=' + otherId), []);
  assert.deepEqual(await visible(professional, 'historico?id=' + specializedId), []);
  assert.deepEqual(await visible(citizen, 'historico?id=' + otherId), []);
  await professional.request('/solicitacoes/historico?id=0', { status: 400 });
  assert.deepEqual(await visible(professional, 'busca?q=' + encodeURIComponent(users.outro.email)), []);
  assert.ok((await visible(professional, 'busca?q=' + encodeURIComponent(users.cidadao.email))).includes(id));
  const { body: summary } = await professional.request('/solicitacoes/resumo');
  assert.equal(summary.pendentes, initialSummary.pendentes + 1);
  const decision = (session, requestId, action, version, feedback, status) => session.request(
    `/solicitacoes/${requestId}/${action}`,
    { method: 'PATCH', data: { versao: version, feedback }, status },
  );
  await decision(citizen, id, 'aprovar', versao, 'Fictício', 403);
  await decision(professional, otherId, 'aprovar', otherVersion, 'Fictício', 404);
  await decision(specialist, id, 'aprovar', versao, 'Fictício', 404);
  const actions = ['aprovar', 'rejeitar'];
  const race = await Promise.all(actions.map((action) => decision(professional, id, action, versao, 'Fictício', [200, 409])));
  assert.deepEqual(race.map(({ status }) => status).sort(), [200, 409]);
  const winner = race.findIndex(({ status }) => status === 200);
  await decision(professional, id, actions[winner], versao, 'Fictício', 200);
  const { body: history } = await citizen.request('/solicitacoes/historico');
  const current = history.find((item) => item.id === id);
  assert.equal(current.versao, versao + 1);
  assert.equal(current.decisoes.length, 1);
  const [record] = current.decisoes;
  assert.equal(record.autor.id, users.profissional.id);
  assert.equal(record.autor.nome, users.profissional.nome);
  assert.equal(record.resposta, 'Fictício');
  assert.equal(record.statusAnterior, 'PENDENTE');
  assert.equal(record.statusNovo, current.status);
  assert.ok(Number.isFinite(Date.parse(record.criadoEm)));
  assert.equal(await prisma.decisao.count({ where: { solicitacaoId: id } }), 1);

  const { body: replacement } = await create(citizen, medical);
  await decision(professional, id, 'pendente', current.versao, null, 409);
  assert.equal(await prisma.decisao.count({ where: { solicitacaoId: id } }), 1);
  const repeated = await Promise.all([1, 2].map(() => decision(
    professional, replacement.id, 'aprovar', replacement.versao, 'Duplicata fictícia', 200,
  )));
  assert.ok(repeated.every(({ body }) => body.versao === replacement.versao + 1));
  assert.equal(await prisma.decisao.count({ where: { solicitacaoId: replacement.id } }), 1);

  const { body: reopened } = await decision(professional, id, 'pendente', current.versao, 'Reabertura fictícia', 200);
  assert.equal(reopened.status, 'PENDENTE');
  assert.equal(reopened.versao, current.versao + 1);
  assert.deepEqual(reopened.decisoes.map((item) => [
    item.autor.id, item.statusAnterior, item.statusNovo, item.resposta,
  ]), [
    [users.profissional.id, 'PENDENTE', current.status, 'Fictício'],
    [users.profissional.id, current.status, 'PENDENTE', 'Reabertura fictícia'],
  ]);
});

test('fila e busca avançam por data e ID, respeitam limites e não dependem da existência da âncora', async () => {
  const nome = 'Fila sintética ' + fixture;
  const filtro = '/solicitacoes/pendentes?tipo=SERVICO&q=' + encodeURIComponent(nome);
  const busca = '/solicitacoes/busca?tipo=SERVICO&q=' + encodeURIComponent(nome);
  const ids = [];
  for (let i = 0; i < 57; i++) {
    const unidadeSaude = i === 56 ? 'UNIDADE_2' : 'UNIDADE_1';
    const usuario = await prisma.usuario.create({ data: {
      nome, email: `m02-${i}-${fixture}@example.test`, senhaHash: users.cidadao.senhaHash, unidadeSaude,
      notificacoesEmail: false, notificacoesSMS: false, notificacoesWhatsApp: false,
    } });
    const registro = await prisma.solicitacao.create({ data: {
      usuarioId: usuario.id, confirmUnidade: unidadeSaude, confirmNome: nome, tipo: 'SERVICO',
      tipoServico: 'CLINICO_GERAL',
      criadoEm: new Date(i < 54 ? '2026-01-01T00:00:00.000Z' : '2025-12-31T00:00:00.000Z'),
    } });
    if (unidadeSaude === 'UNIDADE_1') ids.push(registro.id);
  }
  const ordem = [...ids.slice(0, 54).reverse(), ...ids.slice(54).reverse()];
  const { session } = await login('profissional');
  const inicial = await session.request(filtro);
  assert.deepEqual(inicial.body.map(({ id }) => id), ordem.slice(0, 50));
  const cursor = inicial.headers.get('x-next-cursor');
  assert.ok(cursor);
  assert.match(inicial.headers.get('access-control-expose-headers') ?? '', /\bX-Next-Cursor\b/i);

  const ancora = inicial.body.at(-1);
  await session.request(`/solicitacoes/${ancora.id}/aprovar`, {
    method: 'PATCH', data: { versao: ancora.versao, feedback: 'Resposta sintética.' },
  });
  const final = await session.request(filtro + '&cursor=' + cursor);
  assert.deepEqual(final.body.map(({ id }) => id), ordem.slice(50));
  assert.equal(final.headers.get('x-next-cursor'), null);

  const primeiroBusca = await session.request(busca + '&limite=50');
  assert.deepEqual(primeiroBusca.body.map(({ id }) => id), ordem.slice(0, 50));
  const ultimoBusca = await session.request(busca + '&cursor=' + primeiroBusca.headers.get('x-next-cursor'));
  assert.deepEqual(ultimoBusca.body.map(({ id }) => id), ordem.slice(50));

  const um = await session.request(filtro + '&limite=1');
  assert.deepEqual(um.body.map(({ id }) => id), ordem.slice(0, 1));
  assert.ok(um.headers.get('x-next-cursor'));
  const exato = await session.request(filtro + '&limite=6&cursor=' + cursor);
  assert.equal(exato.body.length, 6);
  assert.equal(exato.headers.get('x-next-cursor'), null);

  const { session: outraUnidade } = await login('profissional-outra-unidade');
  await outraUnidade.request(filtro + '&cursor=' + cursor, { status: 400 });
  assert.deepEqual((await outraUnidade.request(filtro + '&unidade=UNIDADE_1')).body, []);
  const { session: cidadao } = await login('cidadao');
  await cidadao.request(filtro + '&cursor=' + cursor, { status: 403 });
  await client().request(filtro + '&cursor=' + cursor, { status: 401 });

  for (const query of [
    '&limite=0', '&limite=51', '&limite=1.5', '&limite=-1', '&limite=abc',
    '&cursor=', '&cursor=malformado', '&cursor=' + 'A'.repeat(161),
    '&tipoServico=CLINICO_GERAL&cursor=' + cursor, '&unidade=UNIDADE_2&cursor=' + cursor,
  ]) await session.request(filtro + query, { status: 400 });
  await session.request(busca + '&cursor=' + cursor, { status: 400 });
  await session.request('/solicitacoes/pendentes?tipo=EXAME&cursor=' + cursor, { status: 400 });
  for (const camposInvalidos of [['2026-01-01', 1], ['2026-01-01T00:00:00.000Z', -1], ['-200000-01-01T00:00:00.000Z', 1]]) {
    const chave = JSON.parse(Buffer.from(cursor, 'base64url').toString())[2];
    const invalido = Buffer.from(JSON.stringify([...camposInvalidos, chave])).toString('base64url');
    await session.request(filtro + '&cursor=' + invalido, { status: 400 });
  }
});

test('edição administrativa é atômica, mantém o escopo e não revoga na repetição', async () => {
  const { session: admin } = await login('administrador');
  const { session: alvo } = await login('edicao');
  const { session: outroAcesso } = await login('edicao');
  const { session: profissional } = await login('profissional');
  const { session: outraUnidade } = await login('profissional-outra-unidade');
  const { id } = users.edicao;
  const path = '/usuarios/' + id;
  const select = { nome: true, tipo: true, telefone: true, telefoneVerificado: true, unidadeSaude: true, email: true };
  const original = await prisma.usuario.update({
    where: { id }, data: { telefone: '000000001', telefoneVerificado: true }, select,
  });
  const dados = { nome: 'Edição sintética completa', tipo: 'PRIMARIO', unidadeSaude: 'UNIDADE_2', telefone: '000000002' };
  const verificarOriginal = async () => {
    assert.deepEqual(await prisma.usuario.findUniqueOrThrow({ where: { id }, select }), original);
    await alvo.request('/auth/me');
    await outroAcesso.request('/auth/me');
  };

  await admin.request(path, { method: 'PATCH', data: { ...dados, tipo: 'INVALIDO' }, status: 400 });
  await admin.request(path, { method: 'PATCH', data: { ...dados, email: users.outro.email }, status: 409 });
  await profissional.request(path, { method: 'PATCH', data: { nome: dados.nome, tipo: dados.tipo }, status: 403 });
  await outraUnidade.request(path, { method: 'PATCH', data: { nome: dados.nome }, status: 404 });
  await alvo.request(path, { method: 'PATCH', data: dados, status: 403 });
  await admin.request(path, { method: 'PATCH', data: dados, sendCsrf: false, status: 403 });
  await verificarOriginal();

  await falharRevogacao(async () => {
    await admin.request(path, { method: 'PATCH', data: dados, status: 500 });
  });
  await verificarOriginal();

  await admin.request(path, { method: 'PATCH', data: { telefone: original.telefone } });
  await verificarOriginal();
  await admin.request(path, { method: 'PATCH', data: dados });
  const esperado = { ...original, ...dados, telefoneVerificado: false };
  assert.deepEqual(await prisma.usuario.findUniqueOrThrow({ where: { id }, select }), esperado);
  await alvo.request('/auth/me', { status: 401 });
  await outroAcesso.request('/auth/me', { status: 401 });

  const { session: novaSessao } = await login('edicao');
  await Promise.all([
    admin.request(path, { method: 'PATCH', data: dados }),
    admin.request(path + '/tipo', { method: 'PATCH', data: { tipo: dados.tipo } }),
  ]);
  assert.deepEqual(await prisma.usuario.findUniqueOrThrow({ where: { id }, select }), esperado);
  await novaSessao.request('/auth/me');
});

test('fila, detalhe humano e status usam projeções distintas dentro do mesmo escopo', async () => {
  const { id: usuarioId, email } = users.privacidade;
  const cpf = '00000000001';
  const telefone = '00000000002';
  await prisma.usuario.update({ where: { id: usuarioId }, data: {
    cpf, telefone, login: 'login-' + fixture, endereco: 'Endereço sintético',
  } });
  const { id } = await prisma.solicitacao.create({ data: {
    usuarioId, tipo: 'SERVICO', tipoServico: 'CLINICO_GERAL', confirmUnidade: 'UNIDADE_1',
    confirmNome: 'Pessoa sintética M02B', confirmCpf: cpf, descricao: 'Texto livre sintético ' + fixture,
  } });
  const { session: profissional } = await login('profissional');
  const { session: outraUnidade } = await login('profissional-outra-unidade');
  const { session: especialista } = await login('especialista');
  const { session: titular } = await login('privacidade');
  const { session: outroCidadao } = await login('outro');
  const { session: admin } = await login('administrador');
  const q = encodeURIComponent(email);

  for (const session of [profissional, admin]) {
    for (const endpoint of ['pendentes', 'busca', 'historico']) {
      const { body } = await session.request('/solicitacoes/' + endpoint + '?q=' + q);
      assert.equal(body.length, 1);
      const [registro] = body;
      assert.equal(registro.id, id);
      assert.deepEqual(registro.usuario, { nome: users.privacidade.nome });
      assert.equal(Object.hasOwn(registro, 'confirmCpf'), false);
      if (endpoint !== 'historico') {
        assert.equal(Object.hasOwn(registro, 'descricao'), false);
        assert.equal(Object.hasOwn(registro, 'feedbackResposta'), false);
      }
    }
    const { body } = await session.request('/solicitacoes/historico?id=' + id);
    assert.deepEqual(body[0].usuario, { nome: users.privacidade.nome, email, cpf, telefone });
    assert.equal(body[0].confirmCpf, cpf);
    assert.ok(body[0].descricao.includes(fixture));
    const busca = await session.request('/usuarios?visao=busca&q=' + q);
    assert.deepEqual(busca.body, [{
      id: usuarioId, nome: users.privacidade.nome, email, cpf, unidadeSaude: 'UNIDADE_1', tipo: 'SECUNDARIO',
    }]);
  }
  assert.equal((await admin.request('/usuarios?q=' + q)).body[0].telefone, telefone);
  assert.equal(Object.hasOwn((await profissional.request('/usuarios?q=' + q)).body[0], 'telefone'), false);
  assert.deepEqual((await profissional.request('/usuarios?visao=busca')).body, []);

  const detalhe = '/solicitacoes/historico?id=' + id;
  const status = detalhe + '&visao=status';
  const { body: detalheTitular } = await titular.request(detalhe);
  assert.equal(Object.hasOwn(detalheTitular[0], 'usuario'), false);
  for (const session of [profissional, titular, admin]) {
    const { body } = await session.request(status);
    assert.equal(body.length, 1);
    assert.deepEqual(Object.keys(body[0]).sort(), ['atualizadoEm', 'id', 'status', 'tipo', 'tipoServico']);
    assert.equal(body[0].id, id);
    assert.equal(body[0].status, 'PENDENTE');
  }
  for (const session of [outraUnidade, especialista, outroCidadao]) {
    assert.deepEqual((await session.request(detalhe)).body, []);
    assert.deepEqual((await session.request(status)).body, []);
  }
  assert.deepEqual((await profissional.request('/solicitacoes/historico?id=2147483647&visao=status')).body, []);
  await profissional.request('/solicitacoes/historico?visao=status', { status: 400 });
  await profissional.request(status + '&q=' + q, { status: 400 });
  await profissional.request(detalhe + '&visao=desconhecida', { status: 400 });
  await client().request(status, { status: 401 });

  const especializada = await prisma.solicitacao.create({ data: {
    usuarioId, tipo: 'FISIOTERAPIA', confirmUnidade: 'UNIDADE_1', confirmCpf: cpf,
  } });
  const filaEspecializada = await especialista.request('/solicitacoes/pendentes?q=' + q);
  assert.deepEqual(filaEspecializada.body.map((item) => item.id), [especializada.id]);
  assert.deepEqual(filaEspecializada.body[0].usuario, { nome: users.privacidade.nome });
  const detalheEspecializado = await especialista.request('/solicitacoes/historico?id=' + especializada.id);
  assert.deepEqual(detalheEspecializado.body[0].usuario, { nome: users.privacidade.nome, email, cpf, telefone });
});

test('cadastro e redefinição pela equipe aplicam a política de senha sem efeitos na recusa', async () => {
  const { session: admin } = await login('administrador');
  const { session: alvo } = await login('outro');
  const id = users.outro.id;
  const path = '/usuarios/' + id + '/senha';
  const loginTeste = 'teste-' + fixture;
  for (const senha of ['Ab1!', 'abcdefgh', 'Ab1!' + 'á'.repeat(35)]) {
    await admin.request('/usuarios', {
      method: 'POST', data: { login: loginTeste, senha }, status: 400,
    });
    await admin.request(path, { method: 'PATCH', data: { novaSenha: senha }, status: 400 });
  }
  assert.equal(await prisma.usuario.count({ where: { login: loginTeste } }), 0);
  await alvo.request('/auth/me');
  const novaSenha = 'Nova!42' + randomBytes(20).toString('hex');
  await admin.request(path, { method: 'PATCH', data: { novaSenha } });
  await alvo.request('/auth/me', { status: 401 });
  await client().request('/auth/login', {
    method: 'POST', data: { email: users.outro.email, senha: novaSenha },
  });
});
