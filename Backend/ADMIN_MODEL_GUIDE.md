# Admin Model and Session Guide

This document explains the complete admin system in this backend, including administrator authentication, protected admin routes, session tracking, logout behavior, dashboard information, and user/driver monitoring.

## 1. Admin model design

The admin does not use a separate MongoDB admin collection in the current implementation.

Instead, admin identity is environment-backed:

- `ADMIN_ID`
- `ADMIN_PASSWORD_HASH`
- `JWT_SECRET`

The administrator is created by comparing login input with these environment values. A successful login produces an admin object:

```json
{
  "adminId": "the-configured-admin-id",
  "role": "admin"
}
```

There is no `admin.model.js` file. This is a deliberate configuration-based implementation rather than a database-backed admin account.

**Main files:**

| File | Responsibility |
|---|---|
| `Backend/services/admin.services.js` | Authenticates the admin and provides dashboard/admin-management queries |
| `Backend/controllers/admin.controller.js` | Handles HTTP admin requests and responses |
| `Backend/routes/admin.routes.js` | Defines admin endpoints and validates login input |
| `Backend/middlewares/auth.middleware.js` | Verifies admin JWTs and active sessions |
| `Backend/models/session.model.js` | Stores login session records |
| `Backend/services/session.services.js` | Creates, validates, ends, and lists sessions |
| `Backend/models/blacklistToken.model.js` | Stores legacy logged-out JWT strings |
| `Backend/app.js` | Mounts the admin routes at `/api/admins` |
| `Backend/server.js` | Requires the admin environment variables and initializes models |

## 2. Required environment variables

### `ADMIN_ID`

- Stores the administrator login identifier.
- Compared directly with the `adminId` submitted by the client.
- Included in the JWT as `id`.
- The authentication middleware verifies that a valid admin token still matches `ADMIN_ID`.

### `ADMIN_PASSWORD_HASH`

- Stores a bcrypt hash of the administrator password.
- The server does not store or compare a plain admin password.
- Startup validates that the value looks like a bcrypt `$2a$`, `$2b$`, or `$2y$` hash.
- Login uses `bcrypt.compare()` with the plain supplied password.

Example startup requirements:

- `ADMIN_ID` must exist.
- `ADMIN_PASSWORD_HASH` must exist and match the bcrypt format.
- `JWT_SECRET` must exist.
- `DB_CONNECT` must exist.

Do not place the plain password or JWT secret in source code or documentation.

## 3. Admin login

**Endpoint:** `POST /api/admins/login`

**Route file:** `Backend/routes/admin.routes.js`

**Controller:** `Backend/controllers/admin.controller.js`

**Service:** `Backend/services/admin.services.js`

### Input

```json
{
  "adminId": "admin-id",
  "password": "admin-password"
}
```

| Input | Validation | Purpose |
|---|---|---|
| `adminId` | String, trimmed, not empty | Identifies the configured administrator |
| `password` | String, not empty, maximum 72 bytes | Is checked against `ADMIN_PASSWORD_HASH` |

### Login flow

1. Express Validator checks `adminId` and `password`.
2. Invalid input returns `400`.
3. `authenticateAdmin()` compares `adminId` with `process.env.ADMIN_ID`.
4. If the ID is invalid, the service returns `null`.
5. The supplied password is compared against `process.env.ADMIN_PASSWORD_HASH` using bcrypt.
6. If the password does not match, the service returns `null`.
7. The controller returns `401` for a bad ID or password.
8. A valid login creates a JWT and session record.

The API intentionally returns the same `401` message for a wrong ID or password:

```text
Invalid Admin ID or password
```

This avoids revealing which login field was incorrect.

## 4. Admin JWT

A successful admin login creates a signed JSON Web Token with:

```json
{
  "id": "ADMIN_ID",
  "role": "admin",
  "iat": 1234567890,
  "exp": 1234654290,
  "jti": "unique-random-session-id"
}
```

Important JWT fields:

| Field | Purpose |
|---|---|
| `id` | Stores `ADMIN_ID` for admin identity |
| `role` | Restricts the token to admin-only routes |
| `exp` | Expires the token after 24 hours |
| `jti` | Adds a random JWT ID, generated with `crypto.randomUUID()` |

The token is signed using `JWT_SECRET` and expires after 24 hours.

A successful login returns:

```json
{
  "message": "Admin login successful",
  "token": "JWT_VALUE",
  "admin": {
    "adminId": "admin-id",
    "role": "admin"
  }
}
```

## 5. Session system

**Session model:** `Backend/models/session.model.js`

**Session service:** `Backend/services/session.services.js`

The session model stores server-side login-session status separately from the JWT. This allows the backend to know when a user, driver, or admin is logged in.

### Session fields

| Field | Type | Purpose |
|---|---|---|
| `accountId` | String | Store the user/driver MongoDB ID or admin ID |
| `role` | Enum: `user`, `driver`, `admin` | Identifies the account type |
| `tokenHash` | String | Stores SHA-256 hash of the JWT instead of the raw JWT |
| `loginAt` | Date | Records login time |
| `logoutAt` | Date or `null` | Records logout time |
| `expiresAt` | Date | Matches the JWT expiration |
| `isActive` | Boolean | Shows whether the session is currently active |

The `tokenHash` field:

- Is required.
- Is unique.
- Is excluded from normal queries with `select: false`.

Hashing the JWT prevents a database copy of the readable bearer token from being stored. The session service computes SHA-256 each time it needs to find or update a session.

## 6. Creating a session

The session service `createSession(accountId, role, token)`:

1. Verifies the JWT using `JWT_SECRET`.
2. Reads the JWT `exp` value.
3. Creates a session containing:
   - `accountId`
   - `role`
   - `tokenHash`
   - `loginAt`
   - `expiresAt`
   - `isActive: true`

Sessions are created after successful login or registration for:

- Admin
- User
- Driver

For an admin, `accountId` is `ADMIN_ID`.

For a user or driver, `accountId` is the MongoDB document `_id`.

## 7. Session indexes

The session model creates:

1. A compound index for:
   - `role`
   - `accountId`
   - `isActive`
   - `expiresAt`
2. A descending index for `loginAt`, used when activity is sorted newest first.

These indexes make active-account and login-history queries faster.

## 8. Protected admin authentication

Every admin route after login uses `authMiddleware.authAdmin`.

The shared authentication middleware:

1. Reads the JWT from:
   - `Authorization: Bearer <token>`
   - or the `token` cookie
2. Returns `401` if no token exists.
3. Verifies the JWT signature and expiry.
4. Rejects the token if `decoded.role !== "admin"`.
5. Checks the legacy blacklist-token collection.
6. Checks for an active matching session.
7. Confirms `decoded.id` still equals `process.env.ADMIN_ID`.
8. Places the admin identity into `req.admin`.
9. Places the raw token into `req.token`.
10. Calls `next()` to continue to the controller.

The admin object placed on the request is:

```json
{
  "adminId": "configured-admin-id",
  "role": "admin"
}
```

## 9. Why sessions are checked

A valid JWT proves the token was signed correctly, but the server also checks the session record.

The session is active only when all conditions are true:

- The SHA-256 token hash matches.
- `accountId` matches the JWT ID.
- `role` is `admin`, `user`, or `driver`.
- `isActive` is `true`.
- `expiresAt` is later than the current time.

If the session is missing, inactive, or expired, authentication returns:

```json
{
  "message": "Session expired or logged out"
}
```

This means a bearer token alone is not enough after logout or session termination.

## 10. Admin profile

**Endpoint:** `GET /api/admins/profile`

No request body or query parameters are required.

The route is protected by `authAdmin`.

Response:

```json
{
  "message": "Admin profile fetched successfully",
  "admin": {
    "adminId": "configured-admin-id",
    "role": "admin"
  }
}
```

## 11. Dashboard

**Endpoint:** `GET /api/admins/dashboard`

The dashboard combines passenger and driver statistics.

It returns an overview containing:

- `totalAccounts`
- `loggedInAccounts`
- `loggedOutAccounts`
- passenger statistics
- driver statistics

Passenger values:

- `total`
- `loggedIn`
- `loggedOut`

Driver values:

- `total`
- `loggedIn`
- `loggedOut`
- `verified`
- `unverified`
- `vehicles.car`
- `vehicles.motorcycle`
- `vehicles.auto`

The service calculates active accounts by reading active session records. Expired sessions are not included.

## 12. Passenger management

### Get all passengers

**Endpoint:** `GET /api/admins/users`

Optional query parameters:

| Parameter | Possible values | Purpose |
|---|---|---|
| `page` | Positive integer | Page number |
| `limit` | 1 to 100 | Accounts per page |
| `search` | Text | Search by first name, last name, or email |
| `status` | `loggedIn` or `loggedOut` | Filter by active session state |

Example:

```http
GET /api/admins/users?page=1&limit=10&search=hardik&status=loggedIn
```

The query:

1. Defaults to page `1`.
2. Defaults to limit `10`.
3. Limits the maximum size to `100`.
4. Searches by safe case-insensitive regular expression.
5. Filters by active user account IDs when `status=loggedIn`.
6. Excludes active IDs when `status=loggedOut`.
7. Excludes `password` and `socketId`.
8. Sorts newest accounts first.
9. Returns pagination values and an `isLoggedIn` flag per account.

### Get one passenger

**Endpoint:** `GET /api/admins/users/:id`

The ID must be a valid MongoDB ObjectId.

The response excludes:

- `password`
- `socketId`

It includes `isLoggedIn`, based on active user sessions.

Invalid or missing IDs return `404`.

## 13. Passenger statistics

**Endpoint:** `GET /api/admins/users/stats`

The response contains:

```json
{
  "total": 0,
  "loggedIn": 0,
  "loggedOut": 0
}
```

- `total`: all passenger accounts
- `loggedIn`: passengers with active, unexpired sessions
- `loggedOut`: total minus logged-in

The `loggedOut` value is guarded with `Math.max(0, ...)` to prevent a negative result.

## 14. Driver management

### Get all drivers

**Endpoint:** `GET /api/admins/drivers`

Optional query parameters:

| Parameter | Possible values | Purpose |
|---|---|---|
| `page` | Positive integer | Page number |
| `limit` | 1 to 100 | Drivers per page |
| `search` | Text | Search name or email |
| `status` | `loggedIn` or `loggedOut` | Filter by active session |
| `vehicleType` | `car`, `motorcycle`, `auto` | Filter by vehicle type |
| `isVerified` | `true` or `false` | Filter by verification status |

Example:

```http
GET /api/admins/drivers?page=1&limit=10&vehicleType=car&isVerified=true
```

The result:

- Excludes `password` and `socketId`.
- Sorts newest first.
- Includes pagination details.
- Adds `isLoggedIn` to every driver.

### Get one driver

**Endpoint:** `GET /api/admins/drivers/:id`

The ID must be a valid MongoDB ObjectId.

The response excludes sensitive password/socket fields and includes `isLoggedIn`.

Invalid or missing IDs return `404`.

## 15. Driver statistics

**Endpoint:** `GET /api/admins/drivers/stats`

The response contains:

```json
{
  "total": 0,
  "loggedIn": 0,
  "loggedOut": 0,
  "verified": 0,
  "unverified": 0,
  "vehicles": {
    "car": 0,
    "motorcycle": 0,
    "auto": 0
  }
}
```

These values are counted from the driver collection independently from active session records.

## 16. Login and logout activity

**Endpoint:** `GET /api/admins/activity`

Optional query parameters:

| Parameter | Possible values | Purpose |
|---|---|---|
| `page` | Positive integer | Page number |
| `limit` | 1 to 100 | Records per page |
| `role` | `user` or `driver` | Filter account type |
| `accountId` | Account string ID | Filter one account |

The activity query:

- Includes only `user` and `driver` sessions.
- Excludes admin sessions from this activity list.
- Excludes `tokenHash` and `__v`.
- Sorts by `loginAt` newest first.
- Converts sessions to one of these statuses:
  - `loggedIn`
  - `loggedOut`
  - `expired`

Status logic:

```text
isActive false => loggedOut
isActive true and expiresAt <= now => expired
isActive true and expiresAt > now => loggedIn
```

Admin login and logout sessions are still stored, but this specific activity endpoint is filtered to users and drivers.

## 17. Admin logout

**Endpoint:** `POST /api/admins/logout`

No request body is required.

The logout controller calls:

```js
sessionService.endSession(req.token);
```

This service:

1. Hashes the token.
2. Finds the matching active session.
3. Sets `isActive` to `false`.
4. Sets `logoutAt` to the current time.

The controller then clears the `token` cookie.

After logout:

- The JWT is no longer active because no matching active session exists.
- The session remains in MongoDB for history.
- The middleware returns `Session expired or logged out`.

## 18. User and driver session termination

The session service also provides:

### `endAllSessions(accountId, role)`

Ends every active session for one account.

Used when:

- A user deletes its account.
- A user changes its password.
- A driver deletes its account.
- A driver changes its password.

This means changing or deleting an account invalidates all currently active login sessions instead of only the current browser.

### `endSession(token)`

Ends only the session associated with one JWT.

Used for normal logout.

## 19. Blacklist interaction

The system currently combines:

- Session records for account login state.
- `BlacklistToken` for raw JWT blacklisting.

During authentication, middleware checks both:

1. `BlacklistToken`: whether the token was explicitly blacklisted.
2. `Session`: whether the server-side login session remains active.

User, driver, and admin logout routes clear the current session. Some user/driver controllers also maintain blacklist behavior for account password changes or deletion.

Session documents remain as activity/history records, while their `isActive` flag becomes `false`.

## 20. Complete admin API summary

| Method | Endpoint | Authentication | Input |
|---|---|---|---|
| `POST` | `/api/admins/login` | No | `adminId`, `password` |
| `GET` | `/api/admins/profile` | Admin JWT | None |
| `GET` | `/api/admins/dashboard` | Admin JWT | None |
| `GET` | `/api/admins/users/stats` | Admin JWT | None |
| `GET` | `/api/admins/users` | Admin JWT | Pagination, search, status |
| `GET` | `/api/admins/users/:id` | Admin JWT | User MongoDB ID |
| `GET` | `/api/admins/drivers/stats` | Admin JWT | None |
| `GET` | `/api/admins/drivers` | Admin JWT | Pagination, search, status, vehicle, verification |
| `GET` | `/api/admins/drivers/:id` | Admin JWT | Driver MongoDB ID |
| `GET` | `/api/admins/activity` | Admin JWT | Pagination, role, account ID |
| `POST` | `/api/admins/logout` | Admin JWT | None |

## 21. Status and error behavior

| Situation | Status |
|---|---|
| Missing admin login field | `400` |
| Invalid admin ID or password | `401` |
| Missing admin token | `401` |
| Invalid or expired JWT | `401` |
| Wrong role JWT | `403` |
| Admin session expired or logged out | `401` |
| Invalid admin ID in a JWT | `401` |
| Invalid user/driver ObjectId | `404` |
| Passenger or driver not found | `404` |
| Unknown admin route | `404` |
| MongoDB/server failure | `500` |

## 22. Admin startup checklist

Before starting the server:

1. Set `DB_CONNECT`.
2. Set `JWT_SECRET`.
3. Set `ADMIN_ID`.
4. Set `ADMIN_PASSWORD_HASH`.
5. Generate `ADMIN_PASSWORD_HASH` with bcrypt.
6. Start MongoDB and confirm database connectivity.
7. Start the backend.
8. Confirm `/` reports that the server is running.
9. Login through `POST /api/admins/login`.
10. Send the returned token as a bearer token or `token` cookie.

The server refuses to start if a required admin environment variable is missing or if `ADMIN_PASSWORD_HASH` is not recognized as a bcrypt hash.
