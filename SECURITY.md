# Security policy

## Reporting a vulnerability

Please do not report exploitable vulnerabilities in public issues. Use GitHub's **Report a vulnerability** option in the repository's Security tab to contact the maintainers privately.

Include the affected component, impact, and steps to reproduce. Do not include real customer data, credentials, or other secrets in the report.

## Handling secrets

- Keep `server/.env` private and never commit database credentials or production JWT secrets.
- Rotate any credential that is accidentally exposed.
- Use a unique, long random `JWT_SECRET` outside local development.
