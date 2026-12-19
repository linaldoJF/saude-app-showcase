import { useEffect, useRef, useState } from "react";
import api from "../lib/api";
import { AuthContext } from "./auth-context.js";

let removeuCredenciaisLegadas = false;
let consultaSessao;

function recuperarSessao() {
  if (!removeuCredenciaisLegadas) {
    removeuCredenciaisLegadas = true;
    try {
      localStorage.removeItem("token");
      localStorage.removeItem("refreshToken");
    } catch {
      // O armazenamento local é opcional para a sessão atual.
    }
  }
  consultaSessao ??= api.get("/auth/me").finally(() => { consultaSessao = undefined; });
  return consultaSessao;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const sessao = useRef(0);

  useEffect(() => {
    let ativo = true;
    const sessaoConsultada = sessao.current;
    const pararObservacao = api.observarExpiracao(() => {
      sessao.current++;
      setUser(null);
    });

    recuperarSessao().then(({ data }) => {
      if (ativo && sessaoConsultada === sessao.current) setUser(data);
    }).catch(() => {
      if (ativo && sessaoConsultada === sessao.current) setUser(null);
    }).finally(() => {
      if (ativo) setLoading(false);
    });

    return () => {
      ativo = false;
      pararObservacao();
    };
  }, []);

  async function iniciarSessao(endpoint, payload) {
    const { data } = await api.post(endpoint, payload);
    sessao.current++;
    setUser(data.user);
    setLoading(false);
    return data.user;
  }

  function login(email, senha) {
    return iniciarSessao("/auth/login", { email, senha });
  }

  function register(payload) {
    return iniciarSessao("/auth/register", payload);
  }

  async function logout() {
    try {
      await api.encerrarSessao();
    } catch (erro) {
      if (erro.response?.status !== 401) throw erro;
    }
    sessao.current++;
    setUser(null);
  }

  async function updatePerfil(payload) {
    const sessaoAtual = sessao.current;
    const { data } = await api.patch("/auth/profile", payload);
    if (sessaoAtual === sessao.current) setUser(data);
    return data;
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, updatePerfil }}>
      {children}
    </AuthContext.Provider>
  );
}
