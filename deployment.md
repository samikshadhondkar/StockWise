# StockWise Django authentication deployment

## Before release

1. Create a managed MySQL backup and inspect the existing `admin_users` table as described in [DATABASE_SETUP.md](DATABASE_SETUP.md).
2. Install dependencies with `py -3.14 -m pip install -r requirements.txt`.
3. Configure real production environment variables from `.env.example` in the hosting provider's secret store. Do not upload `.env`.
4. Set `DJANGO_DEBUG=False`, `DJANGO_SECURE_SSL_REDIRECT=True`, and `JWT_REFRESH_COOKIE_SECURE=True`.
5. Set exact production `DJANGO_ALLOWED_HOSTS`, `CORS_ALLOWED_ORIGINS`, and `CSRF_TRUSTED_ORIGINS` values. They must use HTTPS.
6. Create a production Google Web Client and add the production frontend origin only. Follow [AUTH.md](AUTH.md).
7. Run `py -3.14 backend\manage.py migrate --plan`, review it, then run `migrate` once against the intended database.
8. Serve Django behind HTTPS with a production WSGI/ASGI server and configured proxy headers.

## Frontend/API arrangement

The static login integration reads `window.STOCKWISE_AUTH_API_BASE` from `StockWise/js/runtime-config.js`. Point it to the public Django API, for example `https://api.your-domain.com`. This is public URL configuration and contains no client secret.

The repository also contains a pre-existing Node/Vercel inventory API. During a staged migration, its `JWT_SECRET` must equal Django's `JWT_SIGNING_KEY` for it to accept Django's short-lived access JWT. Its existing inventory endpoints have no supplied tenant/ownership schema, so do not treat them as per-user-isolated data until their authorization model is implemented and reviewed.

Prefer `app.your-domain.com` and `api.your-domain.com` so the refresh cookie can use `SameSite=Lax` with the CSRF header. If frontend and API are on unrelated sites, cross-site cookies may be blocked by browsers; use an intentional same-site architecture rather than weakening cookie settings by default.

## Production smoke tests

1. `GET /api/health/` should return `200`.
2. Confirm the Google button appears on the production login page and use an authorised production Google account.
3. Confirm `POST /api/auth/google/` returns only an access token in JSON and sets an HttpOnly refresh cookie.
4. Call `GET /api/auth/me/` with the access token.
5. Let or force an access token expiry, then verify refresh works and rotates its cookie.
6. Log out and confirm the old refresh cookie can no longer mint an access token.
7. Call protected database health with an access token and confirm it reveals no connection details.

Real Google login cannot be verified until you configure a real `GOOGLE_CLIENT_ID`, authorised origin, reachable HTTPS deployment, and MySQL credentials.
