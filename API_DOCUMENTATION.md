# StockWise authentication API

Base URL examples: local `http://localhost:8000`; production `https://api.your-domain.com`.

All JSON errors use DRF's `detail` field or serializer field errors. Authentication failures are `401`; an existing legacy email that cannot safely be linked is `409`; throttled Google calls are `429`.

| Method | Path | Auth | Purpose |
|---|---|---|---|
| `GET` | `/api/auth/google/config/` | Public | Returns public Google Client ID for the official button |
| `POST` | `/api/auth/google/` | Public, throttled | Verify Google ID token and issue app tokens |
| `POST` | `/api/auth/token/refresh/` | Refresh cookie + CSRF header | Rotate refresh token and return a new access JWT |
| `POST` | `/api/auth/logout/` | Refresh cookie + CSRF header | Blacklist current refresh token and clear its cookie |
| `GET` | `/api/auth/me/` | Access JWT | Current authenticated profile |
| `POST` | `/api/auth/token/verify/` | Token in body | Check an application JWT |
| `GET` | `/api/health/` | Public | Service availability |
| `GET` | `/api/health/database/` | Access JWT | Database availability without diagnostics |

## Request and response examples

### `POST /api/auth/google/`

```json
{ "id_token": "GOOGLE_ID_TOKEN_FROM_GIS" }
```

Success (`201` for a new account, `200` for an existing Google identity):

```json
{
  "access": "APPLICATION_ACCESS_JWT",
  "user": { "id": 42, "username": "google_a1b2c3", "full_name": "Example User", "email": "user@example.com" },
  "created": true
}
```

The HTTP response also sets the `stockwise_refresh` HttpOnly cookie. It is intentionally absent from JSON and must not be copied to localStorage.

### Access-token requests

```http
GET /api/auth/me/
Authorization: Bearer APPLICATION_ACCESS_JWT
```

### Refresh and logout

The browser sends the HttpOnly cookie automatically with `credentials: "include"`; JavaScript also sends its readable CSRF cookie:

```http
POST /api/auth/token/refresh/
X-CSRFToken: <csrftoken cookie value>
```

Successful refresh returns `{ "access": "..." }` and replaces the refresh cookie. Logout returns `204 No Content`, blacklists the refresh token, and clears it.

### Verify

```json
{ "token": "APPLICATION_ACCESS_JWT" }
```

Returns `{ "valid": true }` or `401`.

The Google ID token is accepted only once at the Google-login endpoint. It is not accepted as a Bearer token on private APIs.
