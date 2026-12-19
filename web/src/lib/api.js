import axios from "axios";

const iniciaSessao = new Set(["/auth/login", "/auth/register"]);
const rotasPublicas = new Set([
  ...iniciaSessao,
  "/auth/forgot",
  "/auth/reset",
  "/auth/verify-code",
  "/auth/send-verification-code",
]);
const mutacoes = new Set(["post", "put", "patch", "delete"]);

export function createApi(baseURL) {
  const api = axios.create({
    baseURL,
    allowAbsoluteUrls: false,
    withCredentials: true,
    timeout: 15000,
    headers: { Accept: "application/json" },
  });

  const ouvintes = new Set();
  let sessao = 0;
  let renovacao = 0;
  let csrfToken;
  let consultaCsrf;
  let renovacaoEmCurso;
  let logoutEmCurso;

  function atualizarSessao(novoCsrf) {
    sessao++;
    csrfToken = novoCsrf;
    consultaCsrf = undefined;
  }

  function expirarSessao() {
    atualizarSessao();
    ouvintes.forEach((ouvinte) => ouvinte());
  }

  function obterCsrf(atualizar = false) {
    if (consultaCsrf) return consultaCsrf;
    if (csrfToken && !atualizar) return Promise.resolve(csrfToken);

    const sessaoConsultada = sessao;
    const consulta = api.get("/auth/csrf").then(({ data }) => {
      if (sessaoConsultada === sessao) csrfToken = data.csrfToken;
      return data.csrfToken;
    }).finally(() => {
      if (consultaCsrf === consulta) consultaCsrf = undefined;
    });
    consultaCsrf = consulta;
    return consulta;
  }

  function renovarSessao() {
    if (!renovacaoEmCurso) {
      const sessaoRenovada = sessao;
      renovacaoEmCurso = api.post("/auth/refresh-token", {}).then(({ data }) => {
        if (sessaoRenovada === sessao) {
          csrfToken = data.csrfToken;
          renovacao++;
        }
      }).catch(async (erro) => {
        if (sessaoRenovada === sessao && erro.response?.status === 401 && erro.config?.url === "/auth/refresh-token") {
          // Outra aba pode ter rotacionado os cookies enquanto esta requisição estava em curso.
          const acessoValido = await api.get("/auth/me", { ignorarRenovacao: true }).then(() => true, () => false);
          if (acessoValido && sessaoRenovada === sessao) {
            csrfToken = undefined;
            renovacao++;
            return;
          }
        }
        if (sessaoRenovada === sessao && [401, 403].includes(erro.response?.status)) {
          expirarSessao();
        }
        throw erro;
      }).finally(() => {
        renovacaoEmCurso = undefined;
      });
    }
    return renovacaoEmCurso;
  }

  api.interceptors.request.use(async (config) => {
    const rota = config.url;
    if (iniciaSessao.has(rota) && logoutEmCurso) await logoutEmCurso.catch(() => {});
    if ((iniciaSessao.has(rota) || rota === "/auth/logout") && renovacaoEmCurso) {
      await renovacaoEmCurso.catch(() => {});
    }

    config.sessao = sessao;
    config.renovacao = renovacao;
    if (mutacoes.has(config.method) && !rotasPublicas.has(rota)) {
      const token = await obterCsrf(rota === "/auth/refresh-token" || rota === "/auth/logout");
      if (config.sessao !== sessao) throw new axios.CanceledError("Sessão alterada");
      config.headers.set("X-CSRF-Token", token);
    }
    return config;
  });

  api.interceptors.response.use((response) => {
    const rota = response.config.url;
    if (iniciaSessao.has(rota)) atualizarSessao(response.data.csrfToken);
    if (rota === "/auth/logout") atualizarSessao();
    return response;
  }, async (erro) => {
    const { config, response } = erro;
    const rota = config?.url;
    if (response?.status !== 401 || config?.sessao !== sessao || config?.ignorarRenovacao || logoutEmCurso || rotasPublicas.has(rota) ||
      ["/auth/csrf", "/auth/refresh-token", "/auth/logout"].includes(rota)) {
      throw erro;
    }

    if (config.tentativaRenovada) {
      expirarSessao();
      throw erro;
    }
    config.tentativaRenovada = true;
    if (config.renovacao === renovacao) await renovarSessao();
    if (config.sessao !== sessao) throw erro;
    return api(config);
  });

  function observarExpiracao(ouvinte) {
    ouvintes.add(ouvinte);
    return () => ouvintes.delete(ouvinte);
  }

  function encerrarSessao() {
    if (!logoutEmCurso) {
      logoutEmCurso = api.post("/auth/logout", {}).finally(() => {
        logoutEmCurso = undefined;
      });
    }
    return logoutEmCurso;
  }

  return Object.assign(api, { observarExpiracao, encerrarSessao });
}

export default createApi(import.meta.env?.VITE_API_URL || "http://localhost:3000");
