import { MessageSquare } from "lucide-react";

export default function HistoricoDecisoes({ decisoes }) {
  if (!decisoes?.length) return null;

  return (
    <section className="mt-3 space-y-2">
      <h3 className="flex items-center gap-2 text-sm font-semibold text-gray-700 dark:text-gray-200">
        <MessageSquare size={16} aria-hidden="true" />
        Histórico de decisões
      </h3>
      <ol className="space-y-2">
        {decisoes.map((decisao) => (
          <li key={decisao.id} className="break-words rounded-lg border border-gray-200 bg-gray-50 p-3 text-sm text-gray-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-gray-200">
            <p className="font-medium">
              {decisao.statusAnterior
                ? `De ${decisao.statusAnterior} para ${decisao.statusNovo}`
                : `Status registrado: ${decisao.statusNovo}`}
            </p>
            <p className="text-xs text-gray-600 dark:text-gray-300">
              {decisao.autor?.nome || "Autoria indisponível"} ·{" "}
              <time dateTime={decisao.criadoEm}>
                {new Date(decisao.criadoEm).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}
              </time>
            </p>
            {!decisao.statusAnterior && <p className="text-xs text-gray-600 dark:text-gray-300">Status anterior indisponível</p>}
            {decisao.resposta && <p className="mt-2 whitespace-pre-wrap">{decisao.resposta}</p>}
          </li>
        ))}
      </ol>
    </section>
  );
}
