# Executar o Saúde App · Run locally

## Reprodução Linux · Linux reproduction

Use Docker Engine com Compose v2, Bash, OpenSSL e curl em Linux. Execute na raiz do clone. A porta 18080 precisa estar livre. O primeiro build baixa imagens e dependências. Use um ambiente de teste sem dados reais. A IA permanece desativada.

Use Docker Engine with Compose v2, Bash, OpenSSL and curl on Linux. Run from the repository root with port 18080 free. The first build downloads images and dependencies. Use only synthetic data. AI stays off.

### Primeira execução · First run

O bloco cria um arquivo local ignorado pelo Git e preserva a senha em reinícios. / The block keeps the database password in a Git-ignored local file for subsequent runs.

```bash
if [ ! -e .env ]; then
  (umask 077 && printf 'SAUDE_M08_DB_PASSWORD=%s\n' "$(openssl rand -hex 24)" > .env)
fi
docker compose -p saude-portfolio config --quiet &&
docker compose -p saude-portfolio up --build -d --wait --wait-timeout 120 &&
curl -fsS http://127.0.0.1:18080/api/ready
```

Aguarde a resposta com status `pronto`. As migrações criam a estrutura sem contas. Abra [a aplicação](http://127.0.0.1:18080/login) no endereço exato acima. / Wait for status `pronto`. The database starts empty. Open the exact loopback URL linked above.

### Contas fictícias · Demo accounts

Somente em banco novo, execute uma vez. Escolha uma senha exclusiva de demonstração com 16 a 64 caracteres ASCII. / Run once on a fresh database. Choose a dedicated demo password with 16 to 64 ASCII characters.

```bash
(
  set -e
  read -rsp 'Demo password: ' M08B_FIXTURE_PASSWORD
  echo
  export M08B_FIXTURE_PASSWORD
  hash=$(docker compose -p saude-portfolio exec -T -e M08B_FIXTURE_PASSWORD api node -e '
    const p = process.env.M08B_FIXTURE_PASSWORD
    if (!/^[ -~]{16,64}$/.test(p)) process.exit(1)
    process.stdout.write(require("bcryptjs").hashSync(p, 10))')
  docker compose -p saude-portfolio exec -T db psql -X -U saude_m08 -d saude_m08 \
    -v citizens=2 -v "fixture_hash=$hash" < fixture.sql
)
```

| Conta / Login | Uso / Role |
|---|---|
| `cidadao-1@example.test` | Enviar pedido e conferir o Histórico / Submit and track a request |
| `profissional@example.test` | Analisar e responder na unidade 1 / Review requests in unit 1 |
| `cidadao-2@example.test` | Conferir que o outro cidadão vê seu próprio histórico / Check data isolation |

Use uma janela privada para o segundo perfil. Use a private window for the second session. [Roteiro / Demo](DEMO.md)

### Encerrar e retomar · Stop and restart

```bash
docker compose -p saude-portfolio down
# Próxima sessão / Next session
docker compose -p saude-portfolio up -d --wait
```

Preserve o volume e o arquivo `.env`. A massa de teste corresponde a um banco recém-criado. Não a reaplique sobre dados existentes. / Keep both the volume and the local `.env`. Do not rerun the fixture on existing data.

## Verificações · Checks

O [workflow manual](../.github/workflows/homologar.yml) contém a sequência de testes HTTP, lint, builds e testes de integração. A suíte da API requer um PostgreSQL local descartável, já migrado, com nome `saude_*test` e variáveis `DATABASE_URL` e `TEST_DATABASE_URL` apontando para ele. Mantenha esse banco separado da demonstração.

The manual workflow documents HTTP checks, lint, builds and integration tests. API tests use a separate disposable local database named `saude_*test` with migrations applied and both database URLs set to it. The original Windows benchmark harness, AI models and raw evidence are outside this repository.
