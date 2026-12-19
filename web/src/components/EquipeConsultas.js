import { useEffect, useState } from "react";
import api from "../lib/api";

const consultaInativa = { dados: null, carregando: false, erro: false };

export function useConsultaEquipe(caminho, parametros = "", atualizacao = 0) {
  const chave = caminho && (parametros ? caminho + "?" + parametros : caminho);
  const [resultado, setResultado] = useState(null);

  useEffect(() => {
    if (!chave) return;

    const controller = new AbortController();
    async function carregar() {
      try {
        const { data, headers } = await api.get(chave, { signal: controller.signal });
        if (!controller.signal.aborted) {
          setResultado({ chave, atualizacao, dados: data, cursor: headers["x-next-cursor"], erro: false });
        }
      } catch {
        if (!controller.signal.aborted) {
          setResultado({ chave, atualizacao, dados: null, erro: true });
        }
      }
    }

    carregar();
    return () => controller.abort();
  }, [atualizacao, chave]);

  if (!chave) return consultaInativa;
  if (resultado?.chave !== chave) return { ...consultaInativa, carregando: true };
  return { ...resultado, carregando: resultado.atualizacao !== atualizacao };
}

export function parametrosEquipe(valores) {
  const parametros = new URLSearchParams();
  for (const [nome, valor] of Object.entries(valores)) {
    if (valor) parametros.set(nome, valor);
  }
  return parametros.toString();
}
