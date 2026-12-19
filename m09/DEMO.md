# Demonstração e entrevista · Demo and interview

Com as [contas fictícias](WINDOWS.md), use duas janelas independentes. Comece pela solicitação mais recente. Acompanhe o mesmo protocolo até a resposta.

Use two independent sessions with the [demo accounts](WINDOWS.md). Follow the same request throughout the demo.

| Perfil / Role | PT-BR | English |
|---|---|---|
| Cidadão 1 | Escolha um serviço disponível sem pedido pendente na unidade 1 ou use um pedido pendente já carregado. Anote o protocolo. | Choose an available service without a pending request in unit 1 or use an existing pending request. Note its ID. |
| Profissional | Localize o pedido pendente na fila. Abra os detalhes, registre uma decisão e escreva uma orientação fictícia. | Open the matching queue entry. Record a decision with a synthetic reply. |
| Cidadão 1 | Reabra o Histórico e confira a resposta e o nome de quem decidiu. | Reopen History and check the response and the author. |
| Cidadão 2 | Entre com a outra conta e confira que o pedido do primeiro cidadão está ausente. | Sign in as the second citizen and check that the first citizen’s request is absent. |

O Compose inicia sem IA. Para discutir os experimentos anteriores, consulte os [resultados](VALIDACAO.md). / Compose starts with AI off. See the [evaluation notes](VALIDACAO.md) for previous experiments.

## Apresentação de 60 segundos · 60-second pitch

**PT-BR.** “Evoluí um sistema web de solicitações administrativas preservando a versão aprovada. Medi a primeira página antes de introduzir paginação por cursor. Investiguei uma falha parcial de gravação e validei a correção com PostgreSQL descartável. Usei Evals para limitar a IA a busca com fontes e uma proposta de leitura sintética. O workflow manual homologou o fluxo convencional no Linux, com IA desligada.”

**EN.** “I evolved a web request management system while preserving the approved release. I measured the first page before introducing cursor pagination, reproduced a partial-write failure, and validated the fix on disposable PostgreSQL. Evals set the AI boundary: source-backed excerpt retrieval and a synthetic read proposal. A manual Linux workflow validated the conventional flow with AI disabled.”

## Perguntas de entrevista · Interview prompts

- **Por que cursor? / Why a cursor?** Ordenação estável, limite de carga e primeira página útil mensurável. Explique páginas seguintes e compare com os planos SQL. Stable order, bounded response size and a measurable first page. Explain additional pages and the SQL plans. [M02](VALIDACAO.md#trilha-de-evidências--evidence-trail)
- **Por que não gerar respostas? / Why omit generated answers?** Recall alto recuperou âncoras, mas não garantiu suficiência. Mostre cobertura, negativos e a decisão com a rubrica congelada. High recall retrieved anchors without proving sufficiency. Show coverage, negative cases and the decision against the frozen rubric. [Evals](VALIDACAO.md)
- **Quem autoriza? / Who authorizes the read?** A sessão determina identidade e escopo. A proposta sintética não escolhe o registro local. The session determines identity and scope. The synthetic proposal does not choose the local record. [Fluxos · Flows](ARQUITETURA.md)
- **O que significa homologado? / What does acceptance mean?** Um cenário sintético Linux verificou o contrato via Nginx e o CI. A evidência não cobre produção ou dados reais. One synthetic Linux scenario verified the Nginx contract and CI. The evidence does not cover production or real data. [Workflow](../.github/workflows/homologar.yml)
