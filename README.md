# Horizon Private Control Centre

This Vercel project serves the Horizon dashboard as a **static website**. The homepage no longer depends on the Render service being awake.

## Request architecture

- Vercel serves `index.html`, `robots.txt`, and static assets directly.
- Only `/api/*` is reverse-proxied to the private Horizon Creator V1 backend.
- The browser uses a same-origin session cookie. The login overlay retries the backend while a Render Free instance wakes.
- No model-provider inference endpoint is called by the Source Intelligence page.

## Intelligence direction

Horizon is being built around inspectable open-source implementations and locally loaded pretrained weights. Source repositories, model code, model weights, tokenizers, datasets and runtime dependencies are distinct assets and are tracked separately.

The selected Odysseus source is AGPL-3.0-or-later. Any actual adapted code must retain required notices and satisfy the licence's source-availability terms for network users. Model weight rights are reviewed against the exact release's model card/weight licence.

## Hosting note

Render Free Web Services sleep after 15 minutes without inbound traffic. The first API request can take around one minute to wake. The static Vercel homepage remains available during this period. Render Free storage is ephemeral, so persistent credentials, history, checkpoints and model weights still require durable storage before being treated as safe long-term data.
