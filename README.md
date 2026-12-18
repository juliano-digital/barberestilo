# Agenda Barbearia

Sistema full stack de agendamento para barbearia, com interface responsiva em português, API Express e persistência local em SQLite.

## Funcionalidades

- Clientes consultam serviços, barbeiros e horários livres e enviam uma reserva.
- A API valida os dados e impede reservas sobrepostas com transação SQLite.
- Painel administrativo protegido por senha para consultar a agenda e cancelar reservas.
- Sessões administrativas guardadas como HMAC no banco e cookie `HttpOnly`, `SameSite=Strict` e `Secure` em produção.
- Limites de tentativas de login e agendamento, cabeçalhos HTTP de segurança e proteção de origem para ações administrativas.
- Banco SQLite criado automaticamente em `data/barbearia.sqlite`; catálogo inicial editável em `server/database.js`.

## Requisitos

Node.js 22.12+ e npm. O `package.json` e o `package-lock.json` fixam as versões das dependências.

## Abrir no VS Code

1. Clone o repositório e abra a pasta no VS Code.
2. No terminal integrado, instale as dependências com `npm install`.
3. Copie `.env.example` para `.env` (no PowerShell: `Copy-Item .env.example .env`; no macOS/Linux: `cp .env.example .env`).
4. Edite `.env`: defina uma senha forte em `ADMIN_PASSWORD`, gere uma chave aleatória longa para `SESSION_SECRET` e ajuste `BUSINESS_NAME` e `TIME_ZONE`.
5. Rode `npm run dev` e abra `http://localhost:5173`.

Para gerar a chave de sessão no terminal:

```bash
openssl rand -hex 32
```

O comando `npm run dev` inicia a API na porta 3001 e o front-end Vite na porta 5173; as chamadas `/api` são encaminhadas automaticamente.

## Testes e produção

```bash
npm test
npm run build
npm start
```

`npm start` serve a versão compilada em produção. Configure `ADMIN_PASSWORD`, `SESSION_SECRET`, `BUSINESS_NAME`, `TIME_ZONE` e, se necessário, `DATABASE_PATH` no ambiente. Use HTTPS em produção; o cookie administrativo exige conexão segura.

## Ajustes rápidos

- Catálogo e equipe inicial: `server/database.js`.
- Horário de atendimento e intervalo dos slots: `server/app.js`.
- Nome da barbearia: variável `BUSINESS_NAME`.
- Fuso horário: variável `TIME_ZONE` (padrão `America/Sao_Paulo`).
- Banco persistente: variável `DATABASE_PATH` (padrão `data/barbearia.sqlite`).

## Estrutura

```text
src/                 interface React + TypeScript
server/              API Express, regras de agenda e SQLite
tests/               testes de integração da API
```
