# Driver Model Guide

This document explains the complete driver flow in this backend: every driver input, why it is used, and where it is processed.

## 1. Driver schema

**File:** `Backend/models/driver.model.js`

| Field | Type | Requirements | Purpose |
|---|---|---|---|
| `fullname.firstname` | String | Required, trimmed, minimum 3 characters | Driver identity |
| `fullname.lastname` | String | Optional, trimmed, minimum 3 characters | Driver identity |
| `email` | String | Required, unique, lowercase, trimmed | Login identifier |
| `password` | String | Required, excluded from normal queries | Stores the bcrypt password hash |
| `phone` | String | Required, unique, Indian mobile pattern `^[6-9][0-9]{9}$` | Contact and duplicate driver check |
| `licenceNumber` | String | Required, unique, uppercase, trimmed | Driver licence identification |
| `vehicle.color` | String | Required, trimmed | Vehicle description |
| `vehicle.plate` | String | Required, unique, uppercase, trimmed | Vehicle registration identifier |
| `vehicle.capacity` | Number | Required, integer, minimum 1, maximum 8 | Passenger capacity |
| `vehicle.vehicleType` | String | Required enum: `car`, `motorcycle`, `auto` | Determines supported vehicle category |
| `isVerified` | Boolean | Default `false` | Indicates completed driver verification |
| `status` | String | Enum `active`/`inactive`, default `inactive` | Controls whether the driver is operating |
| `socketId` | String | Optional | Reserved for real-time ride communication |
| `createdAt` | Date | Automatic | Records registration time |
| `updatedAt` | Date | Automatic | Records the latest change |

The password is hidden with `select: false` and removed by the `toJSON` transform. Password hashes are loaded only through `.select('+password')` for authentication or confirmation.

## 2. Model methods

### `driverModel.hashPassword(password)`

- Uses bcrypt with 10 salt rounds.
- Converts a plain password into a one-way hash.
- Used during registration and password changes.

### `driver.generateAuthToken()`

- Creates a JWT containing:
  - `id`: MongoDB driver ID
  - `role: "driver"`
- Signs it with `JWT_SECRET`.
- Expires after 24 hours.

### `driver.comparePassword(password)`

- Compares a supplied plain password with the stored bcrypt hash.
- Used during login, sensitive updates, and account deletion.

## 3. Registration

**Endpoint:** `POST /api/drivers/register`

**Main files:**

1. `Backend/routes/driver.routes.js`
2. `Backend/controllers/driver.controller.js`
3. `Backend/services/driver.services.js`
4. `Backend/models/driver.model.js`

### Input

```json
{
  "fullname": {
    "firstname": "Rahul",
    "lastname": "Sharma"
  },
  "email": "rahul@example.com",
  "password": "secret123",
  "phone": "9876543210",
  "licenceNumber": "DL-0123456789",
  "vehicle": {
    "color": "White",
    "plate": "GJ01AB1234",
    "capacity": 4,
    "vehicleType": "car"
  }
}
```

| Input | Validation | Reason |
|---|---|---|
| `fullname.firstname` | String, trimmed, at least 3 characters | Required driver identity |
| `fullname.lastname` | String, trimmed, at least 3 characters | Optional driver identity |
| `email` | Valid email, trimmed, lowercase | Unique login identifier |
| `password` | String, 6 to 72 bytes | Secure account credential |
| `phone` | 10 digits beginning with 6, 7, 8, or 9 | Indian mobile contact and duplicate prevention |
| `licenceNumber` | String, 5 to 30 characters, uppercase | Required licence identification |
| `vehicle.color` | String, trimmed, at least 3 characters | Vehicle description |
| `vehicle.plate` | String, 5 to 20 characters, uppercase | Unique vehicle identifier |
| `vehicle.capacity` | Integer from 1 to 8 | Defines passenger capacity |
| `vehicle.vehicleType` | `car`, `motorcycle`, or `auto` | Restricts rides to supported vehicle categories |

### Registration flow

1. The route validates and normalizes all fields.
2. The controller checks duplicate email, phone, licence number, and vehicle plate.
3. It hashes the password using bcrypt.
4. The service creates nested `fullname` and `vehicle` objects.
5. Mongoose applies model validation.
6. Default values create `isVerified: false` and `status: "inactive"`.
7. The driver receives a 24-hour JWT containing `role: "driver"`.
8. The API returns status `201` with `message`, `token`, and `driver`.

The duplicate check uses `$or`, so registering any already-used identity value is rejected with `409`.

## 4. Login

**Endpoint:** `POST /api/drivers/login`

### Input

```json
{
  "email": "rahul@example.com",
  "password": "secret123"
}
```

| Input | Validation | Reason |
|---|---|---|
| `email` | Valid normalized email | Finds the driver |
| `password` | String, 6 to 72 bytes | Verifies the account credential |

### Login flow

1. Route validation rejects malformed input.
2. `getDriverByEmail()` includes the hidden password.
3. Missing driver or incorrect password returns `401`.
4. `comparePassword()` validates the credential.
5. A valid login returns a JWT and status `200`.

## 5. Authentication and protected routes

**File:** `Backend/middlewares/auth.middleware.js`

Send the JWT as:

```http
Authorization: Bearer <token>
```

or as the `token` cookie.

The `authDriver` middleware:

1. Reads the bearer token or cookie.
2. Verifies the JWT signature and expiry.
3. Rejects non-driver roles with `403`.
4. Checks whether the token was blacklisted during logout.
5. Loads the driver by the JWT ID.
6. Places the driver in `req.driver`.
7. Places the raw token in `req.token`.

The route layer protects profile, update, delete, and logout using `authMiddleware.authDriver`.

## 6. Get profile

**Endpoint:** `GET /api/drivers/profile`

No request body is required. The controller returns `req.driver`, loaded and authorized by `authDriver`.

```json
{
  "message": "Driver profile fetched successfully",
  "driver": {}
}
```

## 7. Update driver

**Endpoint:** `PATCH /api/drivers/update`

### Allowed input

```json
{
  "fullname": {
    "firstname": "Updated",
    "lastname": "Name"
  },
  "email": "new@example.com",
  "password": "newsecret123",
  "currentPassword": "oldsecret123",
  "phone": "9876543211",
  "licenceNumber": "DL-9876543210",
  "vehicle": {
    "color": "Black",
    "plate": "GJ02XY9999",
    "capacity": 6,
    "vehicleType": "car"
  }
}
```

| Input | Validation | Reason |
|---|---|---|
| `fullname.firstname` | Optional, string, trimmed, 3+ characters | Updates first name |
| `fullname.lastname` | Optional, string, trimmed, 3+ characters | Updates last name |
| `email` | Optional valid normalized email | Updates login email |
| `password` | Optional, 6 to 72 bytes | Updates account password |
| `currentPassword` | Optional string | Confirms identity for sensitive changes |
| `phone` | Optional valid 10-digit Indian mobile | Updates contact number |
| `licenceNumber` | Optional 5 to 30 characters, uppercase | Updates licence data |
| `vehicle.color` | Optional string, 3+ characters | Updates vehicle appearance |
| `vehicle.plate` | Optional 5 to 20 characters, uppercase | Updates vehicle plate |
| `vehicle.capacity` | Optional integer from 1 to 8 | Updates passenger capacity |
| `vehicle.vehicleType` | Optional `car`, `motorcycle`, or `auto` | Updates supported vehicle type |

### Sensitive field update rule

The controller requires `currentPassword` when any of these is supplied:

- `email`
- `password`
- `phone`
- `licenceNumber`
- `vehicle`

It loads the driver with `+password` and calls `comparePassword()` against `currentPassword`. A missing or incorrect password returns `401`.

### Duplicate rule

Before updating, `checkDuplicateDriver(updateData, req.driver._id)` searches for another driver using:

- `email`
- `phone`
- `licenceNumber`
- `vehicle.plate`

The current driver ID is excluded with `_id: { $ne: id }`, so the driver can keep its existing values. Any used value owned by another driver returns `409`.

### Reverification rule

If `licenceNumber` or `vehicle` is changed, the controller forcibly sets:

- `isVerified = false`
- `status = "inactive"`

This is important because licence or vehicle-document changes can invalidate earlier approval. The driver must be verified and activated again through an administrative workflow or future implementation.

### Update flow

1. Route validation runs.
2. Supplied fields are converted to `$set` keys.
3. Nested fields use keys such as `vehicle.plate`.
4. Sensitive changes require the current password.
5. Duplicate values are checked.
6. A new password is bcrypt hashed.
7. Licence or vehicle changes reset verification and status.
8. Mongoose applies `runValidators: true`.
9. The service updates and returns the driver.

## 8. Delete driver

**Endpoint:** `DELETE /api/drivers/delete`

### Input

```json
{
  "password": "secret123"
}
```

The password is required to prevent accidental or unauthorized account deletion.

1. The auth middleware verifies the JWT and loads the driver.
2. The controller loads the password hash explicitly.
3. `comparePassword(password)` verifies identity.
4. A missing or incorrect password returns `400` or `401`.
5. `deleteDriver()` removes the document.
6. The token cookie is cleared.
7. The API returns status `200`.

## 9. Logout

**Endpoint:** `POST /api/drivers/logout`

No request body is required.

1. `authDriver` verifies the JWT and stores it in `req.token`.
2. `updateOne()` with `upsert: true` creates a blacklist entry.
3. The `token` cookie is cleared.
4. `authDriver` rejects that JWT on later requests.
5. The blacklist record expires after 86,400 seconds.

## 10. Service operations

**File:** `Backend/services/driver.services.js`

| Method | Operation | Purpose |
|---|---|---|
| `createDriver(data)` | `driverModel.create()` | Creates nested fullname and vehicle data |
| `getDriverByEmail(email)` | `findOne().select('+password')` | Login lookup |
| `getDriverById(id)` | `findById()` | Profile lookup |
| `checkDuplicateDriver(data, id)` | `$or` and optional `_id` exclusion | Duplicate prevention |
| `updateDriver(id, data)` | `findByIdAndUpdate(..., $set)` | Updates driver fields safely |
| `deleteDriver(id)` | `findByIdAndDelete()` | Permanently removes account |

The service uses `runValidators: true` for updates so Mongoose rechecks enum values, capacity limits, uniqueness constraints where applicable, and required fields.

## 11. Verification and status behavior

The model has separate controls:

- `isVerified`: identity/document approval status.
- `status`: operational availability.

The defaults prevent an unverified driver from becoming active after registration. The current controller does not expose public endpoints to change these fields, and it does not activate a driver automatically after update. They are expected to be set through an admin workflow or a future admin implementation.

Changing licence or vehicle data forces both fields back to unverified/inactive. This prevents a driver from continuing to operate with credentials that are no longer part of the latest approved record.

## 12. Response and error behavior

**File:** `Backend/app.js`

- Validation or malformed data: `400`
- Missing/invalid/expired token: `401`
- Wrong role token: `403`
- Duplicate email, phone, licence, or plate: `409`
- Unknown route: `404`
- MongoDB/server failure: `500`
- Mongoose duplicate key: `409`
- Mongoose validation or cast error: `400`

## 13. Complete file map

| File | Responsibility |
|---|---|
| `models/driver.model.js` | Driver, licence, vehicle, verification, password, and JWT schema |
| `routes/driver.routes.js` | Driver endpoint paths and input validation |
| `controllers/driver.controller.js` | Register, login, profile, update, delete, and logout workflows |
| `services/driver.services.js` | MongoDB operations and duplicate checks |
| `middlewares/auth.middleware.js` | JWT, role, blacklist, and driver authentication |
| `models/blacklistToken.model.js` | Temporarily stores logged-out JWTs |
| `app.js` | Mounts `/api/drivers`, parses input/cookies, and handles global errors |
| `server.js` | Loads environment variables, initializes models, connects MongoDB, and starts the server |

## 14. Driver API summary

| Method | Endpoint | Authentication | Required input |
|---|---|---|---|
| `POST` | `/api/drivers/register` | No | fullname, email, password, phone, licenceNumber, vehicle |
| `POST` | `/api/drivers/login` | No | email, password |
| `GET` | `/api/drivers/profile` | Bearer/cookie token | None |
| `PATCH` | `/api/drivers/update` | Bearer/cookie token | Optional fields; currentPassword for sensitive changes |
| `DELETE` | `/api/drivers/delete` | Bearer/cookie token | password |
| `POST` | `/api/drivers/logout` | Bearer/cookie token | None |
