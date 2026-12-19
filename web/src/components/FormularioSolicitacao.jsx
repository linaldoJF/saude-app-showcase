import { useEffect, useId, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import api from "../lib/api";
import { IconeSolicitacao } from "./SolicitacaoVisual.jsx";

export default function FormularioSolicitacao({ tipo, titulo, orientacao }) {
  const id = useId();
  const navigate = useNavigate();
  const [description, setDescription] = useState("");
  const [state, setState] = useState({ status: "idle", message: "" });
  const sending = state.status === "sending";
  const done = state.status === "success";

  useEffect(() => {
    if (!done) return;
    const timeout = window.setTimeout(() => navigate("/historico"), 2000);
    return () => window.clearTimeout(timeout);
  }, [done, navigate]);

  async function submit(event) {
    event.preventDefault();
    if (sending || done) return;
    if (!description.trim()) {
      setState({ status: "error", message: "Descreva o que deseja solicitar." });
      return;
    }

    setState({ status: "sending", message: "" });
    try {
      await api.post("/solicitacoes", { tipo, descricao: description });
      setState({ status: "success", message: "Solicitação enviada com sucesso!" });
      setDescription("");
    } catch (error) {
      setState({
        status: "error",
        message: error.response?.data?.message ?? "Não foi possível enviar a solicitação. Tente novamente.",
      });
    }
  }

  return (
    <section className="saude-page saude-form-page">
      <button type="button" className="saude-return" onClick={() => navigate(-1)}>
        <ArrowLeft size={18} aria-hidden="true" /> Voltar
      </button>
      <div className="saude-page-title"><h1>{titulo}</h1><p>{orientacao}</p></div>
      <div className="saude-card saude-citizen-panel">
        <div className="saude-form-intro"><IconeSolicitacao tipo={tipo} /><h2>Dados da solicitação</h2></div>
        <form className="saude-form" onSubmit={submit}>
          <div className="saude-form-field">
            <label htmlFor={id}>Descrição</label>
            <textarea id={id} className="input" value={description} onChange={(event) => setDescription(event.target.value)} rows={5} required disabled={sending || done} />
          </div>
          {state.message && <p role={done ? "status" : "alert"} className={done ? "saude-success" : "saude-error"}>{state.message}</p>}
          <div className="saude-form-actions">
            {done ? (
              <Link className="saude-button btn-primary" to="/historico">Ver histórico</Link>
            ) : (
              <button type="submit" className="saude-button btn-primary" disabled={sending}>{sending ? "Enviando…" : "Enviar solicitação"}</button>
            )}
          </div>
        </form>
      </div>
    </section>
  );
}
