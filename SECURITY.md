# Security Policy — Swachh Bharat Quest

## Architecture & Data Protection
- **No Repository Secrets:** `.env`, `.env.local`, and `.env.*.local` are gitignored via `.gitignore`. Only placeholder examples exist in `.env.example`.
- **Authentication:** Production accounts use **Firebase Authentication** (salted scrypt handled by Firebase servers). Offline preview fallback uses Web Crypto **PBKDF2-SHA256 (`120,000` rounds)** with random 16-byte salts, constant-time comparison, and 5-attempt / `30s` brute-force lockout. Zero plaintext passwords are ever stored or logged.
- **PII Isolation:** Private user fields (`fullName`, `contactEmail`) are kept inside `users/{uid}` (strictly readable only by the signed-in owner `request.auth.uid == uid`). Public leaderboards only publish anonymized `@user_id` handles and city scores.
- **Database Rules & Anti-Abuse (`firestore.rules`):**
  - Blocks bulk username enumeration (`allow list: if false` on `usernames`).
  - Requires non-anonymous registered citizen accounts to write leaderboards or batches.
  - Locks updates strictly to the caller's own permanent `cityId` and `userId`, with bounded per-sync score limits (`<= 15,000` pts / `<= 25` games) and no deletes.
- **Browser Headers (`vercel.json`):** Enforces `Content-Security-Policy` (restricting `script-src 'self'`, `object-src 'none'`, `frame-ancestors 'none'`), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, and `Permissions-Policy`.

## Threat Reporting
If you discover a security or privacy issue in Swachh Bharat Quest, please **do not** open a public issue with exploit details or user data. Report privately to the repository maintainers via GitHub Security Advisories (`Security -> Advisories`).
