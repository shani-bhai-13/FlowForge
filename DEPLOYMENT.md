# Deployment notes

## Frontend

Deploy the Vite app to Vercel, Netlify or another static host. Use Node.js 22 for the build, run `npm ci`, then `npm run build`; publish the `dist/` directory. Configure `VITE_API_URL` to the deployed API base URL ending in `/api` (for example, `https://api.example.com/api`). This value is public browser configuration, not a secret.

## API

Deploy the `server/` directory to Render, Railway, Fly.io or another Node.js host. Use Node.js 22, run `npm install`, and start with `npm start`. Configure:

- `MONGODB_URI` — a production MongoDB connection string.
- `JWT_SECRET` — a unique random secret of at least 32 characters.
- `NODE_ENV=production`.
- `PORT` — the port assigned by the host, if required.
- `CLIENT_ORIGIN` — the exact deployed frontend origin, including scheme. Comma-separate multiple trusted origins only when necessary.

## Pre-launch checklist

- [ ] Verify frontend registration, login, workspace reads/writes and sign-out against the deployed API.
- [ ] Confirm the API rejects requests from untrusted browser origins.
- [ ] Confirm no server secret is included in frontend `VITE_*` variables or committed files.
- [ ] Enable MongoDB backups and restrict database network access.
- [ ] Configure HTTPS, logs, uptime/error monitoring and alerts.
- [ ] Run integration and browser E2E tests against a staging environment.
- [ ] Test expired tokens, malformed payloads, oversized payloads and account-to-account data isolation.
- [ ] Review the app's localStorage bearer-token trade-off and add session revocation/concurrency handling appropriate to the risk level.

## Shutdown behavior

The API handles `SIGTERM` and `SIGINT` by closing its HTTP listener and then disconnecting from MongoDB. Keep the deployment platform's graceful-stop window at 10 seconds or longer. If the platform sends a hard kill before this window expires, in-flight requests may still be interrupted.

## Email verification (registration OTP)

New registrations now require a six-digit email code before the account is created. Configure the backend environment variables below on the server host (do not put them in the Vite/frontend environment):

- `RESEND_API_KEY`: API key from your Resend account.
- `EMAIL_FROM`: sender address on a domain verified in Resend, for example `FlowForge <verify@your-verified-domain.com>`.

The code expires after 10 minutes and allows at most five incorrect attempts. The pending verification record is stored in MongoDB. If these email settings are missing or invalid, registration returns a clear configuration/send error rather than silently creating an unverified account.

## Profile image

The account page compresses profile photos in the browser before sending them to the API. User profile images are stored with the MongoDB user record; ensure your MongoDB deployment and backup policy cover user documents.
