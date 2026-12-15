# Google authentication credentials setup

This guide activates the Google login already implemented in StockWise. It is written for the current flow, not a generic OAuth example:

1. The StockWise login page loads the official Google Identity Services button.
2. Google returns an **ID token** to the browser's JavaScript callback.
3. The browser sends that ID token to Django at `POST /api/auth/google/`.
4. Django verifies the signature, issuer, audience, expiry, issued-at time, and verified email with Google's library.
5. Django creates or finds the linked StockWise account, returns a short-lived access JWT, and places the rotating refresh JWT in an HttpOnly cookie.

The app does **not** use the OAuth authorization-code flow and does **not** have a Google callback route. Do not add a redirect URI solely for this implementation. A client secret is not used by this ID-token flow.

Official references: [Google Identity Services button guide](https://developers.google.com/identity/gsi/web/guides/display-button), [Google Identity Services integration guide](https://developers.google.com/identity/gsi/web/guides/integrate), and [OpenID Connect error reference](https://developers.google.com/identity/openid-connect/reference).

## 1. Google Cloud Console setup

1. Open [Google Cloud Console](https://console.cloud.google.com/).
2. Sign in with the Google account that will own this application's cloud configuration. Use an organisation-owned account for a production business app where possible.
3. At the top of the page, select the project picker. Choose an existing project or select **New Project**, give it a clear name such as `StockWise Production`, choose its organisation/location if prompted, then select **Create**.
4. With that project selected, open **Google Auth Platform** in the left navigation. If Google offers a setup wizard, select **Get started**.
5. Complete **Branding** / the OAuth consent screen:
   - Enter the application name users should see, a support email, and a developer contact email.
   - Add a privacy-policy URL and terms URL when Google requests them for your audience or publishing status.
   - Save the page.
6. Open **Audience**. Select the audience that is correct for the business:
   - Use **Internal** only when every permitted user belongs to the same eligible Google Workspace organisation.
   - Use **External** for regular Google accounts and users outside that organisation.
   - While an External app is in testing, add every person who needs to test it under **Test users**. They must sign in with exactly the account added there.
7. Open **Clients** in Google Auth Platform.
8. Select **Create client** (or **Create OAuth client ID** if that label is shown).
9. Select **Web application** for the application type. Give it a meaningful name such as `StockWise web – local` or `StockWise web – production`.
10. Under **Authorized JavaScript origins**, add each exact URL that serves the StockWise login page. This is required for the implemented Google popup/JavaScript callback flow.
11. Under **Authorized redirect URIs**, add nothing for this implementation. It does not send Google a `redirect_uri`, `login_uri`, authorization code, or server callback. Only configure a redirect URI if a future code/redirect flow is deliberately added to the codebase.
12. Select **Create** or **Save**. Copy the **Client ID**. It normally ends in `.apps.googleusercontent.com`.

Google may change labels in Cloud Console, but the relevant client settings remain under Google Auth Platform's **Clients** screen.

## 2. Authorized origin examples

An authorized JavaScript origin is the scheme, host, and port where the Google button runs. It has no path and no trailing slash. It must match the address in the browser exactly.

| Environment | Example frontend origin to add | Backend URL |
|---|---|---|
| Development | `http://localhost:5173` | `http://localhost:8000` |
| Angular development, if used | `http://localhost:4200` | `http://localhost:8000` |
| Production | `https://your-domain.com` | `https://api.your-domain.com` |

These are examples only. Replace them with the real addresses used by your deployment. For example, a login page at `http://localhost:5173/login` still registers only `http://localhost:5173`.

The **frontend origin** is the page that loads `https://accounts.google.com/gsi/client` and displays the Google button. The **backend URL** is the Django API that validates the returned ID token. They are different jobs.

### Redirect URIs in this project

A redirect URI is a full callback URL used by redirect or authorization-code OAuth flows, for example `https://api.example.com/oauth/callback`. It is **not** an API base URL and is **not** the URL to enter for this StockWise Google sign-in flow. The code calls `google.accounts.id.initialize()` with a JavaScript `callback`, then posts the received credential to Django itself. No redirect URI is configured or consumed.

If Google shows `redirect_uri_mismatch`, inspect the client and browser/network request: it means a different flow, stale integration, or another application is sending a `redirect_uri`. Remove the stale redirect-based configuration/code or make that exact URI match only after intentionally implementing that other flow. Do not add a guessed StockWise callback URL.

For `origin_mismatch`, add the exact current frontend origin to the same OAuth client: scheme (`http` versus `https`), hostname, and port all matter. Do not add paths, wildcards, the Django API host, or trailing slashes as JavaScript origins unless that host itself renders the login page.

For production, use HTTPS for the frontend and API. Keep development and production clients separate when possible; then each client has a small, intentional origin list and its own `GOOGLE_CLIENT_ID`.

## 3. Credentials and where they go

| Variable | Mandatory now? | Purpose | Where to obtain it | Where to place it |
|---|---:|---|---|---|
| `GOOGLE_CLIENT_ID` | Yes for Google login | Identifies the browser/Django audience to Google | Google Auth Platform → Clients → Web client | Root `.env` |
| `GOOGLE_CLIENT_SECRET` | No | Used only by an authorization-code server flow | Google Auth Platform → Clients → Web client | Do not add for this flow |
| `DJANGO_SECRET_KEY` | Yes | Django cryptographic security | Generate locally with a secure password manager/secret generator | Root `.env` |
| `JWT_SIGNING_KEY` | Yes in production | Signs StockWise access and refresh JWTs | Generate a second secure random value | Root `.env` |
| `DB_NAME` | Yes | MySQL database name | Database provider or DBA | Root `.env` |
| `DB_USER` | Yes | MySQL login name | Database provider or DBA | Root `.env` |
| `DB_PASSWORD` | Yes | MySQL password | Database provider or DBA | Root `.env` |
| `DB_HOST` | Yes | MySQL hostname | Database provider or DBA | Root `.env` |
| `DB_PORT` | Yes | MySQL port, normally `3306` | Database provider or DBA | Root `.env` |

`GOOGLE_CLIENT_ID` is safe to deliver to the browser; it is not a secret. `GOOGLE_CLIENT_SECRET`, database password, Django secret, JWT signing key, Google ID token, and refresh token are secrets and must never be committed or placed in frontend JavaScript.

## 4. Configure `.env`

1. At the repository root, find `.env.example`.
2. Copy it to `.env` if it is not already present. This repository has an ignored placeholder `.env` for local setup; replacing its `CHANGE_ME` values is required.
3. Replace each `CHANGE_ME` value on the right side of `=`. Do not include quote marks unless a value genuinely contains them. Do not put a trailing comma after an origin list.
4. Set `DJANGO_DEBUG=False`, `DJANGO_SECURE_SSL_REDIRECT=True`, and `JWT_REFRESH_COOKIE_SECURE=True` in production.
5. Set `CORS_ALLOWED_ORIGINS` and `CSRF_TRUSTED_ORIGINS` to the exact frontend origins. Use comma-separated values with no trailing slash.
6. Set `DJANGO_ALLOWED_HOSTS` to the hosts that serve Django, such as `api.your-domain.com`.
7. For the static frontend, set `window.STOCKWISE_AUTH_API_BASE` in `StockWise/js/runtime-config.js` (or provide the same value from your host's public runtime config) to the Django API origin, for example `https://api.your-domain.com`. This URL is public configuration, not a credential.
8. Restart Django after every `.env` change. A development server can be stopped with `Ctrl+C` and restarted with the command below.

Example development values (placeholders, not working credentials):

```dotenv
DJANGO_SECRET_KEY=REPLACE_WITH_A_LONG_RANDOM_VALUE
DJANGO_DEBUG=True
DJANGO_ALLOWED_HOSTS=localhost,127.0.0.1
DB_ENGINE=django.db.backends.mysql
DB_NAME=stockwise
DB_USER=stockwise_app
DB_PASSWORD=REPLACE_WITH_DATABASE_PASSWORD
DB_HOST=127.0.0.1
DB_PORT=3306
GOOGLE_CLIENT_ID=REPLACE_WITH_CLIENT_ID.apps.googleusercontent.com
JWT_SIGNING_KEY=REPLACE_WITH_A_SECOND_LONG_RANDOM_VALUE
JWT_ACCESS_TOKEN_LIFETIME_MINUTES=15
JWT_REFRESH_TOKEN_LIFETIME_DAYS=7
JWT_REFRESH_COOKIE_SAMESITE=Lax
JWT_REFRESH_COOKIE_SECURE=False
CORS_ALLOWED_ORIGINS=http://localhost:5173,http://localhost:4200
CSRF_TRUSTED_ORIGINS=http://localhost:5173,http://localhost:4200
FRONTEND_URL=http://localhost:5173
```

`.env` is in the root `.gitignore`. Confirm with `git status --short` before committing: `.env` must not appear. Use separate secret values and separate Google OAuth clients for development and production; do not copy production secrets to a laptop or commit either file.

## 5. Start and verify locally

From the repository root on this Windows setup:

```powershell
py -3.14 -m pip install -r requirements.txt
py -3.14 backend\manage.py migrate
py -3.14 backend\manage.py runserver
```

Open the configured frontend, select **Sign in with Google**, and use an eligible Google account. Then verify:

```powershell
Invoke-WebRequest http://localhost:8000/api/health/ | Select-Object -Expand Content
```

`/api/health/database/` is deliberately protected: call it with a valid StockWise access token after login. Do not use a Google ID token as an API bearer token.

## 6. Google login activation checklist

- [ ] Google Cloud project created or selected.
- [ ] Google Auth Platform configured.
- [ ] OAuth consent screen/branding configured.
- [ ] Test users added if the app is in testing mode.
- [ ] Web OAuth Client ID generated.
- [ ] Authorized JavaScript origins configured for every real frontend origin.
- [ ] Redirect URIs left blank for this JavaScript callback ID-token flow.
- [ ] `GOOGLE_CLIENT_ID` added to `.env`.
- [ ] `GOOGLE_CLIENT_SECRET` omitted (unless a future code flow explicitly needs it).
- [ ] MySQL credentials configured.
- [ ] Django database connectivity verified through the protected health endpoint.
- [ ] Google Login tested on localhost.
- [ ] Google Login tested on the production domain.
- [ ] StockWise access-token refresh and logout tested.

## 7. Troubleshooting

### Error 400: `redirect_uri_mismatch`

This app does not submit a redirect URI. Look for old `login_uri`, `redirect_uri`, authorization-code code, or a different deployed frontend. If you intentionally add another OAuth flow, its exact scheme, host, port, path, and trailing slash must match a URI registered on that OAuth client. Otherwise remove that configuration; do not invent a callback for the current flow.

### Error 403: `access_denied`, testing mode, or user not a test user

Open Google Auth Platform → Audience. If the app is External and testing, add the exact Google account under Test users. Alternatively publish the app only after completing Google's required branding/verification steps. Internal apps only accept eligible organisation accounts.

### Invalid Google Client ID or `origin_mismatch`

Confirm that the copied client ID is for a **Web application**, has no spaces, ends in `.apps.googleusercontent.com`, and is in the `.env` used by the running Django process. Add the exact URL in the browser address bar up to the port to Authorized JavaScript origins. Restart Django after changing `.env`.

### OAuth consent screen not configured

Return to Google Auth Platform and finish Branding and Audience. Save the configuration, wait briefly for Google to apply it, and retry in a private browser window if an old Google session is obscuring the change.

### Invalid or expired Google ID token

Do not paste a token into the API manually. Start the Google button flow again. Django rejects a bad signature, wrong client ID/audience, unexpected issuer, expired token, future `iat`, missing subject/email, and an email that Google has not verified. Ensure the frontend is obtaining its client ID from `GET /api/auth/google/config/` on the intended Django deployment.

### CORS error or blocked refresh request

Add the exact frontend origin to both `CORS_ALLOWED_ORIGINS` and `CSRF_TRUSTED_ORIGINS`, restart Django, and ensure the frontend sends requests with `credentials: "include"`. Keep frontend/API under the same site where possible (for example `app.your-domain.com` and `api.your-domain.com`). If they must be cross-site, use HTTPS and deliberately configure `JWT_REFRESH_COOKIE_SAMESITE=None` plus `JWT_REFRESH_COOKIE_SECURE=True`; review modern browser third-party cookie restrictions before choosing that design.

### Django database connection error

Check the five `DB_*` variables, network/firewall rules, MySQL user grants, and SSL CA requirement. If the provider requires TLS, set `DB_SSL_CA` to the absolute CA certificate path. Run `py -3.14 backend\manage.py migrate` only after confirming the target database is the intended StockWise database; migrations create Google identity and JWT blacklist support tables but do not create or replace `admin_users`.

### JWT authentication failure

Use `Authorization: Bearer ACCESS_TOKEN` with the short-lived **StockWise** access token returned by Django. The Google ID token is not an application token. If the browser reaches the existing Node inventory API, set that API's `JWT_SECRET` equal to Django's `JWT_SIGNING_KEY` during the migration period. A logout blacklists the refresh token; sign in again after logout or expiry.

## Credentials I Need to Configure Manually

| Credential | `.env` variable | Mandatory | Where to obtain it |
|---|---|---:|---|
| Google Web Client ID | `GOOGLE_CLIENT_ID` | Yes for Google login | Google Auth Platform → Clients → Web application |
| Google client secret | `GOOGLE_CLIENT_SECRET` | No for this implementation | Google Auth Platform → Clients; leave unused unless a server-side authorization-code flow is later added |
| Django secret | `DJANGO_SECRET_KEY` | Yes | Generate a long random secret with an approved secret manager/generator |
| JWT signing key | `JWT_SIGNING_KEY` | Yes in production | Generate a different long random secret with an approved secret manager/generator |
| MySQL database name | `DB_NAME` | Yes | Database provider/DBA |
| MySQL username | `DB_USER` | Yes | Database provider/DBA |
| MySQL password | `DB_PASSWORD` | Yes | Database provider/DBA |
| MySQL hostname | `DB_HOST` | Yes | Database provider/DBA |
| MySQL port | `DB_PORT` | Yes | Database provider/DBA, normally `3306` |
| Frontend CORS/CSRF origins | `CORS_ALLOWED_ORIGINS`, `CSRF_TRUSTED_ORIGINS` | Yes when frontend is separate | The real frontend deployment URL(s) |
