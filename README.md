# QIMEM CINEMA · ቅመም ሲኒማ

The viewer app and protected Master Admin run on Cloudflare Workers with a dedicated D1 database.

- Viewer app at https://qimem-cinema.mickeyas2411.workers.dev
- Master Admin at https://qimem-cinema.mickeyas2411.workers.dev/admin.html
- Sign-in and registration at https://qimem-cinema.mickeyas2411.workers.dev/account

## Connected features

Better Auth provides email and password accounts with server sessions. The server checks the owner role before serving the Master Admin and every admin API. First-owner setup requires both a signed-in account and a private, single-use setup key. Its hash is configured as a Worker secret. The raw key is never committed to this repository.

Film metadata, artwork, affiliates, campaigns, orders and the activity log are stored in D1. Admin updates use version checks to prevent overwriting concurrent edits. Film artwork supports JPEG, PNG and WebP up to 256 KB. Films can be kept as drafts, announced as coming soon or published in Test Mode.

The checkout integration initializes Chapa transactions on the server and verifies the transaction reference, mode, currency, amount and success status before opening a ticket. Coupon capacity is reserved by pending orders. Failed initialization releases that capacity when failure is definitive. Network-uncertain orders stay pending for reconciliation. Affiliate commission is calculated from the discounted amount. Verification is idempotent and ticket viewing expires after the configured rental hours, measured from verified payment.

A referral ID from the viewer URL is retained for the browser session. Codes take precedence over the referral ID. There is no separate click analytics or affiliate login portal.

## Build and checks

Run `npm ci`, `npm run build` and `npm test`.

The build embeds the viewer, admin, account screen and logo in one ES module at `dist/worker.mjs`. Tests use an isolated Miniflare D1 database and a mocked Chapa provider. They do not collect money or modify the hosted database.

The source modules live in `src/`, browser files in `public/`, and immutable schema migrations in `migrations/`. `tests/generate-schema.mjs` generated the initial authentication schema for the pinned Better Auth release. It is an initial-schema development helper and must not be used to overwrite applied migration files.

Deployment configuration is recorded in `deployment.json`. Upload the built ES module with the DB binding, the APP_ORIGIN string and the listed secret bindings. Store real secret values in Cloudflare. Keep existing secret values across redeployments. Apply new migrations to the dedicated cinema database before releasing code that requires them. Never apply these migrations to another QIMEM product.

The root HTML files are links/redirects to the Worker app. GitHub Pages alone cannot run authentication, SQL or checkout APIs.

## Remaining launch dependencies

- Chapa is restricted to Test Mode. The merchant's Test Secret Key must be configured as CHAPA_SECRET_KEY before a real Chapa sandbox checkout can be exercised. Live keys are rejected.
- No paid video hosting has been activated. Admin can attach an HTTPS video or trailer URL hosted elsewhere. The player supports direct video URLs such as MP4. It does not turn a YouTube page URL into a video stream.
- Ticket authorization protects the app's playback endpoint. An external video URL can still be shared after it is disclosed to an authorized viewer. This setup does not provide DRM, signed video delivery, adaptive transcoding or screen recording prevention.
- Email verification, password recovery email, MFA, automated refunds, payout transfers and operational backup scheduling are not connected.
- Admin artwork is limited to 256 KB to keep the free setup bounded. Full movie-file upload awaits the selected video-storage service.
- The app is not ready for real paid public release until those operational and payment dependencies have been resolved and end-to-end provider tests have passed.

The existing preview Site is separate from this deployed Worker. Use the Worker URLs above for the connected app.
