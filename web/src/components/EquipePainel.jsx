import { useEffect, useId, useRef, useState } from "react";
import { ChevronDown, Filter, History, MapPin, Search, Users } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../stores/auth-context.js";
import { useDecisao } from "../stores/decisao.js";
import { EquipeDecisao, EquipeDetalhes } from "./EquipeDetalhes.jsx";
import { EquipeEstadoFila, EquipeIndicadores, EquipeLista, EquipeUsuarios } from "./EquipeFila.jsx";
import { parametrosEquipe, useConsultaEquipe } from "./EquipeConsultas.js";
import { rotuloTipo, rotuloUnidade, servicos, tipos, unidades } from "./EquipeSolicitacoes.js";
import "./Equipe.css";

const breakpointDetalhes = "(min-width: 1180px)";
const unidadeOpcoes = unidades.map(({ value, label }) => ({
  value,
  label: label.replace(/^Unidade Básica /, ""),
}));

function useDetalhesLadoALado() {
  const [largo, setLargo] = useState(() => window.matchMedia(breakpointDetalhes).matches);
  useEffect(() => {
    const consulta = window.matchMedia(breakpointDetalhes);
    const atualizar = ({ matches }) => setLargo(matches);
    consulta.addEventListener("change", atualizar);
    setLargo(consulta.matches);
    return () => consulta.removeEventListener("change", atualizar);
  }, []);
  return largo;
}

function EquipeSelect({ rotulo, valor, opcoes, alterar, opcaoInicial, amplo = false }) {
  const id = useId();
  return (
    <div className={amplo ? "Equipe-filtro Equipe-filtro-amplo" : "Equipe-filtro"}>
      <label htmlFor={id}>{rotulo}</label>
      <select id={id} value={valor} onChange={(evento) => alterar(evento.target.value)}>
        {opcaoInicial && <option value="">{opcaoInicial}</option>}
        {opcoes.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
      </select>
    </div>
  );
}

function PainelComEscopo({ user, especializado }) {
  const admin = user.tipo === "ADMIN";
  const unidadeFixa = admin ? "" : user.unidadeSaude;
  const [unidadeSelecionada, setUnidadeSelecionada] = useState("");
  const unidade = unidadeFixa || unidadeSelecionada;
  const [tipoVisualizacao, setTipoVisualizacao] = useState("SERVICO");
  const [servico, setServico] = useState("");
  const [filtrosAbertos, setFiltrosAbertos] = useState(admin);
  const [busca, setBusca] = useState("");
  const [pesquisa, setPesquisa] = useState({ termo: "", envio: 0 });
  const [revisao, setRevisao] = useState(0);
  const [itemAberto, setItemAberto] = useState(null);
  const [cursores, setCursores] = useState([]);
  const campoBusca = useRef(null);
  const tituloFila = useRef(null);
  const ladoALado = useDetalhesLadoALado();

  const pesquisando = Boolean(pesquisa.termo);
  const tipo = especializado ? user.tipo : tipoVisualizacao;
  const consultaFila = parametrosEquipe({
    unidade: especializado ? undefined : unidade,
    tipo,
    tipoServico: !especializado && tipo === "SERVICO" ? servico : undefined,
    cursor: cursores.at(-1),
  });
  const consultaBusca = parametrosEquipe({
    q: pesquisa.termo, tipo: tipo === "SERVICO" ? undefined : tipo, cursor: cursores.at(-1),
  });

  const caminho = pesquisando ? "/solicitacoes/busca" : especializado || unidade ? "/solicitacoes/pendentes" : null;
  const lista = useConsultaEquipe(caminho, pesquisando ? consultaBusca : consultaFila, revisao + pesquisa.envio);
  const resumo = useConsultaEquipe("/solicitacoes/resumo", "", revisao);
  const buscaUsuarios = !especializado && pesquisando;
  const usuarios = useConsultaEquipe(buscaUsuarios ? "/usuarios" : null, parametrosEquipe({ q: pesquisa.termo, visao: "busca" }), revisao + pesquisa.envio);
  const decisao = useDecisao(() => {
    setCursores([]);
    setRevisao((atual) => atual + 1);
  });

  const registros = lista.dados ?? [];
  const selecionada = registros.find((solicitacao) => solicitacao.id === itemAberto);
  const detalhe = selecionada || (ladoALado ? registros[0] : null);

  const titulo = especializado ? `Painel de ${rotuloTipo(tipo)}` : admin ? "Painel administrativo" : "Painel da unidade";
  const subtitulo = admin
    ? "Gerencie solicitações, acompanhe filas e consulte o histórico da rede de saúde."
    : "Acompanhe as solicitações e o histórico dos atendimentos da sua equipe.";
  const escopo = especializado ? rotuloTipo(tipo) : unidade ? rotuloUnidade(unidade) : "";

  function buscar(evento) {
    evento.preventDefault();
    const termo = busca.trim();
    setItemAberto(null);
    setCursores([]);
    setPesquisa(({ envio }) => ({ termo, envio: envio + 1 }));
  }

  function limparBusca() {
    setBusca("");
    setPesquisa(({ envio }) => ({ termo: "", envio }));
    setItemAberto(null);
    setCursores([]);
    campoBusca.current?.focus();
  }

  function alterarFiltro(atualizar, valor) {
    atualizar(valor);
    setItemAberto(null);
    setCursores([]);
  }

  function mudarPagina(proximos) {
    setCursores(proximos);
    setItemAberto(null);
    tituloFila.current?.focus();
  }

  return (
    <div className="Equipe">
      <header className="Equipe-titulo">
        <h1>{titulo}</h1>
        <p>{subtitulo}</p>
      </header>
      <EquipeIndicadores consulta={resumo} />

      <div className="Equipe-paineis">
        <section className="Equipe-fila Equipe-superficie" aria-labelledby="Equipe-fila-titulo">
          <header className="Equipe-fila-cabecalho">
            <div>
              <h2 id="Equipe-fila-titulo" ref={tituloFila} tabIndex={-1}>{pesquisando ? "Resultados da busca" : "Fila de solicitações"}</h2>
              <p>{pesquisando ? `Solicitações para “${pesquisa.termo}”.` : "Solicitações que aguardam análise da sua equipe."}</p>
            </div>
            <Link className="Equipe-link Equipe-link-historico" to="/historico"><History size={17} aria-hidden="true" />Histórico</Link>
          </header>
          <div className="Equipe-controles">
            <form className="Equipe-busca" onSubmit={buscar} role="search" aria-label="Busca de solicitações">
              <div className="Equipe-busca-campo">
                <Search size={19} aria-hidden="true" />
                <input type="search" aria-label="Buscar por nome, CPF ou e-mail" placeholder="Nome, CPF ou e-mail"
                  ref={campoBusca} value={busca} onChange={(evento) => setBusca(evento.target.value)} />
              </div>
              <button type="submit" className="Equipe-botao Equipe-busca-enviar">Buscar</button>
            </form>
            {pesquisando ? (
              <button type="button" className="Equipe-botao" onClick={limparBusca}>Limpar busca</button>
            ) : !especializado && (
              <button type="button" className="Equipe-botao Equipe-abrir-filtros" aria-expanded={filtrosAbertos}
                aria-controls="Equipe-filtros" onClick={() => setFiltrosAbertos(!filtrosAbertos)}>
                <Filter size={18} aria-hidden="true" />Filtros<ChevronDown size={16} aria-hidden="true" />
              </button>
            )}
          </div>
          {!pesquisando && !especializado && (
            <div id="Equipe-filtros" className="Equipe-filtros" hidden={!filtrosAbertos}>
              {admin && <EquipeSelect rotulo="Unidade" valor={unidade} amplo alterar={(valor) => alterarFiltro(setUnidadeSelecionada, valor)}
                opcoes={unidadeOpcoes} opcaoInicial="Selecione a unidade" />}
              <EquipeSelect rotulo="Categoria" valor={tipo} alterar={(valor) => alterarFiltro(setTipoVisualizacao, valor)}
                opcoes={admin ? tipos : tipos.slice(0, 2)} />
              {tipo === "SERVICO" && (
                <EquipeSelect rotulo="Serviço" valor={servico} alterar={(valor) => alterarFiltro(setServico, valor)}
                  opcoes={servicos} opcaoInicial="Todos os serviços" />
              )}
            </div>
          )}
          {(escopo || admin) && (
            <div className="Equipe-fila-contexto">
              {escopo && !pesquisando && <span><MapPin size={15} aria-hidden="true" />{escopo}</span>}
              {admin && <Link className="Equipe-link" to="/gerenciar-usuarios"><Users size={16} aria-hidden="true" />Usuários</Link>}
            </div>
          )}
          {lista.carregando && !lista.dados ? (
            <EquipeEstadoFila>{pesquisando ? "Buscando solicitações…" : "Carregando solicitações…"}</EquipeEstadoFila>
          ) : lista.erro ? (
            <EquipeEstadoFila erro>{pesquisando ? "Não foi possível buscar solicitações." : "Não foi possível carregar a fila."}</EquipeEstadoFila>
          ) : !caminho ? (
            <EquipeEstadoFila Icone={MapPin}>{admin ? "Selecione uma unidade nos filtros para consultar a fila." : "Unidade de saúde não informada."}</EquipeEstadoFila>
          ) : registros.length === 0 ? (
            <EquipeEstadoFila>{pesquisando ? "Nenhuma solicitação encontrada." : "Nenhuma solicitação pendente para os filtros selecionados."}</EquipeEstadoFila>
          ) : (
            <>
              {lista.carregando && <p className="sr-only" role="status">Atualizando solicitações…</p>}
              <EquipeLista solicitacoes={registros} selecionar={setItemAberto} selecionada={detalhe?.id} ladoALado={ladoALado} />
              <p className="Equipe-quantidade" role="status">{numeroSolicitacoes(registros.length)}</p>
            </>
          )}
          {(cursores.length > 0 || lista.cursor || lista.erro) && (
            <nav aria-label="Páginas da fila" className="flex flex-wrap gap-2 mt-3">
              {cursores.length > 0 && (
                <button type="button" className="Equipe-botao" disabled={lista.carregando}
                  onClick={() => mudarPagina(cursores.slice(0, -1))}>Página anterior</button>
              )}
              {lista.cursor && (
                <button type="button" className="Equipe-botao" disabled={lista.carregando}
                  onClick={() => mudarPagina([...cursores, lista.cursor])}>Próxima página</button>
              )}
              {lista.erro && (
                <button type="button" className="Equipe-botao" disabled={lista.carregando}
                  onClick={() => setRevisao((atual) => atual + 1)}>Tentar novamente</button>
              )}
            </nav>
          )}
        </section>

        {detalhe && (
          <EquipeDetalhes solicitacao={detalhe} revisao={revisao} decidir={decisao.abrirModalFeedback}
            fechar={ladoALado ? undefined : () => setItemAberto(null)} focoAlternativo={campoBusca}
            focoSolicitado={Boolean(selecionada)} />
        )}
      </div>
      {buscaUsuarios && <EquipeUsuarios consulta={usuarios} />}
      {decisao.decisao && <EquipeDecisao controles={decisao} />}
    </div>
  );
}

function numeroSolicitacoes(quantidade) {
  return quantidade === 1 ? "1 solicitação" : `${quantidade.toLocaleString("pt-BR")} solicitações`;
}

export default function EquipePainel({ especializado = false }) {
  const { user } = useAuth();
  if (!user) return null;
  return <PainelComEscopo key={`${user.id}/${user.tipo}/${user.unidadeSaude}`} user={user} especializado={especializado} />;
}
