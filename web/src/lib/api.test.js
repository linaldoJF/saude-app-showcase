import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer } from "node:http";
import { test } from "node:test";
import { createApi } from "./api.js";

async function setup(t, handleRequest) {
  const requests = [];
  const server = createServer(async (request, response) => {
    let body = "";
    for await (const chunk of request) body += chunk;
    const received = {
      method: request.method,
      url: request.url,
      csrf: request.headers["x-csrf-token"],
      authorization: request.headers.authorization,
      body: body ? JSON.parse(body) : undefined,
    };
    requests.push(received);
    const [status, data] = await handleRequest(received);
    response.writeHead(status, { "Content-Type": "application/json" });
    response.end(JSON.stringify(data));
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const api = createApi(`http://127.0.0.1:${server.address().port}`);
  return { api, requests };
}

const user = { id: 1, nome: "Pessoa fictícia", tipo: "SECUNDARIO" };

test("401 em login não dispara renovação e cadastro abre sessão em uma solicitação", async (t) => {
  const { api, requests } = await setup(t, ({ url }) => {
    if (url === "/auth/login") return [401, { message: "Credenciais inválidas" }];
    if (url === "/auth/register") return [201, { user, csrfToken: "csrf-cadastro" }];
    return [200, user];
  });

  assert.equal(api.defaults.withCredentials, true);
  await assert.rejects(api.post("/auth/login", {}), { status: 401 });
  assert.deepEqual((await api.post("/auth/register", {})).data.user, user);
  await api.patch("/auth/profile", { nome: "Pessoa fictícia" });

  assert.deepEqual(requests.map(({ url, csrf, authorization }) => [url, csrf, authorization]), [
    ["/auth/login", undefined, undefined],
    ["/auth/register", undefined, undefined],
    ["/auth/profile", "csrf-cadastro", undefined],
  ]);
});

test("401 concorrentes compartilham renovação e cada requisição é repetida uma vez", async (t) => {
  let refreshed = false;
  let protectedRequests = 0;
  const bothStarted = Promise.withResolvers();
  const { api, requests } = await setup(t, async ({ url }) => {
    if (url === "/auth/csrf") return [200, { csrfToken: "csrf-anterior" }];
    if (url === "/auth/refresh-token") {
      refreshed = true;
      return [200, { user, csrfToken: "csrf-atual" }];
    }
    if (!refreshed) {
      protectedRequests++;
      if (protectedRequests === 2) bothStarted.resolve();
      await bothStarted.promise;
      return [401, { message: "Acesso expirado" }];
    }
    return url === "/solicitacoes/minhas" ? [200, [{ id: 4 }]] : [401, { message: "Sessão encerrada" }];
  });

  const [mine, profile] = await Promise.allSettled([
    api.get("/solicitacoes/minhas"),
    api.patch("/auth/profile", { nome: "Pessoa fictícia" }),
  ]);

  assert.deepEqual(mine.value.data, [{ id: 4 }]);
  assert.equal(profile.reason.status, 401);
  assert.deepEqual(requests.filter(({ url }) => url === "/auth/refresh-token"), [
    { method: "POST", url: "/auth/refresh-token", csrf: "csrf-anterior", authorization: undefined, body: {} },
  ]);
  assert.deepEqual(requests.filter(({ url }) => url === "/auth/profile").map(({ csrf }) => csrf), ["csrf-anterior", "csrf-atual"]);
});

test("logout usa o CSRF do cookie e 409 chega ao painel sem reenvio", async (t) => {
  let consultas = 0;
  const { api, requests } = await setup(t, ({ url }) => {
    if (url === "/auth/csrf") {
      consultas++;
      return [200, { csrfToken: consultas === 1 ? "csrf-sessao" : "csrf-encerrar" }];
    }
    if (url === "/auth/logout") return [200, {}];
    return [409, { message: "Solicitação atualizada em outra sessão" }];
  });
  const body = { feedback: "Resposta fictícia", versao: 3 };

  await assert.rejects(api.patch("/solicitacoes/4/aprovar", body), { status: 409 });
  await api.encerrarSessao();

  assert.deepEqual(requests, [
    { method: "GET", url: "/auth/csrf", csrf: undefined, authorization: undefined, body: undefined },
    { method: "PATCH", url: "/solicitacoes/4/aprovar", csrf: "csrf-sessao", authorization: undefined, body },
    { method: "GET", url: "/auth/csrf", csrf: undefined, authorization: undefined, body: undefined },
    { method: "POST", url: "/auth/logout", csrf: "csrf-encerrar", authorization: undefined, body: {} },
  ]);
});

test("uma rotação concluída em outra aba permite recuperar a requisição que recebeu 401", async (t) => {
  let sessaoRenovada = false;
  const { api, requests } = await setup(t, ({ url }) => {
    if (url === "/auth/csrf") return [200, { csrfToken: sessaoRenovada ? "csrf-novo" : "csrf-antigo" }];
    if (url === "/auth/refresh-token") return [401, { message: "Cookie de renovação já utilizado" }];
    if (url === "/auth/me") {
      sessaoRenovada = true;
      return [200, user];
    }
    return sessaoRenovada ? [200, user] : [401, { message: "Acesso expirado" }];
  });

  assert.deepEqual((await api.patch("/auth/profile", { nome: user.nome })).data, user);
  assert.deepEqual(requests.filter(({ url }) => url === "/auth/profile").map(({ csrf }) => csrf), ["csrf-antigo", "csrf-novo"]);
  assert.equal(requests.filter(({ url }) => url === "/auth/refresh-token").length, 1);
  assert.equal(requests.filter(({ url }) => url === "/auth/me").length, 1);
});

test("a sondagem de uma sessão expirada não tenta outra rotação", async (t) => {
  const { api, requests } = await setup(t, ({ url }) => {
    if (url === "/auth/csrf") return [200, { csrfToken: "csrf-antigo" }];
    return [401, { message: "Sessão inválida" }];
  });
  let expiracoes = 0;
  api.observarExpiracao(() => { expiracoes++; });

  await assert.rejects(api.get("/solicitacoes/minhas"), { status: 401 });
  assert.equal(expiracoes, 1);
  assert.deepEqual(requests.map(({ url }) => url), ["/solicitacoes/minhas", "/auth/csrf", "/auth/refresh-token", "/auth/me"]);
});
