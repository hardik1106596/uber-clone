# User Registration Endpoint

Creates a user account and returns a JWT.

## Request

- **Method:** `POST`
- **URL:** `http://localhost:5000/api/users/register`
- **Content-Type:** `application/json`
- **Authentication:** Not required

The server listens on port `3000` by default. To use the URL above, set `PORT=5000` in the backend environment before starting the server.

### Request body

```json
{
  "fullname": {
    "firstname": "Ada",
    "lastname": "Lovelace"
  },
  "email": "ada@example.com",
  "password": "correct-horse-battery"
}
```

| Field | Type | Required | Rules |
| --- | --- | --- | --- |
| `fullname` | object | Yes | Must contain `firstname` and `lastname`. |
| `fullname.firstname` | string | Yes | At least 3 characters. |
| `fullname.lastname` | string | Yes | At least 3 characters. |
| `email` | string | Yes | Must be a valid email address. |
| `password` | string | Yes | At least 6 characters. |

The password is hashed with bcrypt (10 salt rounds) before it is stored.

## Responses

### `200 OK`

A successful registration returns the generated JWT in `tokenl` and the created user document in `user`:

```json
{
  "tokenl": "<jwt>",
  "user": {
    "_id": "<user-id>",
    "fullname": {
      "firstname": "Ada",
      "lastname": "Lovelace"
    },
    "email": "ada@example.com"
  }
}
```

The exact user fields depend on Mongoose serialization. In the current implementation, the new document may also include `password` containing the bcrypt hash: the schema's `select: false` does not automatically omit the password from a document returned directly by `create()`. Do not expose this response to clients until password serialization is explicitly excluded.

The JWT payload contains the user's database ID (`id`). It is signed using `JWT_SECRET`. The response property is currently spelled `tokenl` (lowercase letter L), not `token`.

### `400 Bad Request`

Validation failures return an `errors` array. Each item includes validator details such as `msg`, `path`, and `location`:

```json
{
  "errors": [
    {
      "type": "field",
      "value": "not-an-email",
      "msg": "Please enter a valid email",
      "path": "email",
      "location": "body"
    }
  ]
}
```

Validation messages:

- `Please enter a valid email`
- `Password must be at least 6 characters long`
- `First name must be at least 3 characters long`
- `Last name must be at least 3 characters long`

### Other errors

Database, duplicate-email, and token-signing failures are not mapped to a custom response by this endpoint. Their status and response body are handled by Express's default error handling; clients should not rely on a stable error format for these cases.

## Example with curl

```bash
curl -X POST http://localhost:5000/api/users/register \
  -H "Content-Type: application/json" \
  -d '{
    "fullname": {
      "firstname": "Ada",
      "lastname": "Lovelace"
    },
    "email": "ada@example.com",
    "password": "correct-horse-battery"
  }'
```

## Server configuration

The backend requires `DB_CONNECT` for the MongoDB connection and `JWT_SECRET` to sign tokens. Set `PORT=5000` to serve this endpoint at the URL in this document; otherwise the server defaults to port `5000`.

## User Login Endpoint
