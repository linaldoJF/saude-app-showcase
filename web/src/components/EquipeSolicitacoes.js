const unidades = [
  { value: "UNIDADE_1", label: "Unidade Básica Belo Jardim" },
  { value: "UNIDADE_2", label: "Unidade Básica Mangueira" },
  { value: "UNIDADE_3", label: "Unidade Básica Aristheu" },
];

const servicos = [
  { value: "CLINICO_GERAL", label: "Clínico Geral" },
  { value: "PEDIATRIA", label: "Pediatria" },
  { value: "GINECOLOGIA", label: "Ginecologia" },
  { value: "ODONTOLOGIA", label: "Odontologia" },
];

const tipos = [
  { value: "SERVICO", label: "Serviços" },
  { value: "EXAME", label: "Exames" },
  { value: "ESPECIALISTAS", label: "Especialistas" },
  { value: "MEDICAMENTOS", label: "Medicamentos" },
  { value: "CRAS", label: "CRAS" },
];

const rotulosTipo = {
  SERVICO: "Serviço",
  EXAME: "Exame",
  FISIOTERAPIA: "Fisioterapia",
  NUTRICIONISTA: "Nutrição",
  PSICOLOGO: "Psicologia",
  CRAS: "CRAS",
  MEDICAMENTOS: "Medicamentos",
};

const rotulosStatus = {
  PENDENTE: "Pendente",
  APROVADA: "Aprovada",
  REJEITADA: "Rejeitada",
};

function rotuloUnidade(unidade) {
  return unidades.find(({ value }) => value === unidade)?.label || unidade || "Não informada";
}

function rotuloTipo(tipo) {
  return rotulosTipo[tipo] || tipo || "Não informada";
}

function rotuloServico(solicitacao) {
  const { tipoServico, tipo } = solicitacao;
  return servicos.find(({ value }) => value === tipoServico)?.label
    || rotuloTipo(tipoServico || tipo);
}

function rotuloStatus(status) {
  return rotulosStatus[status] || status || "Não informado";
}

function nomeCidadao(solicitacao) {
  return solicitacao.confirmNome || solicitacao.usuario?.nome || "Nome indisponível";
}

const dataCurta = new Intl.DateTimeFormat("pt-BR", { dateStyle: "medium" });
const dataCompleta = new Intl.DateTimeFormat("pt-BR", { dateStyle: "medium", timeStyle: "short" });

function formatarData(data, comHora = false) {
  const instante = new Date(data);
  if (!data || Number.isNaN(instante.getTime())) return "Data indisponível";
  return (comHora ? dataCompleta : dataCurta).format(instante);
}

function acoesDisponiveis({ status, versao }) {
  if (!Number.isInteger(versao) || versao < 0) return [];
  if (status === "PENDENTE") return ["aprovar", "rejeitar"];
  if (status === "APROVADA" || status === "REJEITADA") return ["pendente"];
  return [];
}

export {
  unidades, servicos, tipos, rotuloUnidade, rotuloServico, rotuloTipo,
  rotuloStatus, nomeCidadao, formatarData, acoesDisponiveis,
};
