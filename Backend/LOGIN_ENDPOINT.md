# User Login Endpoint

Authenticates an existing user and returns a JWT.

## Request

- **Method:** `POST`
- **URL:** `http://localhost:5000/api/users/login`
- **Content-Type:** `application/json`
- **Authentication:** Not required

The server listens on port `3000` by default. To use the URL above, set `PORT=5000` in the backend environment before starting the server.

### Request body

```json
{
  "email": "ada@example.com",
  "password": "correct-horse-battery"
}
```

| Field | Type | Required | Rules |
| --- | --- | --- | --- |
| `email` | string | Yes | Must be a valid email address. |
| `password` | string | Yes | At least 6 characters. |

## Responses

### `200 OK`

When the email and password match, the endpoint returns a JWT and the user document:

```json
{
  "tokenl": "<jwt>",
  "user": {
    "_id": "<user-id>",
    "fullname": {
      "firstname": "Ada",
      "lastname": "Lovelace"
    },
    "email": "ada@example.com",
    "password": "<bcrypt-hash>"
  }
}
```

The controller explicitly selects the password field to compare it, then returns that same user document. As currently implemented, the response can expose the bcrypt password hash. Exclude the password before returning the user document; clients must never receive it.

The JWT payload contains the user's database ID (`id`) and is signed using `JWT_SECRET`. The response property is currently spelled `tokenl` (lowercase letter L), not `token`.

### `400 Bad Request`

Validation failures return an `errors` array, with details including `msg`, `path`, and `location`. The validation messages are:

- `Please enter a valid email`
- `Password must be at least 6 characters long`

### `401 Unauthorized`

An unknown email and an incorrect password return the same response to avoid distinguishing which credential was wrong:

```json
{
  "message": "Invalid email or password"
}
```

## Example with curl

```bash
curl -X POST http://localhost:5000/api/users/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "ada@example.com",
    "password": "correct-horse-battery"
  }'
```

Database and token-signing failures are not mapped to a custom response by this endpoint; their status and response body are handled by Express's default error handling.

## Server configuration

The backend requires `DB_CONNECT` for the MongoDB connection and `JWT_SECRET` to sign tokens. Set `PORT=5000` to serve this endpoint at the URL above; otherwise the server defaults to port `3000`.
