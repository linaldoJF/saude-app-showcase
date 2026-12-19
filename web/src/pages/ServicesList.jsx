import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Accessibility, Apple, Baby, Brain, Heart, HeartHandshake, Pill, Smile, Stethoscope, X } from "lucide-react";
import api from "../lib/api";
import { useAuth } from "../stores/auth-context.js";
import Dialogo from "../components/Dialogo.jsx";
import { nomeUnidade } from "../utils/solicitacoes.js";

const services = [
  { key: "CLINICO_GERAL", name: "Clínico Geral", Icon: Stethoscope },
  { key: "PEDIATRIA", name: "Pediatria", Icon: Baby },
  { key: "GINECOLOGIA", name: "Ginecologia", Icon: Heart },
  { key: "ODONTOLOGIA", name: "Odontologia", Icon: Smile },
  { key: "FISIOTERAPIA", name: "Fisioterapia", Icon: Accessibility, specialized: true },
  { key: "NUTRICIONISTA", name: "Nutricionista", Icon: Apple, specialized: true },
  { key: "PSICOLOGO", name: "Psicólogo", Icon: Brain, specialized: true },
  { key: "CRAS", name: "CRAS", Icon: HeartHandshake, specialized: true },
  { key: "MEDICAMENTOS", name: "Medicamentos", Icon: Pill, specialized: true },
];

function ServiceDialog({ service, unit, close }) {
  const [description, setDescription] = useState("");
  const [state, setState] = useState({ status: "idle", message: "" });
  const sending = state.status === "sending";
  const done = state.status === "success";

  async function submit(event) {
    event.preventDefault();
    if (sending || done || !unit) return;
    setState({ status: "sending", message: "" });
    try {
      await api.post("/solicitacoes", {
        tipo: service.specialized ? service.key : "SERVICO",
        tipoServico: service.specialized ? undefined : service.key,
        descricao: description || undefined,
      });
      setState({ status: "success", message: "Solicitação enviada com sucesso!" });
    } catch (error) {
      setState({
        status: "error",
        message: error.response?.data?.message ?? "Não foi possível enviar a solicitação. Tente novamente.",
      });
    }
  }

  return (
    <Dialogo fechar={() => { if (!sending) close(); }} tituloId="saude-servico-titulo" largura="max-w-md">
      <div className="saude-menu-dialog">
        <div className="saude-menu-heading">
          <div className="flex items-center gap-3">
            <span className="saude-tile-icon"><service.Icon aria-hidden="true" /></span>
            <h2 id="saude-servico-titulo">{service.name}</h2>
          </div>
          <button type="button" aria-label="Fechar solicitação" className="saude-icon-button" disabled={sending} onClick={close}><X aria-hidden="true" /></button>
        </div>
        <form className="saude-form" onSubmit={submit}>
          {unit ? (
            <p className="saude-detail-note"><strong>Unidade de destino</strong><br />{nomeUnidade(unit)}</p>
          ) : (
            <p className="saude-detail-note">Cadastre sua unidade no <Link className="underline" to="/perfil" replace>perfil</Link> para enviar uma solicitação.</p>
          )}
          <div className="saude-form-field">
            <label htmlFor="saude-servico-descricao">Descrição (opcional)</label>
            <textarea id="saude-servico-descricao" className="input" rows={3} value={description}
              disabled={sending || done} onChange={(event) => setDescription(event.target.value)} />
          </div>
          {state.message && <p className={done ? "saude-success" : "saude-error"} role={done ? "status" : "alert"}>{state.message}</p>}
          <div className="saude-form-actions">
            {done ? (
              <>
                <button type="button" className="saude-button" onClick={close}>Fechar</button>
                <Link className="saude-button btn-primary" to="/solicitacoes" replace>Ver solicitações</Link>
              </>
            ) : (
              <>
                <button type="button" className="saude-button" disabled={sending} onClick={close}>Cancelar</button>
                <button type="submit" className="saude-button btn-primary" disabled={sending || !unit}>{sending ? "Enviando…" : "Confirmar"}</button>
              </>
            )}
          </div>
        </form>
      </div>
    </Dialogo>
  );
}

export default function ServicesList() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const [selected, setSelected] = useState(null);
  const linked = services.find(({ key }) => key === params.get("service"));
  const service = selected || linked;

  function close() {
    setSelected(null);
    if (linked) setParams({}, { replace: true });
  }

  return (
    <section className="saude-page">
      <div className="saude-page-title">
        <h1>Serviços</h1>
        <p>Escolha o atendimento que deseja solicitar.</p>
      </div>
      <div className="saude-services-grid">
        {services.map((item) => (
          <button type="button" key={item.key} className="saude-card saude-service-tile" onClick={() => setSelected(item)}>
            <span className="saude-tile-icon"><item.Icon aria-hidden="true" /></span>
            <strong>{item.name}</strong>
          </button>
        ))}
      </div>
      {service && <ServiceDialog key={service.key} service={service} unit={user?.unidadeSaude} close={close} />}
    </section>
  );
}
