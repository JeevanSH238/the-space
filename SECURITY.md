# Security policy

Report vulnerabilities privately: repository **Security → Report a vulnerability**. Please do not open public issues for security problems.

## Design
- Static site: no accounts, sessions, database or cookies, so there is no password, CSRF, RBAC or SQL surface. If a backend is ever added, use Argon2/bcrypt, `HttpOnly; Secure; SameSite=Strict` cookies, CSRF tokens, server-side authorisation on every object, and parameterised queries.
- Secrets live only in host environment variables (`.env` is git-ignored). The optional AI proxy in `worker/` holds the key, checks the exact origin, validates and caps input, and rate-limits.

## GitHub hardening checklist (Settings)
- [ ] Code security: enable Dependency graph, Dependabot alerts, Dependabot security updates
- [ ] Code security: enable Secret scanning and Push protection
- [ ] Code security: enable Code scanning (CodeQL runs from `.github/workflows/security.yml`)
- [ ] Code security: enable Private vulnerability reporting
- [ ] Branches: protect `main` (pull request required, status check `tests` required, no force pushes)
- [ ] Account: passkey or 2FA on, sign commits if possible
- [ ] Pages: Enforce HTTPS on
- [ ] Replace `YOUR-USERNAME` in `.github/CODEOWNERS` and `.well-known/security.txt`
- [ ] If a key was ever committed, revoke it first, then clean history
