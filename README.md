# AEGIXON website

Marketing site for AEGIXON's software development studio, with a secure client intake form.

**Securing Intelligence. Protecting Tomorrow.**

## What's inside

| Path | What it is |
| --- | --- |
| `index.html` | Landing page: hero, services, security, process, contact |
| `admin.html` | Private enquiry console (owner only) and key generator |
| `src/halo.js` | Particle halo hero animation (Canvas 2D) |
| `src/crypto.js` | Browser end-to-end encryption (RSA-OAEP-4096 + AES-256-GCM) |
| `src/firebase.js` | Google sign-in and Firestore access |
| `src/config.js` | Firebase web config and your public key |
| `firestore.rules` | Database access rules (create-only for clients, read for owner) |
| `public/brand/` | Logo files: emblem, horizontal lockups, favicon, social card |
| `.github/workflows/deploy.yml` | Build, audit, secret scan and deploy to GitHub Pages |

## Security model

- **Transport:** HTTPS only (GitHub Pages), `upgrade-insecure-requests`.
- **Content Security Policy:** injected at build time, `'self'` only plus the Google/Firebase hosts sign-in needs. No inline scripts, no third-party trackers or font CDNs.
- **Identity:** clients sign in with Google (verified email required). Session ends when the tab closes.
- **End-to-end encryption:** the form is encrypted in the client's browser with a one-time AES-256-GCM key, which is wrapped with the owner's RSA-OAEP-4096 public key and bound to the sender's user id. Firebase only ever stores ciphertext. Only the owner's private key, kept offline, can decrypt.
- **Database rules:** clients can only create, never read or edit; one enquiry per user per 10 minutes; strict field and size checks. Only the owner account can read or delete.
- **Rendering:** decrypted data is written with `textContent` only, so stored input cannot run as script.
- **CI:** `npm audit` and a private-key scan run before every deploy.

## Develop

```bash
npm install
npm run dev      # local dev server
npm run build    # production build into dist/
```

To switch on the form, follow [SETUP.md](SETUP.md).

## Brand

Logo files live in `public/brand/`. Colours: background `#05070C`, silver `#C3CBD8`, electric blue `#2F7BFF`, steel blue `#6F8FC8`. Type: Sora (display) and JetBrains Mono (labels).
