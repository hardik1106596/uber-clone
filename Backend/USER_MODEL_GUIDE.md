# User Model Guide

This document explains the complete user flow in this backend: every user input, why it is used, and where it is processed.

## 1. User schema

**File:** `Backend/models/user.model.js`

| Field | Type | Requirements | Purpose |
|---|---|---|---|
| `fullname.firstname` | String | Required, trimmed, minimum 3 characters | Identifies the user by first name |
| `fullname.lastname` | String | Optional, trimmed, minimum 3 characters | Identifies the user by last name |
| `email` | String | Required, unique, lowercase, trimmed | Login identifier and duplicate account check |
| `password` | String | Required, excluded from normal queries | Stores the bcrypt password hash |
| `socketId` | String | Optional | Reserved for real-time Socket.IO integration |
| `createdAt` | Date | Automatic | Records account creation time |
| `updatedAt` | Date | Automatic | Records the latest account change |

The password field has `select: false`. It is not returned with normal database queries or JSON responses. It is loaded explicitly with `.select('+password')` only for login and password confirmation.

The `toJSON` transform removes `password` and `__v` again as an extra safety measure.

## 2. Model methods

### `userModel.hashPassword(password)`

**File:** `Backend/models/user.model.js`

- Uses bcrypt with 10 salt rounds.
- Converts the plain password into a one-way hash.
- The original password is never stored.
- Called during registration and password changes.

### `user.generateAuthToken()`

- Creates a JWT containing:
  - `id`: the MongoDB user ID
  - `role: "user"`: prevents a driver or admin token being accepted as a user token
- Signs the token with `JWT_SECRET`.
- Expires after 24 hours.

### `user.comparePassword(password)`

- Uses bcrypt to compare a plain password with the stored hash.
- Used during login, user updates that change sensitive details, and account deletion.

## 3. Registration

**Endpoint:** `POST /api/users/register`

**Main files:**

1. `Backend/routes/user.routes.js` validates the request.
2. `Backend/controllers/user.controller.js` handles the workflow.
3. `Backend/services/user.services.js` communicates with MongoDB.
4. `Backend/models/user.model.js` defines and secures the document.

### Input

```json
{
  "fullname": {
    "firstname": "Hardik",
    "lastname": "Patel"
  },
  "email": "hardik@example.com",
  "password": "secret123"
}
```

| Input | Validation | Reason |
|---|---|---|
| `fullname.firstname` | String, trimmed, at least 3 characters, required | Required account identity field |
| `fullname.lastname` | String, trimmed, at least 3 characters, optional | Optional account identity field |
| `email` | String, valid email, trimmed, converted to lowercase | Provides a consistent and unique login identifier |
| `password` | String, 6 to 72 bytes | Prevents weak passwords and bcrypt input overflow |

### Registration flow

1. Express Validator rejects invalid input with status `400`.
2. The controller checks whether the email already exists.
3. The controller hashes the password with 10 bcrypt rounds.
4. The user service creates:
   - `fullname.firstname`
   - `fullname.lastname`
   - `email`
   - the hashed password
5. Mongoose applies schema validation and creates timestamps.
6. The model generates a 24-hour JWT.
7. The API returns status `201` with `message`, `token`, and `user`.

Duplicate email is handled by the controller as `409`. MongoDB duplicate-key errors are also converted to `409` in `Backend/app.js`.

## 4. Login

**Endpoint:** `POST /api/users/login`

### Input

```json
{
  "email": "hardik@example.com",
  "password": "secret123"
}
```

| Input | Validation | Reason |
|---|---|---|
| `email` | Valid, normalized email | Finds the account |
| `password` | String, 6 to 72 bytes | Checks the supplied credential |

### Login flow

1. Input validation runs in the route.
2. `getUserByEmail()` includes the hidden password because login needs it.
3. If no user exists, the API returns `401`.
4. `comparePassword()` compares the input with the stored bcrypt hash.
5. An invalid password returns `401`.
6. A valid login generates a JWT and returns status `200`.

The API intentionally uses the same success response for missing and incorrect credentials to avoid revealing whether an email is registered.

## 5. Authentication and protected routes

**File:** `Backend/middlewares/auth.middleware.js`

For profile, update, delete, and logout, the client sends the JWT either as:

```http
Authorization: Bearer <token>
```

or through the `token` cookie.

The auth middleware:

1. Reads the bearer token or cookie.
2. Returns `401` when no token exists.
3. Verifies the signature and expiry using `JWT_SECRET`.
4. Returns `403` if the token role is not `user`.
5. Checks whether the token is blacklisted.
6. Loads the current user from MongoDB.
7. Places the user in `req.user` and the token in `req.token`.

After logout, the token is stored in `BlacklistToken`; middleware rejects it until MongoDB automatically expires it after 86,400 seconds.

**Shared file:** `Backend/models/blacklistToken.model.js`

## 6. Get profile

**Endpoint:** `GET /api/users/profile`

**Protected by:** `authMiddleware.authUser`

No request body is required. The controller returns `req.user`, which was loaded and verified by the auth middleware.

```json
{
  "message": "User profile fetched successfully",
  "user": {}
}
```

## 7. Update profile

**Endpoint:** `PATCH /api/users/update`

### Allowed input

```json
{
  "fullname": {
    "firstname": "New Name",
    "lastname": "New Last"
  },
  "email": "new@example.com",
  "password": "newsecret123",
  "currentPassword": "oldsecret123"
}
```

| Input | Optional | Validation | Why it is used |
|---|---|---|---|
| `fullname.firstname` | Yes | String, trimmed, at least 3 characters | Updates the first name |
| `fullname.lastname` | Yes | String, trimmed, at least 3 characters | Updates the last name |
| `email` | Yes | Valid normalized email | Replaces login email |
| `password` | Yes | String, 6 to 72 bytes | Replaces the login password |
| `currentPassword` | Required for email/password changes | String | Reconfirms the user's identity |

### Update flow

1. Optional route validation rejects malformed fields.
2. Each supplied field is converted into a Mongoose `$set` update.
3. A dotted key such as `fullname.firstname` updates only that nested field.
4. Email/password changes require `currentPassword`.
5. The controller loads the password explicitly and compares it using `comparePassword()`.
6. If the email is changing, the controller checks for another account using that email.
7. A new password is hashed before it is sent to MongoDB.
8. The service updates the user with `runValidators: true`.
9. If no meaningful field is supplied, the API returns `400`.

Changing only `fullname` does not require `currentPassword`; changing email or password does.

## 8. Delete account

**Endpoint:** `DELETE /api/users/delete`

### Input

```json
{
  "password": "secret123"
}
```

The password is required because deletion is irreversible.

1. The auth middleware verifies the JWT and loads the account.
2. The controller loads the password explicitly.
3. `comparePassword()` confirms the supplied password.
4. A missing or incorrect password returns `400` or `401`.
5. `deleteUser()` deletes the account by ID.
6. The token cookie is cleared.
7. The API returns status `200`.

## 9. Logout

**Endpoint:** `POST /api/users/logout`

No request body is required.

1. The auth middleware verifies the token and stores it in `req.token`.
2. The controller inserts the token into `blacklistTokenModel`.
3. `$setOnInsert` and `upsert: true` prevent duplicate blacklist rows.
4. The token cookie is cleared.
5. Later requests using that JWT receive `401` from `authUser`.

## 10. Response and error behavior

**File:** `Backend/app.js`

- Invalid JSON validation or route data: `400`
- Missing/invalid/expired authentication: `401`
- Wrong role token: `403`
- Duplicate account or email: `409`
- MongoDB or server failure: `500`
- Unknown route: `404`
- Duplicate MongoDB keys: `409`

## 11. Complete file map

| File | Responsibility |
|---|---|
| `models/user.model.js` | Schema, password hashing/comparison, JWT, JSON protection |
| `routes/user.routes.js` | Endpoint paths and input validation |
| `controllers/user.controller.js` | Registration, login, profile, update, delete, logout workflows |
| `services/user.services.js` | Database create, find, update, and delete operations |
| `middlewares/auth.middleware.js` | JWT, role, blacklist, and user authentication |
| `models/blacklistToken.model.js` | Stores logged-out JWTs temporarily |
| `app.js` | Mounts `/api/users`, parses JSON/cookies, and handles global errors |
| `server.js` | Loads environment variables, initializes models, connects MongoDB, and starts the server |

## 12. User API summary

| Method | Endpoint | Authentication | Required input |
|---|---|---|---|
| `POST` | `/api/users/register` | No | fullname, email, password |
| `POST` | `/api/users/login` | No | email, password |
| `GET` | `/api/users/profile` | Bearer/cookie token | None |
| `PATCH` | `/api/users/update` | Bearer/cookie token | Optional fields; currentPassword for sensitive changes |
| `DELETE` | `/api/users/delete` | Bearer/cookie token | password |
| `POST` | `/api/users/logout` | Bearer/cookie token | None |
