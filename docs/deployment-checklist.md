# Deployment Checklist — SGS

Items deferred from the security audit that must be handled at deploy time.

## F9 — CORS / network exposure

- [ ] Set `CORS_ORIGINS` (or equivalent env) to the exact production frontend origin(s) — never `*`.
- [ ] Serve the API over HTTPS only; terminate TLS at the reverse proxy.
- [ ] Set `TRUST_PROXY_HEADERS=1` **only** when behind your own proxy, and configure it to overwrite (not append) `X-Forwarded-For`, otherwise clients can spoof IPs and bypass the F3 rate limits.
- [ ] Security headers: HSTS, `X-Content-Type-Options: nosniff`, `X-Frame-Options`/`frame-ancestors`, CSP for the SPA.
- [ ] Uvicorn `--proxy-headers` + `--forwarded-allow-ips` restricted to the proxy IP.

## F14 — Database least privilege

- [ ] Create a dedicated MySQL app user with only the privileges the app needs (SELECT/INSERT/UPDATE/DELETE on `sgs_database.*`); **no** DROP/GRANT/FILE/SUPER.
- [ ] Never run the app as `root`; update `MYSQL_USER`/`MYSQL_PASSWORD` in production `.env`.
- [ ] Enable MySQL audit log or general log for credential/access auditing.
- [ ] Backups encrypted at rest; test restores quarterly.

## Secrets & accounts

- [ ] Set a strong `JWT_SECRET` (≥32 chars, random) — invalidates all sessions, so schedule it.
- [ ] Remove `JWT_ALLOW_INSECURE=1` from production env.
- [ ] Rotate the `kavya@kambaa.in` password — it is currently the weak known value set during local setup.
- [ ] Disable or remove demo/test accounts (`admin@demo-sgs.com`, `test.admin@kambaa.in`) if present in production data.
- [ ] Review `sgs_database.sql` dump — it contains personal data (emails, names); do not commit to public repos.

## F13 — Dependency hygiene (run before release)

- `npm audit` → 9 vulnerabilities (1 critical, 5 high) — mostly `zod` via `@tanstack/router-*`; `npm audit fix --force` is a **breaking** upgrade — review changelog first.
- `pip-audit` → 12 vulnerabilities: `ecdsa 0.19.2`, `pillow 13.0.0`, `python-jose 3.5.0` (no fix version listed — consider `joserfc` or PyJWT), and `pip` itself (upgrade pip ≥26.2). **Ask before major upgrades.**

## Other

- [ ] Apply `backend/migrations/001_login_attempts.up.sql` to production DB (rollback: `.down.sql`). Already applied locally.
- [ ] Run `pytest backend/tests` in CI; currently 20 tests.
- [ ] Frontend lint has ~2,900 pre-existing prettier/CRLF errors — schedule a one-time `prettier --write` cleanup separately.
