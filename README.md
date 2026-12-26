# Horizon Private Control Centre

This repository now hosts the web entry point for Horizon Model Lab.

## Architecture

- The Vercel project is the public web origin.
- `vercel.json` reverse-rewrites the root page and `/api/*` to the protected Horizon Creator V1 service.
- The browser talks to a same-origin API path. Provider credentials are submitted to the backend and are never stored in this repository or browser storage.
- The backend owns authentication, model routing, chat history, agent jobs, evaluation and quota enforcement.

## Access

The workspace requires the private Horizon access password. Keep provider keys and the storage encryption secret out of GitHub. The backend uses HTTPS-only, HttpOnly, SameSite session cookies and a configured Vercel-origin allowlist.

## Free-first behaviour

The model comparison workspace only offers live provider catalogue entries that are explicitly marked free or have explicit zero input and output pricing. Unknown and paid prices are rejected. The backend's quota ledger remains active.

The site does not train model weights in this first version. It compares independent model outputs and records evaluation evidence.

## Operational limitation

The connected Render service currently uses its free service tier. Its local SQLite database and workspace are not guaranteed to survive service replacement, redeployment, or ephemeral filesystem reset. Do not treat this deployment as durable long-term storage for irreplaceable personal data until persistent storage is connected and verified.
