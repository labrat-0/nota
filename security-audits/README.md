# Security Audits

Logged security reviews of Nota. Open the HTML files in a browser.

| Date | Report | Summary |
|------|--------|---------|
| 2026-05-22 | [01 — Initial audit](2026-05-22-01-initial-audit.html) | OWASP Top 10 review. 4 High, 4 Medium, 4 Low/Info; 4 verified-OK. |
| 2026-05-22 | [02 — Remediation status](2026-05-22-02-remediation-status.html) | 9/11 fixed (all High). #5 (OAuth scope) and #7 (cookie session) remain — includes a resume prompt for future work. |

## Open items

- **#5** — narrow GitHub OAuth scope (`repo` → GitHub App, single repo).
- **#7** — move session JWT from `localStorage` to an httpOnly cookie.

The remediation-status report's "Resume prompt" section has a ready-to-paste
prompt for picking these up in a future session.
