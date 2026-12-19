BEGIN;

ALTER TABLE "Decisao" ALTER COLUMN "autorId" DROP NOT NULL;
ALTER TABLE "Decisao" ALTER COLUMN "statusAnterior" DROP NOT NULL;

INSERT INTO "Decisao" (
  "solicitacaoId", "criadoEm", "resposta", "statusNovo", "versaoAnterior"
)
SELECT "id", "atualizadoEm", "feedbackResposta", "status", -1
FROM "Solicitacao"
WHERE "versao" = 0
  AND ("status" <> 'PENDENTE' OR "feedbackResposta" IS NOT NULL);

ALTER TABLE "Decisao" ADD CONSTRAINT "Decisao_autoria_versao_check" CHECK (
  ("versaoAnterior" = -1 AND "autorId" IS NULL AND "statusAnterior" IS NULL)
  OR ("versaoAnterior" >= 0 AND "autorId" IS NOT NULL AND "statusAnterior" IS NOT NULL)
);

CREATE UNIQUE INDEX "Usuario_telefone_normalizado_key"
ON "Usuario" (NULLIF(regexp_replace("telefone", '[^0-9]', '', 'g'), ''));

COMMIT;
