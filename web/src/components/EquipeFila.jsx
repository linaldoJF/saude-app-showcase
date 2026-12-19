import { CalendarDays, CircleCheck, ClipboardList, Eye, Clock, XCircle } from "lucide-react";
import { EquipeCategoriaIcone, EquipeStatus } from "./EquipeDetalhes.jsx";
import { formatarData, nomeCidadao, rotuloServico, rotuloUnidade } from "./EquipeSolicitacoes.js";

const indicadores = [
  { chave: "pendentes", rotulo: "Pendentes", Icone: Clock, tom: "pendente" },
  { chave: "aprovadas", rotulo: "Aprovadas", Icone: CircleCheck, tom: "aprovada" },
  { chave: "rejeitadas", rotulo: "Rejeitadas", Icone: XCircle, tom: "rejeitada" },
];

const numero = new Intl.NumberFormat("pt-BR");

export function EquipeIndicadores({ consulta }) {
  return (
    <section className="Equipe-indicadores" aria-label="Resumo das solicitações" aria-busy={consulta.carregando}>
      <dl>
        {indicadores.map(({ chave, rotulo, Icone, tom }) => {
          const total = consulta.dados?.[chave];
          return (
            <div className="Equipe-indicador Equipe-superficie" key={chave}>
              <span className="Equipe-indicador-icone" data-tom={tom}><Icone size={26} aria-hidden="true" /></span>
              <div>
                <dt>{rotulo}</dt>
                <dd>{Number.isFinite(total) ? numero.format(total) : <span aria-label="Indisponível">—</span>}</dd>
              </div>
            </div>
          );
        })}
      </dl>
      {consulta.carregando && !consulta.dados && <p className="sr-only" role="status">Carregando resumo…</p>}
      {consulta.erro && <p className="Equipe-mensagem" role="alert">Não foi possível carregar o resumo.</p>}
    </section>
  );
}

export function EquipeLista({ solicitacoes, selecionada, selecionar, ladoALado }) {
  return (
    <>
      <div className="Equipe-tabela" role="region" aria-label="Tabela da fila" tabIndex={0}>
        <table aria-label="Solicitações">
          <thead>
            <tr>
              <th scope="col">Protocolo</th>
              <th scope="col">Cidadão</th>
              <th scope="col">Categoria</th>
              <th scope="col">Unidade</th>
              <th scope="col">Status</th>
              <th scope="col">Ação</th>
            </tr>
          </thead>
          <tbody>
            {solicitacoes.map((solicitacao) => (
              <tr key={solicitacao.id} data-selecionada={selecionada === solicitacao.id}>
                <th scope="row">#{solicitacao.id}</th>
                <td>{nomeCidadao(solicitacao)}</td>
                <td>
                  <span className="Equipe-tabela-categoria">
                    <EquipeCategoriaIcone tipo={solicitacao.tipo} />
                    <span>{rotuloServico(solicitacao)}</span>
                  </span>
                </td>
                <td>{rotuloUnidade(solicitacao.confirmUnidade)}</td>
                <td><EquipeStatus status={solicitacao.status} /></td>
                <td>
                  <button type="button" className="Equipe-icone-acao" onClick={() => selecionar(solicitacao.id)}
                    aria-label={`Ver detalhes da solicitação ${solicitacao.id}`}
                    aria-current={ladoALado && selecionada === solicitacao.id ? "true" : undefined}
                    aria-controls={ladoALado ? "Equipe-painel-detalhes" : undefined}
                    aria-haspopup={ladoALado ? undefined : "dialog"}>
                    <Eye size={17} aria-hidden="true" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="Equipe-lista-mobile" aria-label="Solicitações">
        {solicitacoes.map((solicitacao) => (
          <li className="Equipe-item-mobile Equipe-superficie" key={solicitacao.id}>
            <EquipeCategoriaIcone tipo={solicitacao.tipo} />
            <div className="Equipe-item-dados">
              <p><strong>Protocolo nº {solicitacao.id}</strong></p>
              <p><strong>{nomeCidadao(solicitacao)}</strong></p>
              <p>{rotuloServico(solicitacao)}</p>
              <p className="Equipe-item-data"><CalendarDays size={14} aria-hidden="true" /><time dateTime={solicitacao.criadoEm}>{formatarData(solicitacao.criadoEm)}</time></p>
            </div>
            <div className="Equipe-item-acao">
              <EquipeStatus status={solicitacao.status} />
              <button type="button" className="Equipe-botao" data-tom={solicitacao.status === "PENDENTE" ? "principal" : undefined}
                onClick={() => selecionar(solicitacao.id)} aria-haspopup="dialog"
                aria-label={`${solicitacao.status === "PENDENTE" ? "Analisar" : "Ver detalhes da"} solicitação ${solicitacao.id}`}>
                {solicitacao.status === "PENDENTE" ? "Analisar" : "Ver detalhes"}
              </button>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}

export function EquipeEstadoFila({ Icone = ClipboardList, children, erro = false }) {
  return (
    <div className="Equipe-estado-fila" role={erro ? "alert" : "status"}>
      <span className="Equipe-categoria-icone"><Icone size={22} aria-hidden="true" /></span>
      <p>{children}</p>
    </div>
  );
}

export function EquipeUsuarios({ consulta }) {
  const { dados, erro, carregando } = consulta;
  return (
    <section className="Equipe-usuarios Equipe-superficie" aria-labelledby="Equipe-usuarios-titulo">
      <h2 id="Equipe-usuarios-titulo">Usuários encontrados</h2>
      {carregando && <p className="Equipe-mensagem" role="status">Buscando usuários…</p>}
      {!carregando && erro && <p className="Equipe-mensagem" role="alert">Não foi possível buscar usuários.</p>}
      {!carregando && !erro && !dados?.length && <p className="Equipe-mensagem">Nenhum usuário encontrado.</p>}
      {dados?.length > 0 && (
        <ul>
          {dados.map((usuario) => (
            <li key={usuario.id}>
              <strong>{usuario.nome}</strong>
              <span>{usuario.email}</span>
              <span>{usuario.cpf}</span>
              <span>{usuario.unidadeSaude && rotuloUnidade(usuario.unidadeSaude)}</span>
              <span>{usuario.tipo}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
