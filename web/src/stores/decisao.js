import { useRef, useState } from "react";
import api from "../lib/api";

export function useDecisao(atualizarListas) {
  const [decisao, setDecisao] = useState(null);
  const emEnvio = useRef(false);

  function abrirModalFeedback(solicitacao, acao) {
    setDecisao({ solicitacao, acao, feedback: "" });
  }

  function fecharModalFeedback() {
    if (!emEnvio.current) setDecisao(null);
  }

  function setFeedbackTexto(feedback) {
    setDecisao((atual) => ({ ...atual, feedback }));
  }

  function revisarVersao() {
    setDecisao((atual) => ({
      ...atual,
      solicitacao: atual.conflito.solicitacao,
      conflito: undefined,
    }));
  }

  async function confirmarAcao() {
    if (!decisao || emEnvio.current || decisao.conflito) return;
    const { acao, solicitacao, feedback } = decisao;
    if (acao !== "pendente" && !feedback.trim()) return;

    emEnvio.current = true;
    setDecisao((atual) => ({ ...atual, enviando: true, erro: undefined }));
    try {
      await api.patch(`/solicitacoes/${solicitacao.id}/${acao}`, {
        versao: solicitacao.versao,
        feedback,
      });
      setDecisao(null);
    } catch (erro) {
      const { status, data } = erro.response ?? {};
      if (status === 409) {
        setDecisao((atual) => ({ ...atual, conflito: data, enviando: false }));
        atualizarListas();
        return;
      }
      setDecisao((atual) => ({
        ...atual,
        enviando: false,
        erro: data?.message || "Não foi possível salvar a decisão. Tente novamente.",
      }));
      return;
    } finally {
      emEnvio.current = false;
    }
    atualizarListas();
  }

  return { decisao, abrirModalFeedback, fecharModalFeedback, setFeedbackTexto, confirmarAcao, revisarVersao };
}
