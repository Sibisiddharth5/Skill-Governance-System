# SGS MCP Server

Model Context Protocol server for the **SGS (Skill Governance System)** backend — a FastAPI + MySQL app. Exposes the REST API as MCP tools so AI assistants can query/manipulate users, courses, assignments, evidence, credits, skills, pathways, knowledge posts, reports, admin functions, assets, and email logs.

## Prerequisites

- Node.js ≥ 18
- SGS backend running (default `http://localhost:8000`)
- A valid SGS user account (admin recommended for full access)

## Setup

```bash
cd MCP
npm install
cp .env.example .env   # then edit with your credentials
```

`.env`:

```env
SGS_BASE_URL=http://localhost:8000
SGS_EMAIL=admin@yourdomain.com
SGS_PASSWORD=yourpassword
```

Alternatively provide a pre-issued token:

```env
SGS_BASE_URL=http://localhost:8000
SGS_ACCESS_TOKEN=eyJhbGciOi...
SGS_REFRESH_TOKEN=eyJhbGciOi...   # optional, enables auto-refresh
```

## Run

```bash
npm start        # stdio transport (for MCP clients)
npm run dev      # node --watch for development
```

## MCP client config example

```json
{
  "mcpServers": {
    "sgs": {
      "command": "node",
      "args": ["C:/Users/KI-LAP-094-USER/Downloads/SGS/MCP/index.js"],
      "env": {
        "SGS_BASE_URL": "http://localhost:8000",
        "SGS_EMAIL": "you@example.com",
        "SGS_PASSWORD": "yourpassword"
      }
    }
  }
}
```

## Tools

- **146 named tools** (`sgs_<resource>_<action>`), auto-generated from the backend OpenAPI spec — e.g. `sgs_users_list`, `sgs_courses_post`, `sgs_admin_targets_overview`, `sgs_knowledge_posts_approve_patch`.
- **`sgs_request`** — generic escape hatch for any `/api/...` endpoint (JSON bodies only).

Auth is handled automatically: the server logs in via `POST /api/auth/login`, caches the JWT, and refreshes/re-logs-in on 401.

## Limitations

- **File uploads are not exposed** — evidence submission and bulk user CSV import use `multipart/form-data`, which the JSON tool layer can't send. Use the frontend or direct HTTP for those.
- **File downloads** (evidence files, report exports, email tracking pixels) return binary and are excluded from named tools.
- Role enforcement is server-side: a manager-token only sees team-scoped data, etc.

## Docs

- `docs/API.md` — full documentation of all **152 backend endpoints** grouped by module.
- Backend interactive docs: `http://localhost:8000/docs` when the server is running.
