# Solusiku Mobile API

API spec: [OpenAPI YAML](openapi/mobile-api.yaml). Swagger UI: `/api-docs` (interactive “Try it out” is disabled outside development). API version: `1.0.0`.

## Relationship and scope

Flutter uses Firebase Authentication for mobile sign-in. Next.js verifies Firebase ID tokens, maps the Firebase UID to the existing Solusiku `User`, applies role/ownership checks and accesses the same Prisma/Neon PostgreSQL source of truth as the web app. The web app continues using its existing cookie/JWT authentication; mobile does not receive a password API. Never ship `DATABASE_URL`, Firebase Admin credentials, or server secrets in a Flutter app.

Public catalogue GETs return filtered public data without tokens. Private routes require `Authorization: Bearer <Firebase ID Token>`. Existing Solusiku accounts must first be linked while signed in through the web session. Linking does not use email matching.

## Configuration

Set server-side environment variables (never `NEXT_PUBLIC_`):

```dotenv
FIREBASE_PROJECT_ID=your-firebase-project-id
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-...@your-firebase-project.iam.gserviceaccount.com
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
```

Use a restricted service account, secret manager, rotation and separate dev/prod Firebase projects. Existing `DATABASE_URL` remains a server-only Neon connection. Apply schema migration before deploy:

```bash
npx prisma migrate dev --name mobile_firebase_accounts_and_devices
npx prisma generate
```

Migration creates `FirebaseAccount` and `MobileDevice`; it does not replace or create another database.

## Base URL

- Local host: `http://localhost:3000`
- Android emulator: `http://10.0.2.2:3000` (only if host setup permits)
- Physical device: reachable development server or HTTPS tunnel
- Production: configured HTTPS origin; use per-environment configuration, never hardcode local URLs.

## Authentication and account linking

Flutter signs in with Firebase and calls `getIdToken()`. Send it in the Authorization header. Expired tokens must be refreshed by Firebase SDK and retried once after a 401. A verified but unlinked Firebase account receives `403 ACCOUNT_NOT_LINKED`.

`POST /api/v1/mobile/auth/link` is intentionally different: call it from an authenticated Solusiku web session, send `{ "idToken": "<Firebase ID token>" }`, and retain the existing web cookie. Backend verifies token and atomically enforces unique Firebase UID and Solusiku user mapping. Do not accept UID, role, or user ID in the body. A new mobile-only account enrollment flow is not implemented; account linking requires an existing web account.

## Endpoint reference

All monetary values are integer IDR. Timestamps are ISO 8601. Standard success envelope: `{ "success": true, "data": ... }`; paginated endpoints use `{ "success": true, "data": [], "meta": { "page": 1, "limit": 12, "total": 0, "totalPages": 0, "hasNextPage": false } }`.

| Method | Path | Auth / role | Purpose |
|---|---|---|---|
| POST | `/api/v1/mobile/auth/link` | Existing web session + Firebase token | Link authenticated web user; no email-based linking |
| GET | `/api/v1/mobile/me` | Firebase / linked user | Private profile DTO |
| PATCH | `/api/v1/mobile/me` | Firebase / linked user | Update name, avatar URL, city, bio, own role's title/business name |
| GET | `/api/v1/mobile/projects` | Public | Paginated public browse; `q`, `category`, `status` (OPEN/IN_PROGRESS/COMPLETED), `minBudget`, `maxBudget`, `sort` (newest/budget-asc/budget-desc), `page`, `limit` |
| GET | `/api/v1/mobile/projects/{id}` | Public | Public project detail; hides drafts/cancelled |
| POST | `/api/v1/mobile/projects` | CLIENT | Create OPEN project using existing Zod project schema |
| GET | `/api/v1/mobile/me/projects` | Firebase / CLIENT | Own project list |
| GET | `/api/v1/mobile/talents` | Public | Paginated talent search; `q`, `category`, `skill`, `location`, `availability`, `minRating`, `minRate`, `maxRate`, `minExperience`, `page`, `limit` |
| GET | `/api/v1/mobile/talents/{id}` | Public | Public talent DTO and portfolio summary |
| GET | `/api/v1/mobile/businesses` | Public | Directory; `q`, `industry`, `location`, `page`, `limit` |
| GET | `/api/v1/mobile/businesses/{id}` | Public | Business detail and public project count |
| GET | `/api/v1/mobile/services` | Public | Active service search; `q`, `category`, `page`, `limit` |
| GET | `/api/v1/mobile/services/{id}` | Public | Active service by ID or slug |
| GET | `/api/v1/mobile/me/portfolio` | Firebase / TALENT | List own portfolio metadata |
| POST | `/api/v1/mobile/me/portfolio` | Firebase / TALENT | Add metadata; Firebase Storage path required |
| DELETE | `/api/v1/mobile/me/portfolio/{id}` | Firebase / TALENT | Delete own portfolio metadata |
| GET | `/api/v1/mobile/notifications` | Firebase / linked user | Own notifications; `page`, `limit` |
| PATCH | `/api/v1/mobile/notifications/{id}/read` | Firebase / linked user | Mark own notification read |
| POST | `/api/v1/mobile/devices` | Firebase / linked user | Register device ID, FCM token, platform |
| GET | `/api/v1/mobile/devices` | Firebase / linked user | List own devices without token values |
| DELETE | `/api/v1/mobile/devices/{id}` | Firebase / linked user | Delete own device |
| GET | `/api/v1/mobile/me/proposals` | Firebase / TALENT or CLIENT | Talent's own proposals or proposals for client's projects |
| POST | `/api/v1/mobile/projects/{id}/proposals` | Firebase / TALENT | Submit proposal to OPEN project; duplicate returns 409 |
| GET | `/api/v1/mobile/projects/{id}/proposals` | Firebase / owning CLIENT | View proposals for owned project |
| GET | `/api/v1/mobile/projects/{id}/milestones` | Firebase / project participant | Read milestones only for project participant |

PATCH project is not implemented. Portfolio Firebase object metadata verification is incomplete. FCM send/push delivery is not implemented. Device token is currently stored as a SHA-256 digest, which protects it but cannot be used by Firebase to send push messages; before enabling delivery, replace this with an encrypted token vault (or Firebase-managed secure storage) and implement server-side sends. Rate limiting is not configured yet; add a shared Redis-backed or hosting platform limiter before production. Do not mistake an in-memory per-instance limit for a distributed production limiter.

## Request examples

Public project search:

```http
GET /api/v1/mobile/projects?page=1&limit=12&category=Web%20Development&sort=newest
```

Create project as CLIENT:

```http
POST /api/v1/mobile/projects
Authorization: Bearer <Firebase ID Token>
Content-Type: application/json

{"title":"Website Katalog Produk UMKM","description":"Membutuhkan website katalog produk yang responsif dan mudah dikelola oleh staf UMKM.","category":"Web Development","budgetMin":3000000,"budgetMax":5000000,"complexityLevel":"INTERMEDIATE","estimatedDuration":"2-4 Minggu"}
```

Example response:

```json
{"success":true,"data":{"id":"<database-id>","title":"Website Katalog Produk UMKM","budgetMin":3000000,"budgetMax":5000000,"status":"OPEN","createdAt":"2026-11-13T10:00:00.000Z"}}
```

Proposal:

```http
POST /api/v1/mobile/projects/{id}/proposals
Authorization: Bearer <Firebase ID Token>
Content-Type: application/json

{"coverLetter":"Saya berpengalaman membangun katalog responsif dan dapat mengelola kebutuhan ini sesuai ruang lingkup.","proposedBudget":4000000,"proposedDuration":"14 Hari"}
```

## Errors and Flutter behavior

| HTTP | Code | Behavior |
|---|---|---|
| 400 | `VALIDATION_ERROR` | Fix invalid query/body; do not retry unchanged |
| 401 | `UNAUTHORIZED`, `INVALID_TOKEN` | Refresh Firebase token and retry once; then sign in again |
| 403 | `FORBIDDEN`, `ACCOUNT_NOT_LINKED`, `ACCOUNT_DISABLED` | Show access/link guidance; do not retry |
| 404 | `NOT_FOUND` | Remove stale item / show unavailable state |
| 409 | `CONFLICT`, `ACCOUNT_ALREADY_LINKED` | Explain conflict, avoid blind retries |
| 429 | `RATE_LIMITED` | Retry with exponential backoff and `Retry-After` if provided; limiter rollout pending |
| 500 | `INTERNAL_ERROR` | Show generic error, safe retry with backoff; server logs are private |

Validation responses currently return 400. Some planned status codes (422/429) are not emitted yet. Never display server stack traces or send secrets in bug reports.

## Pagination

Default page 1, limit 12, maximum limit 50. Server queries `skip`/`take` and count; do not download all records to paginate locally. Append pages while `meta.hasNextPage` is true. Reset on filters/sort changes. Empty result has `totalPages: 0`, `hasNextPage: false`.

## Firebase Storage portfolio files

Flutter uploads directly to Firebase Storage, then submits metadata including `storagePath`, never an arbitrary download URL. Current endpoint checks path prefix `users/{firebaseUid}/portfolio/`, MIME allowlist and claimed size, but it does not yet verify object ownership, content type, object size, or Storage metadata against Firebase. Treat this as pre-production and do not rely on client-provided file metadata until server-side Firebase Storage Admin checks are added. Portfolio records currently use the existing Prisma `Portfolio` model; schema lacks dedicated file metadata columns.

## FCM devices

Register `{ "deviceId": "stable-install-id", "fcmToken": "...", "platform": "ANDROID" }` after authentication. The API never returns token values and allows deletion only by the owner. Token hashing means push sending is not yet supported. Planned navigation payloads should carry only a route/resource ID (for example `{ "type": "PROJECT", "id": "..." }`), then fetch authorized data from the API. Do not put private project, proposal, or payment details in notification payloads.

## Flutter Dio example

Configure `baseUrl` by build environment. Do not bake local origins into release builds.

```dart
final token = await FirebaseAuth.instance.currentUser?.getIdToken();
if (token == null) throw StateError('Sign-in required');

final dio = Dio(BaseOptions(baseUrl: apiBaseUrl));
final response = await dio.get(
  '/api/v1/mobile/projects',
  queryParameters: {'page': 1, 'limit': 12},
  options: Options(headers: {'Authorization': 'Bearer $token'}),
);
```

Use `http://10.0.2.2:3000` on Android emulator where host networking permits. For physical devices use reachable LAN address/HTTPS tunnel. Production must use HTTPS.

## Planned integration boundaries

Not yet implemented: project PATCH, additional milestone mutations/workspace, messaging, reviews/ratings, payments/earnings/disputes, and AI brief/talent matching/CV/proposal assistant endpoints. These should use versioned route groups and server-side existing domain services; never expose payment gateway credentials or call AI/payment providers directly from Flutter.

## Project summary: implemented and planned

Implemented in the current branch: Firebase ID token verification/account linking, profile read/update, projects browse/detail/create/update/own list, talent and business listings/details, services list/details, portfolio metadata CRUD, notifications read/list, device registration/list/delete, proposals list/create/owner-only browse, participant milestones read, contracts/workspace list, reviews list/create. OpenAPI paths are reconciled in `docs/openapi/mobile-api.yaml`.

Planned boundaries only: AI endpoints, messaging, milestone write operations, payment/earnings/dispute operations, CV tools, FCM delivery. Do not call privileged service providers directly from Flutter.
## Security and verification

- Build compiles and Next.js route type generation succeeds before its post-build security fatal warning; Next.js 16.4.0 is currently flagged with critical advisories. Upgrade recommendation from Next build: `next upgrade --agent=security --internal-nudge-id=c759f37c-861d-4c3a-9367-94e562000d10`.
- Repository-wide lint has pre-existing failures across legacy files; it is not a clean baseline. Mobile routes are included in the type/build check.
- Playwright API integration tests are in `tests/mobile-api.spec.ts`; they require the app server running. No live Firebase/database fixtures were available here, so signed-in role/object-ownership tests need isolated test credentials/database and are not claimed as passed.
