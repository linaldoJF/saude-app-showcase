import assert from 'node:assert/strict';

const origin = 'http://127.0.0.1:18080';
const history = '/api/solicitacoes/historico';
const password = process.env.M08B_FIXTURE_PASSWORD;
assert.ok(password, 'Senha sintética ausente');

async function request(path, status, options = {}) {
  const res = await fetch(origin + path, { ...options, redirect: 'error', signal: AbortSignal.timeout(5000) });
  assert.equal(res.status, status, path);
  return res;
}

function session() {
  const cookies = new Map();
  let csrf;
  const cookieHeader = (path) => [...cookies.values()]
    .filter(({ scope }) => path === scope || path.startsWith(scope + '/'))
    .map(({ pair }) => pair).join('; ');
  const send = async (path, status, { method = 'GET', body, sendCsrf = true } = {}) => {
    const headers = { Origin: origin };
    const selected = cookieHeader(path);
    if (selected) headers.Cookie = selected;
    if (csrf && sendCsrf) headers['X-CSRF-Token'] = csrf;
    if (body) headers['Content-Type'] = 'application/json';
    const res = await request(path, status, { method, headers, body: JSON.stringify(body) });
    for (const cookie of res.headers.getSetCookie()) {
      const [pair] = cookie.split(';');
      const [name, value] = pair.split('=');
      assert.ok(name === 'saude_access' || name === 'saude_refresh', 'Cookie de sessão inesperado');
      const scope = /;\s*Path=([^;]+)/i.exec(cookie)?.[1];
      assert.ok(scope === (name === 'saude_refresh' ? '/api/auth' : '/api'), 'Path do cookie incorreto');
      assert.ok(/;\s*HttpOnly/i.test(cookie) && /;\s*SameSite=Lax/i.test(cookie), 'Atributos do cookie ausentes');
      if (!value) {
        cookies.delete(name);
        continue;
      }
      cookies.set(name, { pair, scope });
    }
    const json = await res.json();
    if (json.csrfToken) csrf = json.csrfToken;
    return json;
  };
  return Object.assign(send, { cookieHeader });
}

const spa = await request('/login', 200);
assert.match(spa.headers.get('content-type'), /text\/html/);
const ready = await request('/api/ready', 200);
assert.match(ready.headers.get('x-correlation-id'), /^[a-f0-9-]{36}$/);
assert.deepEqual(await ready.json(), { status: 'pronto' });
const a = session(), b = session();
await a(history, 401);
await a('/api/auth/login', 200, { method: 'POST', body: { email: 'cidadao-1@example.test', senha: password } });
await b('/api/auth/login', 200, { method: 'POST', body: { email: 'cidadao-2@example.test', senha: password } });
const first = await a(history, 200);
const second = await b(history, 200);
assert.equal(first.length, 10);
assert.equal(second.length, 10);
const ids = new Set(second.map(({ id }) => id));
assert.ok(first.every(({ id }) => !ids.has(id)), 'Históricos de titulares misturados');
assert.deepEqual(await a(history + '?visao=status&id=' + second[0].id, 200), []);
await a('/api/solicitacoes/pendentes', 403);
assert.deepEqual(await a(history + '/assistente', 200), { modo: 'desativado', buscaLocal: false });
await a('/api/auth/refresh-token', 403, { method: 'POST', sendCsrf: false });
await a('/api/auth/refresh-token', 200, { method: 'POST' });
await a(history, 200);
const revokedCookie = a.cookieHeader(history);
assert.ok(revokedCookie, 'Cookie de acesso ausente antes do logout');
await a('/api/auth/logout', 200, { method: 'POST' });
assert.ok(!a.cookieHeader('/api/auth/csrf'), 'Cookies de sessão não foram removidos');
await a(history, 401);
await request(history, 401, { headers: { Cookie: revokedCookie } });
await b(history, 200);
console.log('OK: SPA, prontidão, sessão, CSRF, papéis, isolamento e logout pelo Nginx.');
