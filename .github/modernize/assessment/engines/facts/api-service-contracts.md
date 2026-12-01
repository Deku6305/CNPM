# API & Service Communication Contracts

Backend exposes a JSON REST API under `/api`. Public content, ordering, chat, and
map-route endpoints are unauthenticated; staff and admin endpoints require a
JWT bearer token. The application uses synchronous HTTP calls and PostgreSQL,
with no message broker or inter-service HTTP calls configured.

> **Postman base URL:** `http://localhost:3001/api`
>
> **Important:** The running entrypoint is `backend/src/index.js`, so use `/api`
> paths below. The `/api/v1` paths mentioned in the older backend README are not
> mounted by the current server.

## Service Catalog

| Service | Port | Category | Purpose |
|---|---:|---|---|
| Linh Ung API | 3001 | API Layer / Business | Express REST API for public content, accounts, orders, staff operations and administration |
| PostgreSQL | 5432 | Infrastructure | Stores accounts, POIs, translations, tours, services, app sessions, listens and orders |
| Adminer | 8080 | Infrastructure | Optional database administration UI from Docker Compose |

## API Endpoints Inventory

All request and response bodies are JSON unless stated otherwise. Error responses
normally have the shape `{ "error": "message" }`.

| Service | Method | Path | Request Type | Response Type |
|---|---|---|---|---|
| API | GET | `/api/health` | None | `{ ok, db, gemini }` |
| Public | GET | `/api/languages` | None | Language array |
| Public | POST | `/api/sessions/heartbeat` | Body: `deviceId`, optional `lang`, `platform` | `{ ok: true }` |
| Public | GET | `/api/pois?lang=vi` | Query: optional `lang` | POI summary array |
| Public | GET | `/api/pois/:id/narration?lang=en` | Path `id`, optional query `lang` | Narration object, optional generated audio URL |
| Public | POST | `/api/pois/:id/listen` | Path `id`; body: optional `lang`, `deviceId`, `source` | `{ ok: true }` |
| Public | GET | `/api/tours?lang=vi` | Query: optional `lang` | Tour array with stops |
| Public | GET | `/api/services?lang=vi` | Query: optional `lang` | `{ services, bankInfo }` |
| Public | POST | `/api/orders` | Body: `serviceCode`, `quantity`, `customerName`, `phone`; optional device/date/note | `201 { order, bankInfo }` |
| Public | GET | `/api/orders?deviceId=...&lang=vi` | Query: `deviceId`, optional `lang` | Order array |
| Public | POST | `/api/chat` | Body: `message`, optional `history`, `lang` | `{ reply }` |
| Public | GET | `/api/route?points=lat,lng;lat,lng` | Query: at least two coordinate pairs | `{ provider, distance, duration, coordinates }` |
| Auth | POST | `/api/auth/login` | Body: `email`, `password` | `{ token, user }` |
| Auth | GET | `/api/auth/me` | Bearer JWT; role `admin` or `staff` | `{ user }` |
| Accounts | POST | `/api/accounts` | Bearer admin; account body | `201` account object |
| Accounts | GET | `/api/accounts` | Bearer admin | Account array |
| Accounts | GET | `/api/accounts/email/:email` | Bearer admin | Account object or null |
| Accounts | GET | `/api/accounts/:id` | Bearer admin | Account object or null |
| Accounts | PUT | `/api/accounts/:id` | Bearer admin; changed account fields | Account object or null |
| Accounts | DELETE | `/api/accounts/:id` | Bearer admin | Deleted account object or null |
| Staff | GET | `/api/staff/orders?status=pending` | Bearer staff/admin; optional status | Order array |
| Staff | POST | `/api/staff/orders/:id/confirm-payment` | Bearer staff/admin; path `id` | `{ ok: true, order }` |
| Staff | POST | `/api/staff/checkin` | Bearer staff/admin; body `code` | `{ result, order? }` |
| Admin | GET | `/api/admin/listens` | Bearer admin | Listen records |
| Admin | GET | `/api/admin/pois` | Bearer admin | POI array |
| Admin | POST | `/api/admin/pois` | Bearer admin; POI plus `translations` | `201` POI object |
| Admin | DELETE | `/api/admin/pois/:id` | Bearer admin; path `id` | Deleted POI or `404` |
| API | GET | `/audio/:filename` | Static file name | Audio file, when generated or present |

### Common status codes

| Status | Meaning |
|---:|---|
| 200 | Successful request |
| 201 | Resource created |
| 400 | Invalid input or service/database error |
| 401 | Missing, invalid, or expired JWT; invalid login credentials |
| 403 | Valid JWT without the required role |
| 404 | Requested narration/service/POI does not exist |
| 409 | Order cannot transition to the requested state |
| 503 | Chatbot requested while `GEMINI_API_KEY` is not configured |

### Postman environment

Create these variables:

```text
baseUrl = http://localhost:3001/api
token   = <set from Login response>
poiId   = 1
orderId = 1
```

For protected requests, add:

```text
Authorization: Bearer {{token}}
Content-Type: application/json
```

For the Login request, a Postman **Tests** script can persist the token:

```javascript
const body = pm.response.json();
if (body.token) pm.environment.set("token", body.token);
```

### Request examples

#### Login

> **Current code note:** `authController` calls `accountsService.authenticate`,
> but that function is not exported by the current `accountsService.js`. Until
> it is restored/implemented, this request will return `400` instead of a token.

```http
POST {{baseUrl}}/auth/login
Content-Type: application/json
```

```json
{
  "email": "admin@example.com",
  "password": "your-password"
}
```

#### Register an anonymous app session

```http
POST {{baseUrl}}/sessions/heartbeat
Content-Type: application/json
```

```json
{
  "deviceId": "postman-device-001",
  "lang": "vi",
  "platform": "postman"
}
```

#### Create an order

`serviceCode` must match an active service code returned by
`GET {{baseUrl}}/services?lang=vi` (for example `LUNCH` or `ECART`).

```http
POST {{baseUrl}}/orders
Content-Type: application/json
```

```json
{
  "serviceCode": "LUNCH",
  "quantity": 2,
  "customerName": "Nguyen Van A",
  "phone": "0901234567",
  "deviceId": "postman-device-001",
  "visitDate": "2026-10-26",
  "note": "Test order"
}
```

#### Create an admin POI

`translations.vi.title` and `translations.vi.narration` are required. Supported
categories are `gate`, `statue`, `hall`, `garden`, `viewpoint`, and `other`.

```http
POST {{baseUrl}}/admin/pois
Authorization: Bearer {{token}}
Content-Type: application/json
```

```json
{
  "code": "POI_POSTMAN",
  "category": "viewpoint",
  "lat": 16.0531,
  "lng": 108.243,
  "radius": 10,
  "imageUrl": "https://example.com/poi.jpg",
  "sortOrder": 99,
  "translations": {
    "vi": {
      "title": "Điểm thử Postman",
      "short": "Mô tả ngắn",
      "narration": "Nội dung thuyết minh dùng để kiểm thử."
    },
    "en": {
      "title": "Postman test point",
      "short": "Short description",
      "narration": "Narration content for testing."
    }
  }
}
```

#### Confirm payment and check in

```http
POST {{baseUrl}}/staff/orders/{{orderId}}/confirm-payment
Authorization: Bearer {{token}}
```

```http
POST {{baseUrl}}/staff/checkin
Authorization: Bearer {{token}}
Content-Type: application/json
```

```json
{
  "code": "LU261026ABCD"
}
```

`code` accepts either the generated `order_code`, `qr_token`, or a value prefixed
with `LU:`. Results are `ok`, `not_found`, `unpaid`, `cancelled`, or
`already_used`.

## Management & Observability Endpoints

| Service | Endpoint | Custom Metrics |
|---|---|---|
| API | `GET /api/health` | Returns database timestamp and whether Gemini is configured |
| API | `GET /audio/:filename` | Static audio delivery; no metrics endpoint configured |
| Adminer | `http://localhost:8080` | Adminer UI when Docker Compose is running |

No `/metrics`, `/actuator`, `/swagger`, or OpenAPI endpoint is configured.

## DTOs & Contracts

The API currently uses plain JavaScript objects rather than dedicated DTO
classes. Public response contracts are:

- `POI summary`: `id`, `code`, `category`, `lat`, `lng`, `radius`,
  `image_url`, `title`, `short`.
- `Narration`: `poiId`, `lang`, `requestedLang`, `translated`, `title`, `short`,
  `text`, `audioUrl`.
- `Tour`: `id`, `code`, `name`, `description`, `duration`, and `stops`.
- `Service list`: `services` plus configured `bankInfo`.
- `Order`: database order fields returned by the Sequelize model.
- `Account`: account model object. Do not expose `password_hash` to clients in
  production; the current model/controller does not explicitly sanitize it.

Request bodies are mutable plain objects. JSON serialization is provided by
Express. No OpenAPI, Swagger, protobuf, GraphQL, or custom serializer is
configured.

## Communication Patterns

- **Synchronous:** Client-to-Express REST calls and Express-to-PostgreSQL
  queries. Controllers call local service and repository modules directly.
- **Asynchronous:** No queue, broker, event bus, webhook, or background worker is
  configured.
- **Resilience:** No circuit breaker, retry policy, bulkhead, or request timeout
  is configured in the application.
- **Service discovery:** None. Docker Compose supplies the PostgreSQL hostname
  `db`; the API uses `DATABASE_URL` or its local fallback.
- **Gateway:** No separate API gateway. Express is the public API boundary.
- **Authentication:** JWT signed with `JWT_SECRET` (fallback `dev-secret`) and
  valid for 12 hours. `/api/auth/me` and `/api/accounts/*` require admin or
  staff/admin respectively; staff routes accept staff or admin.
- **Authorization:** Role checks are implemented by `requireRole`. Public routes
  do not require a token.
- **Transport security:** HTTPS/TLS is not configured by this application;
  use a TLS reverse proxy for production deployment.

## Service Technology Matrix

| Service | Web | Data Access | Discovery | Gateway | Actuator | Cache | Metrics |
|---|---|---|---|---|---|---|---|
| Linh Ung API | Express 5 | `pg` queries and Sequelize models | None | Express public boundary | `/api/health` | None | None |
| PostgreSQL | PostgreSQL 16 | Native SQL | Docker service name | No | Docker healthcheck | Database indexes only | None |
| Adminer | Adminer web UI | PostgreSQL client | Docker service name | No | None | None | None |

## Service Communication Sequence

<!-- mermaid-checked: every participant uses `participant Id as "Label"`, no \n in aliases/messages/notes, every alt/opt/loop closed by end, no `:` inside any alias -->
~~~mermaid
sequenceDiagram
    participant Client as "Postman or Mobile Client"
    participant API as "Express API"
    participant Auth as "JWT Middleware"
    participant Service as "Application Service"
    participant DB as "PostgreSQL"
    participant Gemini as "Gemini API"

    Client->>API: POST /api/auth/login
    API->>Service: Authenticate email and password
    Service->>DB: Query account
    DB-->>Service: Account record
    Service-->>API: Signed JWT
    API-->>Client: 200 token and user
    Client->>API: GET /api/pois?lang=vi
    API->>Service: List localized POIs
    Service->>DB: Query POIs and translations
    DB-->>Service: POI rows
    Service-->>API: POI summaries
    API-->>Client: 200 POI array
    Client->>API: GET /api/pois/1/narration?lang=en
    API->>DB: Query requested translation
    DB-->>API: Translation or no row
    alt Translation exists
        API-->>Client: 200 narration and audio URL
    else Translation missing
        API->>Gemini: Translate narration
        Gemini-->>API: Translated narration
        API->>DB: Save generated translation
        API-->>Client: 200 translated narration
    end
    Client->>API: POST /api/admin/pois
    API->>Auth: Verify admin JWT
    Auth-->>API: Authorized user
    API->>DB: Insert POI and translations
    DB-->>API: Created POI
    API-->>Client: 201 POI
~~~
