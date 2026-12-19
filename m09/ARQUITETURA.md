# Arquitetura e fluxos · Architecture and flows

O diagrama representa a arquitetura validada em Linux e os modos opcionais verificados separadamente em Windows. As setas descrevem direções lógicas de requisição. Exposição local e ambientes estão nos guias.

The diagram combines the validated Linux stack with optional modes verified separately on Windows. Arrows show logical request direction. The guides describe each environment and its local bindings.

```mermaid
flowchart LR
  browser["Browser · React SPA"] -->|"Same origin /api"| proxy["Nginx · Linux / Node proxy · Windows"]
  proxy --> api["Express · session, origin, CSRF, roles"]
  api --> scope["Resource scope · owner, unit, category"]
  scope --> orm["Prisma · field projection and transactions"]
  orm --> pg[("PostgreSQL · requests, decisions, sessions")]
  api -.->|"Opt-in · read proposal"| guard["Strict allowlist · tool and arguments"]
  guard -.->|"Fixed synthetic fixture only"| gemini["Gemini Flash-Lite"]
  api -.->|"Opt-in · guide query"| bge["BGE-M3 · Ollama loopback"]
  bge --> ranking["In-memory similarity · literal excerpts"]
  ranking --> api
  api --> logs["Correlation ID · timings · safe codes"]
```

## Sessão e escopo · Session and scope

**PT-BR.** Cookies HttpOnly e SameSite usam caminhos distintos para acesso e renovação. O proxy os mapeia para `/api` e `/api/auth`. A API valida origem e CSRF conforme a rota e aplica escopo com a identidade da sessão. Login, renovação e logout trabalham com sessões revogáveis. A auditoria M02B preservou contatos no detalhe autorizado e reduziu a fila. Alteração administrativa e eventual revogação de sessão fazem parte da mesma transação.

**EN.** HttpOnly, SameSite cookies have separate access and refresh paths. The proxy maps them to `/api` and `/api/auth`. The API checks origin and CSRF according to the route and derives resource scope from the session. Login, refresh and logout use revocable sessions. M02B retained contact fields in authorized detail views and reduced queue payloads. Administrative edits and any required session revocation share a transaction.

## Fluxos opcionais · Optional flows

**PT-BR.** No fluxo transacional, a API lê o registro autorizado a partir do ID selecionado e da sessão. A proposta Gemini usa apenas uma intenção sintética fixa e passa por validação determinística da ferramenta e dos argumentos. O resultado autorizado sai da API para o navegador. A busca documental envia a consulta apenas ao BGE-M3 em loopback e devolve até três trechos de um guia sintético com fonte, versão e SHA-256. Falhas geram fallback e mantêm os cartões acessíveis.

**EN.** In the transactional flow, the API reads the authorized record using the selected ID and the session. Gemini receives only a fixed synthetic intent. The backend deterministically checks the proposed tool and arguments. The API returns the authorized result to the browser. Documentary search sends the query only to loopback BGE-M3 and returns up to three synthetic guide excerpts with source, version and SHA-256. Failures trigger fallback and leave History cards accessible.

[Privacidade e atomicidade · Privacy and atomicity](VALIDACAO.md#trilha-de-evidências--evidence-trail) · [Contratos M06 · Contracts](ARQUITETURA.md#fluxos-opcionais--optional-flows) · [Observabilidade · Observability](VALIDACAO.md#trilha-de-evidências--evidence-trail)
