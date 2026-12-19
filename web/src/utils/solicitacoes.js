const services = {
  CLINICO_GERAL: "Consulta clínica geral",
  PEDIATRIA: "Pediatria",
  GINECOLOGIA: "Ginecologia",
  ODONTOLOGIA: "Odontologia",
  FISIOTERAPIA: "Fisioterapia",
  NUTRICIONISTA: "Nutrição",
  PSICOLOGO: "Psicologia",
  CRAS: "CRAS",
  MEDICAMENTOS: "Medicamentos",
  EXAME: "Exame",
  SERVICO: "Serviço",
};

const units = {
  UNIDADE_1: "Unidade Básica Belo Jardim",
  UNIDADE_2: "Unidade Básica Mangueira",
  UNIDADE_3: "Unidade Básica Aristheu",
};

const day = new Intl.DateTimeFormat("pt-BR", { dateStyle: "medium" });
const dateTime = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" });

export function nomeSolicitacao({ tipoServico, tipo }) {
  return services[tipoServico ?? tipo] ?? "Solicitação";
}

export function nomeUnidade(unidade) {
  return units[unidade] ?? "Não informada";
}

export function dataSolicitacao(iso, comHora = false) {
  const date = new Date(iso);
  return iso && Number.isFinite(date.getTime()) ? (comHora ? dateTime : day).format(date) : "Data não informada";
}
