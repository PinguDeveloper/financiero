# Controle financeiro (Next.js + API)

Monorepo com **front** em `client/` (Next.js + React + Tailwind + PWA) e **API** em `server/` (Express + Prisma + **PostgreSQL**).

O banco é o **PostgreSQL do Supabase**. A API acessa o banco diretamente pelo Prisma; não é necessário usar o Supabase JS nem colocar chaves do Supabase no front.

**Deploy (Vercel + Render):** veja o passo a passo em [`docs/DEPLOY-VERCEL-RENDER.md`](docs/DEPLOY-VERCEL-RENDER.md). O front usa `client/vercel.json`; há um exemplo de `render.yaml` na raiz para a API.

## Desenvolvimento

1. Na raiz do repositório:

```bash
npm install
```

2. Crie um projeto no [Supabase](https://supabase.com/) e abra **Connect** no painel. Copie do painel as URIs do pooler de transação (porta `6543`) e do pooler de sessão (porta `5432`). Não use a chave `anon` como senha.

3. Copie as variáveis da API e configure a conexão:

```powershell
Copy-Item server/.env.example server/.env
```

No `server/.env`, configure `DATABASE_URL` com o pooler de transação (porta `6543`) e `DIRECT_URL` com o pooler de sessão (porta `5432`), conforme os dois exemplos do Supabase. Substitua `PROJECT_REF`, `DB_PASSWORD` e `POOLER_HOST` pelos dados copiados do painel Supabase em ambas as URLs e mantenha `pgbouncer=true` na `DATABASE_URL`. Defina também um `JWT_SECRET` longo e aleatório. Mantenha o arquivo `.env` fora do Git.

Aplique as migrations existentes ao banco Supabase:

```bash
npm run db:migrate
```

Use um projeto Supabase novo/vazio para essa primeira aplicação. `migrate deploy` cria as tabelas do app; não use `db:push` como substituto das migrations.

4. Suba **API + interface** (recomendado — a API sobe primeiro e o Next espera o `/health`):

```bash
npm run dev:full
```

Ou use `npm run dev` na raiz (alias para `dev:full`). Para subir os dois ao mesmo tempo **sem** esperar a API: `npm run dev:parallel`.

- Interface: **`http://127.0.0.1:5180`** (porta padrão do Next neste projeto; também `http://localhost:5180`)
- API: `http://127.0.0.1:4000/health`

**Importante:** rode sempre a partir da **pasta raiz** do repositório (`controle financeiro`). Se a tela ficar em branco, confira o console (F12); com a API desligada, use `dev:full` para o proxy `/auth` e `/api` funcionarem.

### Proxy da API no Next

Em desenvolvimento, o Next faz proxy de `/api/*` e `/auth/*` para `http://127.0.0.1:4000` por padrão. Para apontar para outra API sem expor a URL no bundle, defina:

```bash
set API_PROXY_TARGET=https://sua-api.example.com
```

Se preferir chamar a API diretamente pelo navegador, defina `NEXT_PUBLIC_API_BASE=https://sua-api.example.com` (sem barra no final).

Cadastre um usuário na tela de login e use o app.

## Build para produção

Na raiz:

```bash
npm run build
```

Isso gera `.next` no front e compila `server/dist`. Em produção, rode o front Next e a API como processos/serviços separados, ou publique o `client/` na Vercel e o `server/` no Render.

Variáveis importantes em produção:

| Variável | Descrição |
|----------|-----------|
| `JWT_SECRET` | Chave forte para assinar o cookie de sessão |
| `CLIENT_ORIGIN` | URL exata do front (CORS + cookies); se tudo no mesmo domínio, use essa URL |
| `DATABASE_URL` | **PostgreSQL** em dev: ver `server/.env.example`. No Supabase: `DATABASE_URL` usa o transaction pooler (6543, `pgbouncer=true`); `DIRECT_URL` usa o session pooler (5432). Configure ambas como segredos na API. |
| `BRAPI_TOKEN` | Opcional, para cotações B3 via brapi.dev |
| `PORT` | Porta da API (padrão 4000) |

## Front em domínio separado

1. Faça deploy da API com HTTPS.
2. Para Hostinger com hospedagem estática, gere o front com:

```bash
cd client
set NEXT_PUBLIC_API_BASE=https://sua-api-no-render.onrender.com
npm run build:hostinger
```

3. Publique o conteúdo de `client/out` no Hostinger. Se o deploy estiver ligado ao GitHub, configure o build command como `npm install && npm run build:hostinger` dentro da pasta `client` e cadastre `NEXT_PUBLIC_API_BASE` nas variáveis do projeto.

**SEO de ativos:** a rota `/ativos/[ticker]` é SSR no Next para permitir indexação real de páginas como `/ativos/PETR4`. Em hospedagem estática comum da Hostinger, rotas dinâmicas ilimitadas não rodam no servidor. Para tráfego orgânico, hospede o front em um ambiente Next.js com servidor (Vercel, Render Web Service, VPS/Node na Hostinger) e defina `API_INTERNAL_BASE` ou `NEXT_PUBLIC_API_BASE` apontando para a API do Render.

O navegador precisa de CORS com `credentials: true`; a API já usa `CLIENT_ORIGIN` para refletir o domínio do front.

## Estrutura da API

- `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`
- `GET /api/state` — lançamentos, parcelas e investimentos do usuário autenticado
- `POST/DELETE` em `/api/transactions`, `/api/installment-plans`, `/api/investments`
- `POST /api/installment-plans/:id/payments` — registrar parcela paga
- `GET /api/market/quote?ticker=PETR4` — proxy de cotação (brapi)

Autenticação: cookie HTTP-only `token` (JWT).
