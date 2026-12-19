# Validação final · Final validation

| Missão / Mission | Evidência / Evidence | Interpretação / Interpretation |
| --- | --- | --- |
| M00 | Baselines 2.0 registradas em [M01](../M01.md). | O relatório M00 independente não foi localizado. The standalone audit report was not located. |
| M01 | [Baseline, métodos e relatórios](VALIDACAO.md#trilha-de-evidências--evidence-trail). Lint e builds reproduzidos. API 7/7 e Web 5/5 naquele estágio. | PostgreSQL descartável e comparações em loopback. Disposable PostgreSQL and loopback comparisons. |
| M02 | [Três rodadas e comparação](VALIDACAO.md#trilha-de-evidências--evidence-trail). Na carga de 30 mil solicitações, API concorrência 4 p95 de 62,928 / 57,261 / 79,005 ms nas três rodadas. Primeira página de 50 itens e 28.576 B no comparativo. | Tempo até primeira página utilizável, com 68,4% e 68,0% de redução no p95 Web. First usable page, not full traversal. |
| M02B | [Privacidade e atomicidade](VALIDACAO.md#trilha-de-evidências--evidence-trail). Falha parcial induzida na revisão antiga. Correção validada sobre PostgreSQL sintético. | Os resultados limitam-se aos cenários testados. Findings apply to the tested scenarios. |
| M03 | [Benchmark local](VALIDACAO.md#trilha-de-evidências--evidence-trail). Recall@5 1,000 e MRR@5 0,938 para BGE-M3. Limiar aceitou 3/16 respondíveis. | Candidato para recuperação. Modelos locais testados sem aprovação para tool calling e geração documental. Retrieval candidate only. |
| M04 | [Comparação textual, semântica e híbrida](VALIDACAO.md#trilha-de-evidências--evidence-trail). BGE-M3 por seção: 95% Recall@5, 55% cobertura útil e 1/10 negativa aceita. | Relevância e suficiência têm métricas distintas. Retrieval relevance and evidence sufficiency are separate outcomes. |
| M04B | [Auditoria e teste independente](VALIDACAO.md#trilha-de-evidências--evidence-trail). 720 linhas auditadas. Metadados: 95% cobertura útil e 3/12 aceites indevidos. | NO-GO para decisão automática de suficiência. Automated answerability did not pass. |
| M05 | [Evals finais](VALIDACAO.md#trilha-de-evidências--evidence-trail). Flash-Lite nativo 28/28 seleção, 20/20 argumentos, 8/8 abstenções. Grounding 8/16. Schema 51/52 exigidas, com um 429. Hydrogen teve uma resposta e um timeout em duas tentativas. | GO restrito a propostas nativas. A amostra Hydrogen não permite concluir qualidade. Restricted GO for native proposals. |
| M06 | [Integração e Chrome](ARQUITETURA.md#fluxos-opcionais--optional-flows). Status simulado, BGE real, proveniência literal e fallback com fluxo convencional disponível. | Integrado localmente. A simulação está identificada na interface. Locally integrated and explicitly labeled simulation. |
| M07 | [Observabilidade](VALIDACAO.md#trilha-de-evidências--evidence-trail) e smoke antigo (arquivo local / local record) `results/run-1LuT72/report.json`. O caminho de resposta inválida levou a 503 local. | A etapa exata de rejeição do smoke antigo permanece desconhecida. The exact historical rejection is unknown. |
| M07B | [Correção](VALIDACAO.md#trilha-de-evidências--evidence-trail) e smoke real (arquivo local / local record) `results/run-jdUJlv/report.json`. HTTP 200 remoto/local, 1 tentativa, inferência 920,04 ms. | Validado só no fluxo sintético autorizado. One authorized synthetic flow. Not a typical latency estimate. |
| M08–M08C | [Compose e validação nativa](WINDOWS.md#reprodução-linux--linux-reproduction), primeira execução Linux. | A configuração passou. A imagem de migração falhou por falta de OpenSSL. Initial Linux build exposed the missing dependency. |
| M08D | [Workflow manual](../.github/workflows/homologar.yml). Compose, builds, migrações, readiness e sessão passaram. API 19 pass, 1 skip. Web 5 pass. | Workflow manual, IA desligada, 1 min 55 s de job, snapshot `7b31fe8`. No production or real-data validation. |

## M09 · Verificação da demonstração / Demo verification

Uma rodada reaproveitou o harness e os artefatos locais. Em 390 e 1440 px, Chrome recebeu 200 na consulta simulada e na busca BGE-M3 real. Confirmou fonte, proveniência, teclado e ausência de overflow e erros JavaScript. Após encerrar o Ollama, a busca retornou 503 nos dois tamanhos. A mensagem de fallback apareceu e os cartões do Histórico continuaram visíveis. O cluster descartável foi encerrado. Relatório M09 (arquivo local / local record) `results/run-E7FlUs/report.json` · Log correlacionado (arquivo local / local record) `results/run-E7FlUs/api-m06-ui.log`

One run reused the harness and existing local assets. At 390 and 1440 px, Chrome received 200 for simulated status and real BGE-M3 search. It checked source, provenance, keyboard interaction, overflow and JavaScript errors. After Ollama shut down, search returned 503 in both viewports. History cards remained visible with the fallback message. The disposable database stopped. The evidence is local and the run was synthetic.

O guia interativo também foi exercitado em cluster separado. No sandbox, `pg_ctl start` falhou ao criar um token restrito. O guia passou a iniciar `postgres.exe` diretamente, como o harness. A sonda PowerShell não confirmou readiness via proxy. A verificação posterior com Node confirmou readiness, SPA, login, dez cartões sintéticos e desligamento. Os builds já concluídos foram reutilizados nessa última passagem.

The interactive guide was also exercised on a separate cluster. In the sandbox, `pg_ctl start` failed to create a restricted token. The guide now starts `postgres.exe` directly, as the harness does. A PowerShell probe did not confirm readiness through the proxy. The subsequent Node probe verified readiness, the SPA, sign-in, ten synthetic cards and shutdown. The final pass reused the already completed builds.

## Diagnóstico do timeout / Timeout diagnosis

Na M08D local, a API registrou `timeout` documental em **3.047,36 ms** e retornou 503. O log Ollama mostra a carga dos tensores do BGE-M3 em CPU. A API usa um prazo de 3.000 ms por requisição local. A etapa instrumentada inclui mais de uma operação na primeira consulta, como descoberta do modelo, indexação e embedding. A evidência é compatível com pressão de partida fria durante a carga inicial. Os logs não atribuem a demora a uma operação específica nem isolam CPU, RAM ou I/O. Na M09, as duas etapas documentais bem-sucedidas levaram **3.054,193 ms** e **91,087 ms**. Esses tempos são observações, não percentis. O primeiro tempo de etapa pode superar o prazo por requisição. Nenhum parâmetro foi alterado. API M08D (arquivo local / local record) `results/run-KpXozt/api-m06-ui.log` · Ollama M08D (arquivo local / local record) `results/run-KpXozt/ollama-m06.log` · [Código do prazo](../api/src/services/assistente-documentos.service.js)

In M08D's local browser run, the API recorded a documentary timeout at **3,047.36 ms** and returned 503. Ollama logged CPU tensor loading. The service sets a 3,000 ms deadline per local request. First-query timing may include model discovery, indexing and embedding, so the whole stage can exceed an individual request deadline. The evidence is consistent with cold-start pressure, with no isolated timing for CPU, RAM, I/O or a specific operation. Two successful M09 stages took **3,054.193 ms** and **91.087 ms**. These are observations, not percentiles. No timeout or performance parameter changed.

## Limites / Limits

- **Implementado / Implemented:** fila, histórico, controle de acesso, busca semântica com trechos literais, modo simulado e fallback.
- **Testado / Tested:** busca local e fallback em Chrome. Function calling validado somente no fluxo sintético autorizado. Function calling was validated only for the authorized synthetic flow.
- **Homologado / Validated acceptance:** workflow manual Linux com IA desativada. Linux acceptance covered the manual workflow with AI disabled.
- **Experimental:** Evals de recuperação, suficiência, grounding e rotas alternativas. Busca semântica sem RAG generativo aprovado. Semantic search is shipped without approved generative RAG.
- **Pendente / Pending:** produção, dados reais, carga concorrente de IA e confiabilidade de partida fria. No production validation or validation with real data.

## Trilha de evidências · Evidence trail

A publicação resume a documentação local no commit `80ebc232fb510aa76f4f47683e3997f5ce4a0b53`. Os IDs abaixo localizam os originais no workspace do proprietário. Logs brutos, credenciais, resultados intermediários, modelos e binários ficaram no ambiente local. This publication summarizes that local documentation commit. The identifiers below locate the source evidence in the owner's workspace. The raw logs and machine-specific artifacts were not uploaded.

| Marco / Milestone | Referência local preservada / Preserved local reference |
| --- | --- |
| M01 | `RESULTADOS.md`, `results/run-UGtPVL/report.json` |
| M02 | `M02.md`, `evidencias-m02.json`, relatórios / reports `run-K2gZgD`, `run-IXxOwt`, `run-zQSTtU` |
| M02B | `M02B.md`, `evidencias-m02b.json`, reprodução / reproduction `run-WqD8n9` |
| M03–M05 | `RESULTADOS.md` em cada diretório / in each mission directory; resultados finais e rubricas / final scores and rubrics |
| M06–M07B | Relatórios por missão / mission reports; smokes `run-1LuT72` e / and `run-jdUJlv` |
| M08–M08D | [CI](../.github/workflows/homologar.yml) · [Smoke HTTP](../m08b/smoke.mjs) |
| M09 | `results/run-E7FlUs/report.json`, `results/run-KpXozt/report.json` para o diagnóstico anterior / for the earlier timeout |
