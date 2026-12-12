
# Saúde App 3.0

**Full Stack Software Engineering & Applied AI**

## Overview

Saúde App is an independent software project initiated in 2025,
designed to simplify healthcare service request management
and tracking.

## Interface Preview

### Desktop

![Saúde App — Desktop Interface](03-user-desktop.png)

### Mobile

<p align="center">
  <img src="04-user-mobile.png" width="320" alt="Saúde App — Mobile Interface">
</p>


## Engineering Highlights

- Full-stack web application and REST APIs.
- Session-based authentication and access control.
- Relational database modeling and transactional integrity.
- Performance optimization and automated testing.
- Containerization and continuous integration.

## Performance Results

Benchmark using 30,000 synthetic service requests.

| Metric | Reduction |
|---|---:|
| First usable page p95 — Desktop | 68.4% |
| First usable page p95 — Mobile viewport | 68.0% |
| Initial uncompressed JSON payload | 97.49% |

## Applied Artificial Intelligence

- Semantic search with BGE-M3 and Ollama.
- Document retrieval with source provenance.
- Function calling with Gemini, validated in a restricted synthetic flow.
- AI model evaluation (Evals).
- Fallback mechanisms.

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React, Vite, Tailwind CSS |
| Backend | Node.js, Express, REST APIs |
| Database | PostgreSQL, Prisma ORM |
| Infrastructure | Docker, Docker Compose, Nginx |
| Continuous Integration | GitHub Actions |
| Applied AI | Ollama, BGE-M3, Gemini |

## Technical Validation

Linux validation using Docker Compose and GitHub Actions.

- 24 passing tests.
- 1 skipped test.
- Conventional application workflow validated with AI disabled.

## Project Status

Portfolio project validated in controlled environments
using synthetic data.

Not validated for production or real patient data.
Generative RAG was not approved.

## Source Code

This repository serves as a public project showcase.
The application source code remains private.

## Author

**Linaldo Fernandes**

[LinkedIn](https://www.linkedin.com/in/linaldo-fernandes-967a6a292/)
