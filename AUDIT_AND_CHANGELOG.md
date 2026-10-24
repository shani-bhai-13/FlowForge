# FlowForge post-deployment update

## Changes
- Recent activity popover is viewport-fixed on mobile, narrower, height-limited, and horizontally centered with safe side margins to prevent clipping.
- Simplified the compact header by removing the duplicate theme toggle (theme remains available in Settings) and keyboard shortcut icon on small screens.
- Replaced the always-visible sign-out control with an avatar menu containing My account and Log out.
- Added `/account` with editable display name and profile image; image is resized/compressed and reflected in the header after saving.
- Registration now sends a six-digit email OTP and requires verification before creating the account. Successful verification explicitly asks the user to sign in rather than automatically signing them in.
- Added password strength feedback during registration and user-friendly API errors without an always-visible API connection status label.
- Added OTP expiry/attempt limits and server-side profile validation.

## Deployment requirement
Set `RESEND_API_KEY` and `EMAIL_FROM` in the backend hosting environment. The sender domain must be verified with Resend. See `DEPLOYMENT.md`. These are backend-only secrets/settings.

## Verification performed
- Frontend unit tests: 34 passed.
- Backend unit tests: 25 passed.
- Backend JavaScript syntax/lint checks passed.
- A production frontend build could not be verified in this sandbox because the uploaded `node_modules` is incomplete (Vite/Rolldown native optional binding is missing). Run `npm install` then `npm run verify` in a clean environment before deploying.
