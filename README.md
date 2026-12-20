# Saúde App 3.0

[Demonstração do fluxo de agendamento](./Sa%C3%BAde%20App%20-%20fluxo%20de%20agendamento.mp4)

O vídeo mostra o aviso de que já havia uma solicitação de clínico geral pendente, impedindo outra do mesmo tipo. Em seguida, uma solicitação de odontologia é criada e aprovada; a data fictícia aparece na mensagem de aprovação, sem reserva automática de horário.


[Português](#português) · [English](#english) · [Demo](m09/DEMO.md) · [API](api/src) · [React](web/src) · [PostgreSQL](api/prisma/schema.prisma)

## Português

Um cidadão solicita atendimento ou exame e acompanha a resposta pelo Histórico. A equipe da unidade analisa a fila e registra uma decisão. Se o pedido for reaberto, o histórico preserva as respostas anteriores e quem as registrou.

Projeto independente de [Linaldo Fernandes](https://www.linkedin.com/in/linaldo-fernandes-967a6a292/). A demonstração usa dados fictícios. Uma aprovação registra a decisão da equipe e não reserva automaticamente um horário.

**[Executar localmente](m09/WINDOWS.md)** · [Arquitetura](m09/ARQUITETURA.md) · [Estudo de caso](m09/CASE.md) · [Testes e limitações](m09/VALIDACAO.md)

### Onde começar a revisão

| Pergunta | Implementação |
|---|---|
| Quem pode consultar cada pedido? | A [API restringe a consulta](api/src/services/acesso.service.js) por titular, perfil, unidade e categoria. |
| O que acontece se duas pessoas responderem ao mesmo tempo? | A [transação de decisão](api/src/services/decisao.service.js) verifica a versão, grava a autoria e distingue repetições de conflitos. |
| Por que a fila carrega menos dados? | O [cursor](api/src/utils/cursor-solicitacoes.js) usa data e ID. A [consulta](api/src/controllers/solicitacao.controller.js) entrega até 50 itens por página. |
| Como o navegador lida com sessões expiradas? | O [cliente HTTP](web/src/lib/api.js) coordena a renovação. Os [testes](web/src/lib/api.test.js) simulam respostas 401 simultâneas. |

### O custo de abrir a fila

No ensaio local M01–M02, a primeira resposta passou de 2.000 registros para até 50. Com 30 mil solicitações sintéticas, o tempo até a primeira página utilizável caiu no percentil 95. Percorrer todos os 2.000 itens passou a exigir 40 requisições.

| Medida / Metric | Antes / Before | Depois / After | Redução / Reduction |
|---|---:|---:|---:|
| p95 desktop · 1440 px | 675.6 ms | 213.7 ms | 68.4% |
| p95 mobile · 390 px | 580.2 ms | 185.9 ms | 68.0% |
| JSON inicial sem compressão / Initial uncompressed JSON | 1,139,142 B | 28,576 B | 97.49% |

Os tempos finais são medianas dos p95 de três rodadas em ambiente local. A comparação mede a primeira página, sem simular rede móvel ou tráfego de produção. [Método e limites](m09/VALIDACAO.md)

### IA opcional

A [busca documental](api/src/services/assistente-documentos.service.js) apresenta trechos literais com fonte. Na avaliação M05, o modelo cobriu 8 das 16 perguntas respondíveis. A geração automática de respostas ficou fora da aplicação. O [experimento de leitura](api/src/controllers/assistente-historico.controller.js) usa uma frase sintética fixa. A API controla o acesso ao registro. O Compose inicia com IA desligada.

## English

Saúde App is a portfolio project for administrative healthcare requests. Citizens submit requests and track decisions. Staff review a scoped queue. An approval records a decision without automatically reserving an appointment. All examples use synthetic data.

The [React interface](web/src/pages) uses Vite and Tailwind. [Express](api/src/app.js) handles access control, revocable sessions and CSRF checks. [Prisma and PostgreSQL](api/prisma) store decisions and request updates in one transaction. [Nginx](web/nginx.conf) serves the UI and proxies the API on the same origin.

The table above compares time to the first usable page in a local benchmark with 30,000 synthetic requests. Cursor pagination reduced initial work. Reading the full 2,000-item queue took 40 requests. The reported timings are historical measurements, with the final values taken as the median of three p95 results.

The optional search returns source excerpts. Automated document answers fell short of the evaluation threshold. Gemini was tested only on a fixed synthetic read proposal. The default demo requires no AI keys. No production or real-patient validation.

[Local setup](m09/WINDOWS.md) · [Architecture](m09/ARQUITETURA.md) · [Engineering decisions](m09/CASE.md) · [Integration tests](api/test/integration.test.js) · [Manual CI](.github/workflows/homologar.yml)

## Referências visuais · Design previews

Imagens conceituais do projeto. Os textos e os dados da demonstração local podem variar. / Design references. The running demo may differ.

![Área do cidadão no desktop](03-user-desktop.png)

<details>
<summary>Celular · Mobile</summary>

<img src="04-user-mobile.png" width="320" alt="Área do cidadão em tela estreita">
</details>

## Uso do código · Usage

© Linaldo Fernandes. Direitos reservados sobre o código autoral. Este repositório não concede licença de código aberto. As dependências de terceiros mantêm suas próprias licenças.

All rights reserved for the author's code. No open-source license is granted. Third-party dependencies retain their respective licenses.
