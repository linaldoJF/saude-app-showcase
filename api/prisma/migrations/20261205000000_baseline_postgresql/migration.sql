-- CreateEnum
CREATE TYPE "TipoUsuario" AS ENUM ('ADMIN', 'PRIMARIO', 'SECUNDARIO', 'FISIOTERAPIA', 'NUTRICIONISTA', 'PSICOLOGO', 'CRAS', 'MEDICAMENTOS');

-- CreateEnum
CREATE TYPE "TipoServico" AS ENUM ('CLINICO_GERAL', 'PEDIATRIA', 'GINECOLOGIA', 'ODONTOLOGIA', 'FISIOTERAPIA', 'NUTRICIONISTA', 'PSICOLOGO', 'CRAS', 'MEDICAMENTOS');

-- CreateEnum
CREATE TYPE "StatusSolicitacao" AS ENUM ('PENDENTE', 'APROVADA', 'REJEITADA');

-- CreateEnum
CREATE TYPE "UnidadeSaude" AS ENUM ('UNIDADE_1', 'UNIDADE_2', 'UNIDADE_3');

-- CreateEnum
CREATE TYPE "TipoSolicitacao" AS ENUM ('SERVICO', 'EXAME', 'FISIOTERAPIA', 'NUTRICIONISTA', 'PSICOLOGO', 'CRAS', 'MEDICAMENTOS');

-- CreateTable
CREATE TABLE "Usuario" (
    "id" SERIAL NOT NULL,
    "nome" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "senhaHash" TEXT NOT NULL,
    "tipo" "TipoUsuario" NOT NULL DEFAULT 'SECUNDARIO',
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "cpf" TEXT,
    "endereco" TEXT,
    "telefone" TEXT,
    "telefoneVerificado" BOOLEAN DEFAULT false,
    "notificacoesSMS" BOOLEAN DEFAULT true,
    "notificacoesWhatsApp" BOOLEAN DEFAULT true,
    "notificacoesEmail" BOOLEAN DEFAULT true,
    "expoPushToken" TEXT,
    "login" TEXT,
    "unidadeSaude" "UnidadeSaude",
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Usuario_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Solicitacao" (
    "id" SERIAL NOT NULL,
    "usuarioId" INTEGER NOT NULL,
    "tipo" "TipoSolicitacao" NOT NULL DEFAULT 'SERVICO',
    "tipoServico" "TipoServico",
    "status" "StatusSolicitacao" NOT NULL DEFAULT 'PENDENTE',
    "descricao" TEXT,
    "confirmNome" TEXT,
    "confirmCpf" TEXT,
    "confirmUnidade" "UnidadeSaude",
    "feedbackResposta" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Solicitacao_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Usuario_email_key" ON "Usuario"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Usuario_cpf_key" ON "Usuario"("cpf");

-- CreateIndex
CREATE UNIQUE INDEX "Usuario_login_key" ON "Usuario"("login");

-- CreateIndex
CREATE INDEX "Usuario_tipo_idx" ON "Usuario"("tipo");

-- CreateIndex
CREATE INDEX "Usuario_ativo_idx" ON "Usuario"("ativo");

-- CreateIndex
CREATE INDEX "Usuario_unidadeSaude_idx" ON "Usuario"("unidadeSaude");

-- CreateIndex
CREATE INDEX "Usuario_tipo_ativo_idx" ON "Usuario"("tipo", "ativo");

-- CreateIndex
CREATE INDEX "Usuario_tipo_unidadeSaude_idx" ON "Usuario"("tipo", "unidadeSaude");

-- CreateIndex
CREATE INDEX "Solicitacao_usuarioId_idx" ON "Solicitacao"("usuarioId");

-- CreateIndex
CREATE INDEX "Solicitacao_status_idx" ON "Solicitacao"("status");

-- CreateIndex
CREATE INDEX "Solicitacao_tipo_idx" ON "Solicitacao"("tipo");

-- CreateIndex
CREATE INDEX "Solicitacao_confirmUnidade_idx" ON "Solicitacao"("confirmUnidade");

-- CreateIndex
CREATE INDEX "Solicitacao_criadoEm_idx" ON "Solicitacao"("criadoEm");

-- CreateIndex
CREATE INDEX "Solicitacao_atualizadoEm_idx" ON "Solicitacao"("atualizadoEm");

-- CreateIndex
CREATE INDEX "Solicitacao_status_confirmUnidade_idx" ON "Solicitacao"("status", "confirmUnidade");

-- CreateIndex
CREATE INDEX "Solicitacao_status_tipo_idx" ON "Solicitacao"("status", "tipo");

-- CreateIndex
CREATE INDEX "Solicitacao_usuarioId_status_idx" ON "Solicitacao"("usuarioId", "status");

-- CreateIndex
CREATE INDEX "Solicitacao_confirmUnidade_status_tipo_idx" ON "Solicitacao"("confirmUnidade", "status", "tipo");

-- AddForeignKey
ALTER TABLE "Solicitacao" ADD CONSTRAINT "Solicitacao_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

