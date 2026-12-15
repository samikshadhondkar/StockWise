# StockWise authentication setup

Follow the complete beginner guide in [AUTH.md](AUTH.md). It is the source of truth for Google Cloud Console configuration and credential placement.

## Implemented flow

The static StockWise login page uses the official Google Identity Services JavaScript button. It receives an ID token in a browser callback and sends only that token to Django. Django uses `google-auth` to verify signature, audience (`GOOGLE_CLIENT_ID`), issuer, expiry, issued-at timestamp, and `email_verified`; it never trusts a browser-supplied name or email.

On success, Django:

1. Looks up Google `sub` in `google_identities`.
2. Creates an `admin_users` record only if no legacy account uses that email.
3. Stores the stable Google `sub` in `google_identities`.
4. Returns a 15-minute application access JWT (configurable) and sends a rotated refresh JWT as an HttpOnly cookie.

Existing email-only accounts are deliberately not linked automatically because the discovered legacy schema has no verified-email marker. This prevents a Google sign-in from taking over a pre-existing account. A reviewed account-linking workflow can be added later.

No Google redirect URI or Google client secret is used by this JavaScript callback ID-token flow. The only required Google value is `GOOGLE_CLIENT_ID`.

## Commands

```powershell
py -3.14 -m pip install -r requirements.txt
py -3.14 backend\manage.py migrate
py -3.14 backend\manage.py runserver
```

Run tests without real Google credentials or a real MySQL server:

```powershell
py -3.14 backend\manage.py test accounts --settings=config.settings_test
```
