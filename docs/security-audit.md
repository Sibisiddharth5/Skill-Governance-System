# Security & Backend Audit — SGS

Date: 2026-12-24 · Branch: `security-audit` · Scope: local only, no production testing.
Status legend: **Pass** = verified in code/tests, **Fail** = confirmed issue, **Not checked** = not verified.

## Phase 1 — Map

- **Backend**: FastAPI + SQLAlchemy async (aiomysql), Python 3.14, MySQL. ~152 endpoint operations / 119 paths across 19 routers (`backend/app/routers/`). Entry `app/main.py`, uvicorn :8000.
- **Frontend**: React 19 + Vite 7 + TanStack Router/Query, `frontend/`, dev :5173, `/api` proxied to backend.
- **Auth**: JWT (HS256) access token 60 min + refresh token; bcrypt password hashing; TOTP MFA (setup/enable/disable); first-user-becomes-admin on signup.
- **Access control deps**: `get_current_user`, `require_admin`, `require_manager` — 142 `Depends(...)` usages across routers; only `routers/__init__.py` has none (expected).
- **Uploads**: evidence files PDF/JPG/PNG ≤1MB, magic-byte validated, stored under `backend/uploads/`, private download with ownership check.
- **Background jobs**: notification scheduler, scheduled email campaigns, credit-expiry sweep (`app/services/scheduler.py`).
- **External services**: SMTP email (`email_service.py`); credentials in `backend/.env` (git-ignored).
- **Baseline**: `npm run lint` = 2898 problems (overwhelmingly pre-existing CRLF/prettier); `npm run build` passes (~15–34s); **no automated tests exist**; `pip`/`npm audit` not fully run.

## Phase 2 — Findings

| ID | Sev | Area | File | Finding | Status |
|----|-----|------|------|---------|--------|
| F1 | **High** | Secrets/config | `backend/app/config.py` | `JWT_SECRET` ships an insecure hardcoded default; app logs a warning but still runs. Anyone with the repo can forge tokens. | Fail |
| F2 | **High** | Access control | `backend/app/schemas/user.py:40` + `routers/users.py` | `UserUpdate.role` exists — must verify the self-update endpoint (`PUT /users/me` or equivalent) strips/ignores `role`, `credits`, `is_active`. If not stripped → privilege escalation. | Not checked (suspect) |
| F3 | Medium | Auth | `routers/auth.py:29-38` | Login lockout is **in-memory, per-process**: resets on restart, ineffective with multiple workers, and `_check_lockout` keyed by email only (no IP). 5 fails → 15 min. | Fail (partial) |
| F4 | Medium | Auth | `routers/auth.py` | No password policy enforcement visible on signup/change beyond `minLength=8` client-side; no breach/common-password check. | Not checked |
| F5 | Medium | Sessions | `auth/jwt.py` | Refresh tokens stored/rotated? `jti` present but no server-side revocation list seen; logout may not invalidate refresh tokens. Token theft window = refresh lifetime. | Not checked |
| F6 | Medium | MFA | `routers/auth.py` | TOTP enable/disable exists; verify disable requires valid code (frontend prompts for it) and that login enforces MFA when enabled (cannot be skipped). | Not checked |
| F7 | Medium | Input/SQL | `routers/competency.py:172,267` | Raw SQL via `text(f"... IN ({placeholders})")` — f-string interpolation. Placeholders appear generated/bound, but pattern is fragile; any future interpolation of user input = injection. `reports.py` uses bound params (Pass). | Fail (risk) / Pass (current) |
| F8 | Medium | Exports | `routers/reports.py` | CSV/XLSX exports write DB values; no evidence of formula-injection sanitisation (`=`,`+`,`-`,`@` prefixes). | Not checked |
| F9 | Low | CORS | `app/main.py` | CORS origins env-configurable, defaults localhost only — Pass for local; must be locked down for deployment. | Pass (local) |
| F10 | Low | Uploads | `routers/evidence.py` | Type/size/magic-byte checks present; filename handling and path-traversal on download should be re-verified. | Pass (mostly) |
| F11 | Low | Errors/logs | `app/main.py`, routers | Global error handlers? Stack traces could leak via 500s in debug; uvicorn default hides them, but verify no `detail=str(e)` leaks internals. | Not checked |
| F12 | Low | Data | `routers/courses.py` | Course fees hidden from non-admin (`detail.fees=None`) — Pass. Audit log coverage across role/credit/assignment changes is partial (asset logs exist; verify credit ledger + role changes are audited). | Partial |
| F13 | Info | Dependencies | `frontend/package.json`, `backend/requirements.txt` | `npm audit` earlier suggested vulnerabilities (`npm audit fix --force` prompt); backend deps not audited. No lockfile review done. | Not checked |
| F14 | Info | DB | MySQL `sgs_database` | App likely uses full-privilege DB user (root in `.env` during dev). Least-privilege not configured. | Not checked |
| F15 | Info | Tests | repo-wide | Zero automated tests → role-by-route matrix, IDOR checks, and credit-duplication tests cannot be executed. All access-control conclusions are code-review only. | Fail (coverage) |

## Passes confirmed in code review

- Route-level auth deps pervasive (142 usages); admin-only endpoints use `require_admin`.
- Evidence download enforces ownership/admin check.
- Login error messages are generic (no user enumeration via message).
- Upload validation: extension + MIME + magic bytes + 1MB cap.
- `.env` and `backend/uploads/` excluded via new `.gitignore`; no secrets committed.
- Audit logging exists for auth events (powers `/admin/security` login history).

## Not checked (explicit)

- Every one of the 152 endpoints for IDOR/role matrix (needs automated tests or manual sweep).
- Refresh-token rotation/revocation, MFA enforcement at login, password policy.
- CSV formula injection, SSRF (no outbound fetch endpoints found — likely N/A), XSS in frontend (`dangerouslySetInnerHTML` not audited).
- Dependency CVEs (npm/pip audit), DB privilege scoping, HTTPS/header config for deployment.
- Race conditions / duplicate-credit idempotency under concurrent requests.

## Recommended fix order (for Phase 4, pending approval)

1. **F1** — fail-fast on missing `JWT_SECRET` in non-dev; remove default.
2. **F2** — verify & strip privileged fields from self-service update schemas.
3. **F3** — persistent/rate-limit store (DB table) + IP+email keying.
4. **F8** — prefix-sanitize export cells.
5. **F15** — add authz test harness before further feature work.

---

# Phase 4/5 Results (2026-12-24, branch `security-audit`)

## Fixed & verified by tests (26 passing, `backend/tests/`)

| Finding | Fix | Commit |
|---|---|---|
| F1 JWT secret | Fail-fast on missing/default/<32-char secret; `JWT_ALLOW_INSECURE=1` dev escape hatch | `7849faa` |
| F3 lockout | Persistent `login_attempts` table; per-email (10) + per-IP (30) limits in 15-min window; `X-Forwarded-For` trusted only with `TRUST_PROXY_HEADERS=1`; 30-day retention cleanup; MFA attempts limited (`MFA_MAX_ATTEMPTS=5`) | `d82d991` |
| F4 password policy | ≥10 chars, common-password blocklist, no email-name reuse — enforced on signup + admin user create | `b7c4a28` |
| F8 export injection | `'` prefix on `= + - @ \t \r` leading cells in CSV+XLSX | `80108df` |
| F11 error leaks | `detail=str(e)` → generic "Invalid request" in 5 routers | `3d1151f` |

Migration `backend/migrations/001_login_attempts.{up,down}.sql` verified on a scratch schema (up→exists, down→dropped) then applied to `sgs_database`. DB backed up to `backups/` first (35 tables).

## Verified safe (no fix needed)

- **F2** privilege escalation — admin-gated, self-deactivation blocked, cross-user 403 (tests)
- **F5** refresh-token revocation + reuse detection (test: revoked → 401)
- **F6** MFA pending-token flow enforced (tests)
- **IDOR** evidence file download: owner/manager/admin only (tests: 403 cross-user, 404 owner+missing file)
- **Role scoping** `GET /api/users`: admin=all, manager=team+self, employee=self (tests)

## F12 — audit-log gaps (proposal, awaiting approval)

`log_audit_action` exists in: auth(8), assignments(6), evidence(5), knowledge(5), courses(4), users(4), admin(3). **Missing entirely:** `credits.py` (credit awards/adjustments — highest risk), `bulk.py` (mass user import), `assets.py` (has separate `asset_logs` — OK), `pathways.py`, `competency.py`, `skill_catalog.py`, `departments.py`, `notifications.py`. Proposed fix: add `log_audit_action` calls to credit-award, bulk-import, pathway, competency-matrix and skill-catalog mutations (~15 call sites, no schema change needed — `audit_logs` table exists). **No migration required.**

## F13 — dependency audit results

- `npm audit`: **9 vulns (1 critical, 5 high)** — `zod` via `@tanstack/router-generator/plugin`; fix needs `--force` (breaking, zod 4.x) → review before upgrading.
- `pip-audit`: **12 vulns in 4 packages** — `ecdsa 0.19.2`, `pillow 13.0.0`, `python-jose 3.5.0` (no fix released — consider PyJWT/joserfc), `pip` itself (upgrade ≥26.2). **Awaiting approval for upgrades.**

## Routes tested vs not tested

**Tested (26 tests):** `/api/auth/login`, `/api/auth/signup`(schema), `/api/auth/mfa/verify`, `/api/auth/refresh`, `/api/auth/me`, `/api/users` GET+POST+PATCH, `/api/evidence/{id}/file`.

**Not tested (remaining ~140 ops):** all of `courses`, `assignments` writes, `credits` ledger/targets, `reports` exports, `admin` (audit/users/targets/badges/security), `bulk` import, `org-chart`, `departments`, `skill-catalog`, `pathways`, `competency`, `knowledge`, `notifications`, `assets`, `email-logs`. Next priority: `POST /credits/award`, `PATCH /assignments/{id}`, `POST /bulk/import`, `DELETE` routes.

## Deployment checklist

See `docs/deployment-checklist.md` (F9 CORS/proxy, F14 DB least-privilege, secrets rotation, F13 dep upgrades).
