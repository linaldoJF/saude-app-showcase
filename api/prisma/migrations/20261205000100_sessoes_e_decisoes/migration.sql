BEGIN;

-- AlterTable
ALTER TABLE "Solicitacao" ADD COLUMN     "versao" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "Sessao" (
    "id" SERIAL NOT NULL,
    "usuarioId" INTEGER NOT NULL,
    "acessoHash" TEXT NOT NULL,
    "renovacaoHash" TEXT NOT NULL,
    "csrfToken" TEXT NOT NULL,
    "acessoExpiraEm" TIMESTAMP(3) NOT NULL,
    "expiraEm" TIMESTAMP(3) NOT NULL,
    "revogadaEm" TIMESTAMP(3),
    "criadaEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Sessao_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Decisao" (
    "id" SERIAL NOT NULL,
    "solicitacaoId" INTEGER NOT NULL,
    "autorId" INTEGER NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resposta" TEXT,
    "statusAnterior" "StatusSolicitacao" NOT NULL,
    "statusNovo" "StatusSolicitacao" NOT NULL,
    "versaoAnterior" INTEGER NOT NULL,

    CONSTRAINT "Decisao_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Sessao_acessoHash_key" ON "Sessao"("acessoHash");

-- CreateIndex
CREATE UNIQUE INDEX "Sessao_renovacaoHash_key" ON "Sessao"("renovacaoHash");

-- CreateIndex
CREATE INDEX "Sessao_usuarioId_idx" ON "Sessao"("usuarioId");

-- CreateIndex
CREATE INDEX "Sessao_expiraEm_idx" ON "Sessao"("expiraEm");

-- CreateIndex
CREATE INDEX "Decisao_autorId_idx" ON "Decisao"("autorId");

-- CreateIndex
CREATE UNIQUE INDEX "Decisao_solicitacaoId_versaoAnterior_key" ON "Decisao"("solicitacaoId", "versaoAnterior");

-- AddForeignKey
ALTER TABLE "Sessao" ADD CONSTRAINT "Sessao_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Decisao" ADD CONSTRAINT "Decisao_solicitacaoId_fkey" FOREIGN KEY ("solicitacaoId") REFERENCES "Solicitacao"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Decisao" ADD CONSTRAINT "Decisao_autorId_fkey" FOREIGN KEY ("autorId") REFERENCES "Usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- One pending request per patient and service subtype, including legacy NULL subtypes.
CREATE UNIQUE INDEX "Solicitacao_pendente_servico_key"
ON "Solicitacao" ("usuarioId", "tipo", "tipoServico") NULLS NOT DISTINCT
WHERE "status" = 'PENDENTE' AND "tipo" = 'SERVICO';

-- Specialized categories and exams have no meaningful subtype.
CREATE UNIQUE INDEX "Solicitacao_pendente_categoria_key"
ON "Solicitacao" ("usuarioId", "tipo")
WHERE "status" = 'PENDENTE' AND "tipo" <> 'SERVICO';

COMMIT;
