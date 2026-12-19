import { useNavigate } from "react-router-dom";
import { ArrowLeft, Heart, Syringe } from "lucide-react";

export default function Units() {
  const navigate = useNavigate();
  return (
    <section className="saude-page">
      <button type="button" className="saude-return" onClick={() => navigate(-1)}>
        <ArrowLeft size={18} aria-hidden="true" /> Voltar
      </button>
      <div className="saude-page-title"><h1>Vacinação infantil</h1></div>
      <div className="saude-citizen-panels">
        <section className="card">
          <div className="saude-form-intro">
            <span className="saude-tile-icon"><Syringe aria-hidden="true" /></span>
            <h2>Calendário de vacinação</h2>
          </div>
          <p className="text-muted">Consulte o calendário nacional de vacinação.</p>
        </section>
        <section className="card">
          <div className="saude-form-intro">
            <span className="saude-tile-icon"><Heart aria-hidden="true" /></span>
            <h2>Proteção e cuidado</h2>
          </div>
          <p className="text-muted">A vacinação ajuda a proteger a comunidade.</p>
        </section>
      </div>
    </section>
  );
}
