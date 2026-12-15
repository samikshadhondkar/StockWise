# StockWise MySQL setup

## Confirmed mapping and migration boundary

No SQL DDL was supplied with this repository. The existing Node API does, however, prove that the deployed MySQL database already has an `admin_users` table with at least these columns:

| Django field | Existing column | Purpose |
|---|---|---|
| `admin_id` | `admin_id` | Primary key used in JWT subject claims |
| `username` | `username` | Existing admin username |
| `password` | `password_hash` | Existing password hash; Google-created users receive an unusable value |
| `full_name` | `full_name` | Display name |
| `email` | `email` | Email address |
| `is_active` | `is_active` | Active-account flag |

`backend/accounts/models.py` maps this table with `managed = False`. Django does not create, alter, drop, or replace it. Before production migration, run `DESCRIBE admin_users;` and confirm the field types, nullable rules, and unique indexes match these assumptions.

The safe new tables are:

| Table | Created by | Purpose |
|---|---|---|
| `google_identities` | `accounts.0001_initial` | One verified Google `sub` per `admin_users` record |
| `token_blacklist_outstandingtoken`, `token_blacklist_blacklistedtoken` | Simple JWT migrations | Refresh-token rotation and invalidation |
| Django content-type/session/auth support tables | Django migrations | Framework support; no `auth_user` table is created because StockWise uses the mapped custom user model |

The `google_identities.admin_id` foreign key requires `admin_users.admin_id` to be compatible. Take a database backup and review the actual table before running migrations. The wider product/inventory schema has not been supplied as DDL, so no Django CRUD model or destructive migration has been invented for it.

## Configure MySQL

1. Create or obtain a MySQL 8+ database and a least-privileged application user.
2. Give that user the privileges required for the existing StockWise tables and for Django to create/update its authentication support tables during `migrate`.
3. Fill `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST`, and `DB_PORT` in the root `.env`. `DB_ENGINE` remains `django.db.backends.mysql`.
4. If the provider requires TLS, download its CA certificate, store it outside source control, and set `DB_SSL_CA` to its absolute path.
5. Run the checks and migration:

```powershell
py -3.14 backend\manage.py check
py -3.14 backend\manage.py migrate --plan
py -3.14 backend\manage.py migrate
```

6. Sign in, then call `GET /api/health/database/` using `Authorization: Bearer ACCESS_TOKEN`. It returns only `available` or `unavailable`, never credentials or connection details.

Do not run `flush`, `reset_db`, `sqlflush`, table drops, or unreviewed schema changes against the production inventory database.
