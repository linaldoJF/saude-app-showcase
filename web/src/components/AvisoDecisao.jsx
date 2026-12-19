export default function AvisoDecisao({ decisao, revisarVersao }) {
  const { erro, conflito, acao, solicitacao } = decisao;
  if (!erro && !conflito) return null;

  const atual = conflito?.solicitacao;
  const podeRevisar = atual && atual.versao !== solicitacao.versao &&
    (acao === "pendente" ? atual.status !== "PENDENTE" : atual.status === "PENDENTE");

  return (
    <div className="mt-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-200">
      <p role="alert">{erro || conflito?.message || "A solicitação foi atualizada. Confira o estado atual."}</p>
      {atual && <p className="mt-1">Status atual: {atual.status} · versão {atual.versao}</p>}
      {podeRevisar && (
        <button type="button" onClick={revisarVersao} className="min-h-11 font-semibold underline">
          Usar a versão atual
        </button>
      )}
    </div>
  );
}
