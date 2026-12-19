-- A implementação anterior marcava números como verificados sem comprovar posse.
UPDATE "Usuario"
SET "telefoneVerificado" = false
WHERE "telefoneVerificado" = true;
