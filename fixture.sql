\set ON_ERROR_STOP on

BEGIN;
INSERT INTO "Usuario" ("nome", "email", "senhaHash", "tipo", "unidadeSaude", "atualizadoEm",
  "notificacoesSMS", "notificacoesWhatsApp", "notificacoesEmail")
VALUES ('Profissional M01', 'profissional@example.test', :'fixture_hash', 'PRIMARIO', 'UNIDADE_1',
  TIMESTAMP '2026-01-01 00:00:00', false, false, false);

INSERT INTO "Usuario" ("nome", "email", "senhaHash", "tipo", "unidadeSaude", "atualizadoEm",
  "notificacoesSMS", "notificacoesWhatsApp", "notificacoesEmail")
SELECT CASE WHEN n % 100 = 1 THEN 'Cidadão M01-Alvo ' ELSE 'Cidadão M01 ' END || n,
  'cidadao-' || n || '@example.test', :'fixture_hash', 'SECUNDARIO',
  (ARRAY['UNIDADE_1', 'UNIDADE_2', 'UNIDADE_3']::"UnidadeSaude"[])[(n - 1) % 3 + 1],
  TIMESTAMP '2026-01-01 00:00:00', false, false, false
FROM generate_series(1, :citizens) AS n;

INSERT INTO "Solicitacao" ("usuarioId", "tipo", "tipoServico", "status", "descricao", "confirmNome",
  "confirmUnidade", "feedbackResposta", "versao", "criadoEm", "atualizadoEm")
SELECT u.id,
  (CASE WHEN s % 2 = 1 THEN 'SERVICO' ELSE 'EXAME' END)::"TipoSolicitacao",
  CASE WHEN s % 2 = 1 THEN 'CLINICO_GERAL'::"TipoServico" END,
  (CASE WHEN s <= 2 THEN 'PENDENTE' WHEN s % 3 = 0 THEN 'REJEITADA' ELSE 'APROVADA' END)::"StatusSolicitacao",
  'Solicitação fictícia de benchmark ' || s || '. ' || repeat('Texto sintético administrativo. ', 3),
  u.nome, u."unidadeSaude", CASE WHEN s > 2 THEN 'Resposta fictícia de benchmark.' END,
  CASE WHEN s > 2 THEN 1 ELSE 0 END,
  TIMESTAMP '2026-01-01 00:00:00' + (u.id * 10 + s) * INTERVAL '1 minute',
  TIMESTAMP '2026-01-01 00:00:00' + (u.id * 10 + s + 1) * INTERVAL '1 minute'
FROM "Usuario" u CROSS JOIN generate_series(1, 10) AS s
WHERE u.tipo = 'SECUNDARIO';

INSERT INTO "Decisao" ("solicitacaoId", "autorId", "criadoEm", "resposta", "statusAnterior",
  "statusNovo", "versaoAnterior")
SELECT s.id, u.id, s."atualizadoEm", s."feedbackResposta", 'PENDENTE', s.status, 0
FROM "Solicitacao" s CROSS JOIN "Usuario" u
WHERE s."versao" = 1 AND u.email = 'profissional@example.test';
COMMIT;

ANALYZE "Usuario";
ANALYZE "Solicitacao";
ANALYZE "Decisao";
