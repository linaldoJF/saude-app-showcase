import { useEffect, useRef } from "react";
import {
  CalendarDays, Check, CircleCheck, ClipboardList, Clock, FileText, History, Hospital,
  Mail, MessageSquare, Phone, RotateCcw, Stethoscope, TestTube, UserRound, WalletCards, X,
} from "lucide-react";
import Dialogo from "./Dialogo.jsx";
import AvisoDecisao from "./AvisoDecisao.jsx";
import { parametrosEquipe, useConsultaEquipe } from "./EquipeConsultas.js";
import { acoesDisponiveis, formatarData, nomeCidadao, rotuloServico, rotuloStatus, rotuloUnidade } from "./EquipeSolicitacoes.js";

const aparenciaStatus = {
  PENDENTE: { Icone: Clock, tom: "pendente" },
  APROVADA: { Icone: CircleCheck, tom: "aprovada" },
  REJEITADA: { Icone: X, tom: "rejeitada" },
};

const acoes = {
  aprovar: { rotulo: "Aprovar", titulo: "Aprovar solicitação", Icone: Check, tom: "principal" },
  rejeitar: { rotulo: "Rejeitar", titulo: "Rejeitar solicitação", Icone: X, tom: "perigo" },
  pendente: { rotulo: "Marcar como pendente", titulo: "Marcar como pendente", Icone: RotateCcw, tom: "retorno" },
};

function CampoDetalhe({ Icone, rotulo, valor }) {
  if (!valor) return null;
  return (
    <div className="Equipe-campo-detalhe">
      <Icone size={18} aria-hidden="true" />
      <div>
        <dt>{rotulo}</dt>
        <dd>{valor}</dd>
      </div>
    </div>
  );
}

function EventoHistorico({ titulo, autor, data, resposta }) {
  return (
    <li>
      <div>
        <strong>{titulo}</strong>
        {autor && <p>Por {autor}</p>}
        {resposta && <p className="Equipe-texto-livre">{resposta}</p>}
      </div>
      <time dateTime={data}>{formatarData(data, true)}</time>
    </li>
  );
}

export function EquipeStatus({ status }) {
  const { Icone, tom } = aparenciaStatus[status] || { Icone: ClipboardList, tom: "neutro" };
  return (
    <span className="Equipe-status" data-tom={tom}>
      <Icone size={15} aria-hidden="true" />
      <span>{rotuloStatus(status)}</span>
    </span>
  );
}

export function EquipeCategoriaIcone({ tipo }) {
  const Icone = tipo === "EXAME" ? TestTube : tipo === "SERVICO" ? Stethoscope : ClipboardList;
  return <span className="Equipe-categoria-icone"><Icone aria-hidden="true" /></span>;
}

export function EquipeDetalhes({ solicitacao, revisao, decidir, fechar, focoAlternativo, focoSolicitado }) {
  const modal = Boolean(fechar);
  const dialogo = useRef(null);
  const fecharBotao = useRef(null);
  const tituloDetalhe = useRef(null);
  const conteudo = useRef(null);
  const { id, tipo } = solicitacao;

  const historico = useConsultaEquipe("/solicitacoes/historico", parametrosEquipe({ id }), revisao);
  const registro = historico.dados?.find((entrada) => entrada.id === id);
  const contato = registro?.usuario;
  const estadoDetalhe = historico.carregando ? "Carregando…" : historico.erro ? "Indisponível" : undefined;
  const eventos = registro?.decisoes;
  const respostaAnterior = !eventos?.length && registro?.feedbackResposta;
  const atual = registro?.versao >= solicitacao.versao ? registro : solicitacao;
  const permissoes = acoesDisponiveis(atual);

  useEffect(() => {
    if (!modal) return;

    const elemento = dialogo.current;
    const acionador = document.activeElement;
    const alternativa = focoAlternativo.current;
    elemento.showModal();
    fecharBotao.current.focus();
    return () => {
      elemento.close();
      if (acionador instanceof HTMLElement && acionador.isConnected && acionador.getClientRects().length) {
        acionador.focus();
      } else {
        if (alternativa?.isConnected) alternativa.focus();
      }
    };
  }, [focoAlternativo, modal]);

  useEffect(() => {
    if (conteudo.current) conteudo.current.scrollTop = 0;
  }, [id]);

  useEffect(() => {
    if (!modal && focoSolicitado) tituloDetalhe.current?.focus();
  }, [focoSolicitado, id, modal]);

  const barraAcoes = permissoes.length > 0 && (
    <div className="Equipe-detalhes-acoes">
      {permissoes.map((acao) => {
        const { Icone, rotulo, tom } = acoes[acao];
        return (
          <button type="button" key={acao} className="Equipe-botao" data-tom={tom} onClick={() => decidir(atual, acao)}>
            <Icone size={18} aria-hidden="true" />{rotulo}
          </button>
        );
      })}
    </div>
  );

  const detalhes = (
    <>
      <header className="Equipe-detalhes-cabecalho">
        <EquipeCategoriaIcone tipo={tipo} />
        <div>
          <h2 id="Equipe-detalhes-titulo" tabIndex={-1} ref={tituloDetalhe}>
            <span className="Equipe-detalhes-titulo-desktop">Solicitação #{id}</span>
            <span className="Equipe-detalhes-titulo-mobile">Protocolo nº {id}</span>
          </h2>
          <div className="Equipe-detalhes-resumo"><span>{rotuloServico(solicitacao)}</span><EquipeStatus status={atual.status} /></div>
        </div>
        {modal && (
          <button type="button" ref={fecharBotao} onClick={fechar} className="Equipe-icone-acao Equipe-fechar" aria-label="Fechar detalhes">
            <X size={22} aria-hidden="true" />
          </button>
        )}
      </header>
      {!modal && barraAcoes}
      <div className="Equipe-detalhes-conteudo" ref={conteudo}>
        <nav className="Equipe-detalhes-nav" aria-label="Seções da solicitação">
          <a href="#Equipe-dados"><FileText size={17} aria-hidden="true" />Detalhes</a>
          <a href="#Equipe-historico"><History size={17} aria-hidden="true" />Histórico</a>
        </nav>
        <section className="Equipe-detalhes-dados" id="Equipe-dados" aria-label="Dados da solicitação" tabIndex={-1}>
          <dl className="Equipe-campos">
            <CampoDetalhe Icone={UserRound} rotulo="Cidadão" valor={nomeCidadao(solicitacao)} />
            <CampoDetalhe Icone={WalletCards} rotulo="CPF" valor={registro?.confirmCpf || contato?.cpf || estadoDetalhe} />
            <CampoDetalhe Icone={Stethoscope} rotulo="Categoria" valor={rotuloServico(solicitacao)} />
            <CampoDetalhe Icone={CalendarDays} rotulo="Data da solicitação" valor={<time dateTime={solicitacao.criadoEm}>{formatarData(solicitacao.criadoEm, true)}</time>} />
            <CampoDetalhe Icone={Hospital} rotulo="Unidade de saúde" valor={rotuloUnidade(solicitacao.confirmUnidade)} />
            <CampoDetalhe Icone={Phone} rotulo="Telefone" valor={contato?.telefone || estadoDetalhe} />
            <CampoDetalhe Icone={Mail} rotulo="E-mail" valor={contato?.email || estadoDetalhe} />
          </dl>
          <div className="Equipe-descricao">
            <MessageSquare size={19} aria-hidden="true" />
            <div>
              <h3>Descrição da solicitação</h3>
              <p className="Equipe-texto-livre">{registro?.descricao || estadoDetalhe || "Nenhuma descrição informada."}</p>
            </div>
          </div>
        </section>
        <section className="Equipe-historico" id="Equipe-historico" aria-labelledby="Equipe-historico-titulo" tabIndex={-1}>
          <h3 id="Equipe-historico-titulo">Histórico da solicitação</h3>
          <ol className="Equipe-timeline">
            <EventoHistorico titulo="Solicitação criada" autor={nomeCidadao(solicitacao)} data={solicitacao.criadoEm} />
            {eventos?.map((evento) => (
              <EventoHistorico
                key={evento.id}
                titulo={evento.statusAnterior
                  ? `De ${rotuloStatus(evento.statusAnterior).toLowerCase()} para ${rotuloStatus(evento.statusNovo).toLowerCase()}`
                  : `Status registrado: ${rotuloStatus(evento.statusNovo)}`}
                autor={evento.autor?.nome || "Autoria indisponível"}
                data={evento.criadoEm}
                resposta={evento.resposta}
              />
            ))}
          </ol>
          {respostaAnterior && <p className="Equipe-resposta-anterior Equipe-texto-livre"><strong>Resposta da unidade</strong>{respostaAnterior}</p>}
          {historico.carregando && <p className="Equipe-mensagem" role="status">Carregando histórico…</p>}
          {!historico.carregando && historico.erro && <p className="Equipe-mensagem" role="alert">Não foi possível carregar o histórico.</p>}
        </section>
      </div>
      {modal && barraAcoes}
    </>
  );

  if (!modal) return <aside className="Equipe-detalhes Equipe-superficie" id="Equipe-painel-detalhes" aria-labelledby="Equipe-detalhes-titulo">{detalhes}</aside>;
  return (
    <dialog className="Equipe-dialog Equipe-detalhes" ref={dialogo} aria-labelledby="Equipe-detalhes-titulo"
      onCancel={(evento) => { evento.preventDefault(); fechar(); }}>
      {detalhes}
    </dialog>
  );
}

export function EquipeDecisao({ controles }) {
  const { decisao, fecharModalFeedback, setFeedbackTexto, confirmarAcao, revisarVersao } = controles;
  const { acao, feedback, conflito, enviando, solicitacao } = decisao;
  const { titulo, tom } = acoes[acao];
  const obrigatorio = acao !== "pendente";

  return (
    <Dialogo tituloId="Equipe-decisao-titulo" fechar={fecharModalFeedback}>
      <div className="Equipe-feedback">
        <header>
          <h2 id="Equipe-decisao-titulo">{titulo}</h2>
          <p>Solicitação #{solicitacao.id}</p>
        </header>
        <form onSubmit={(evento) => { evento.preventDefault(); confirmarAcao(); }}>
          <label htmlFor="Equipe-decisao-texto">
            {acao === "rejeitar" ? "Motivo da rejeição" : "Mensagem para o cidadão"} {obrigatorio ? "(obrigatória)" : "(opcional)"}
          </label>
          <textarea id="Equipe-decisao-texto" rows={4} value={feedback} onChange={(evento) => setFeedbackTexto(evento.target.value)}
            required={obrigatorio} disabled={enviando} />
          <AvisoDecisao decisao={decisao} revisarVersao={revisarVersao} />
          <div className="Equipe-feedback-acoes">
            <button type="button" className="Equipe-botao" onClick={fecharModalFeedback} disabled={enviando}>Cancelar</button>
            <button type="submit" className="Equipe-botao" data-tom={tom} disabled={enviando || Boolean(conflito) || (obrigatorio && !feedback.trim())}>
              {enviando ? "Salvando…" : "Confirmar"}
            </button>
          </div>
        </form>
      </div>
    </Dialogo>
  );
}
