# StockWise API Endpoint Inventory

**All endpoints below are proposed, not implemented.** The frontend currently contains no API client or endpoint definitions. The inventory is based on the visible frontend data/forms; the database schema was not supplied, so resource names and fields require schema-owner confirmation.

## Conventions

- Base path: `/api/v1/`; trailing slash on all paths.
- JSON request/response bodies; UTF-8.
- Authenticated endpoints require the selected server-managed session or token scheme.
- Collection `GET` uses DRF page-number pagination: `?page=1&page_size=25`; max page size recommended 100. Common optional query parameters: `search`, `ordering`. Search current visible fields and ID; allowlisted `ordering` fields only, with `-field` descending.
- Collection filters are listed per resource below. Unknown filters should be rejected or handled consistently, not silently misinterpreted.
- IDs are assigned by the server. Do not send primary keys on create unless the confirmed schema/API explicitly permits it.
- Recommended JSON uses normalized `snake_case`; map the current mixed-case UI keys at the frontend boundary.
- Common success codes: list/detail `200`; create `201`; PUT/PATCH `200`; DELETE `204`. Common errors: `400` invalid input, `401` unauthenticated, `403` forbidden, `404` missing record, `409` conflicting uniqueness/state, `429` throttled.
- Field types, required/nullability, uniqueness and delete policy are unverified pending the actual schema.

### Shared response shapes

Paginated list:

```json
{
  "count": 2,
  "next": null,
  "previous": null,
  "results": [{ "id": 1 }]
}
```

Detail/create/update: one resource object with its server ID and normalized fields. Invalid writes should return a field-keyed `400` body, e.g. `{"product_name":["This field is required."]}`. Successful DELETE returns no body.

## Authentication

| Endpoint | Purpose and request | Response | Status / access |
|---|---|---|---|
| `POST /api/v1/auth/login/` | Authenticate. Body: `{"email":"user@example.com","password":"..."}`. Static frontend additionally collects display name; do not treat it as trusted identity. | Authenticated user/profile and chosen session/token result. Never return credentials. | `200`, `400`, `401`, `429`; public |
| `POST /api/v1/auth/refresh/` | Refresh the chosen token/session where the auth strategy supports it. Request shape depends on selected strategy. | Refreshed auth result. | `200`, `400`, `401`; authenticated/refresh credential |
| `POST /api/v1/auth/logout/` | Revoke current session/token. | `{"detail":"Logged out."}` or `204`; choose one consistent contract. | `200` or `204`, `401`; authenticated |
| `GET /api/v1/auth/me/` | Load current authenticated identity and effective permissions. | `{"id":1,"name":"...","email":"...","role":"...","permissions":[]}` | `200`, `401`; authenticated |

Registration is **not** evidenced by the UI; do not add a public registration endpoint without a separate product requirement.

## Catalog and partners

Every CRUD row below means the following six endpoints for the indicated resource:

```text
GET    /api/v1/{resource}/             List, search, filter, sort, paginate
GET    /api/v1/{resource}/{id}/        Retrieve one
POST   /api/v1/{resource}/             Create
PUT    /api/v1/{resource}/{id}/        Full replacement
PATCH  /api/v1/{resource}/{id}/        Partial update
DELETE /api/v1/{resource}/{id}/        Delete (policy TBD from schema)
```

All require authentication and module-appropriate permissions. List/detail responses return the resource fields described below; create/PUT require the full writable field set; PATCH accepts any subset. For all, statuses follow the shared conventions.

| Resource and six endpoint paths | Request fields exposed by current form (UI-required marked **required**) | Query filters |
|---|---|---|
| `/products/` and `/products/{id}/` | `product_name` **required**, `category_id`, `supplier_id`, `price`, `quantity`, `description` | `category_id`, `supplier_id`, `low_stock`, `quantity_lte` |
| `/categories/` and `/categories/{id}/` | `category_name` **required**, `category_code`, `description`, `gst_rate`, `aisle_number`, `status`, `created_date` | `status` |
| `/dairy-products/` and `/dairy-products/{id}/` | `product_name` **required**, `category_id`, `supplier_id`, `purchase_price`, `selling_price`, `quantity`, `expiry_date` | `category_id`, `supplier_id`, `expiry_before`, `expired` |
| `/suppliers/` and `/suppliers/{id}/` | `supplier_name` **required**, `contact_person`, `phone`, `email`, `address`, `city`, `registration_date` | `city` |
| `/customers/` and `/customers/{id}/` | `customer_name` **required**, `email`, `phone`, `address`, `city`, `customer_type` | `city`, `customer_type` |
| `/employees/` and `/employees/{id}/` | `first_name` **required**, `last_name`, `gender`, `phone_number`, `email_address`, `salary`, `joining_date` | `gender` only if supported by schema |

Employee salary must not be exposed to a role that lacks permission. Exact fields accepted in create/update requests must be checked against the actual schema; the table reflects visible UI fields only.

## Transactions and warehousing

| Resource and six endpoint paths | Request fields exposed by current form (UI-required marked **required**) | Query filters |
|---|---|---|
| `/sales/` and `/sales/{id}/` | `invoice_number`, `customer_id`, `employee_id`, `warehouse_id`, `sale_date`, `subtotal`, `discount_amount`, `tax_amount`, `total_amount`, `sale_status` | `customer_id`, `employee_id`, `warehouse_id`, `sale_status`, `date_from`, `date_to` |
| `/sale-items/` and `/sale-items/{id}/` | `sale_id`, `product_id`, `product_name`, `quantity`, `unit_price`, `discount`, `total_amount` | `sale_id`, `product_id` |
| `/purchase-items/` and `/purchase-items/{id}/` | `purchase_id`, `product_id`, `quantity`, `unit_cost`, `discount`, `tax_amount`, `line_total` | `purchase_id`, `product_id` |
| `/payments/` and `/payments/{id}/` | `customer_id`, `payment_date`, `payment_amount`, `payment_method`, `payment_status`, `transaction_id`, `remarks` | `customer_id`, `payment_method`, `payment_status`, `date_from`, `date_to` |
| `/warehouses/` and `/warehouses/{id}/` | `warehouse_name` **required**, `location`, `manager_name`, `contact_number`, `capacity`, `warehouse_status` | `status` |
| `/stock-movements/` and `/stock-movements/{id}/` | `product_id`, `warehouse_id`, `transaction_type`, `quantity`, `transaction_date`, `remarks` | `product_id`, `warehouse_id`, `transaction_type`, `date_from`, `date_to` |

Important behavior requirements:

- The current browser code changes product quantity on stock movement create for `IN` and `OUT`, but not consistently for transfer/adjustment and not on edit/delete. Do not reproduce this as unverified client-side arithmetic. Define atomic server-side stock effects, validation, and audit behavior after reviewing the schema/business rules.
- Sale item entry copies product name and unit price into the form. Decide whether those are immutable transaction snapshots or server-derived values; do not trust client-calculated totals.
- The UI collection called “Purchases” is explicitly labeled “Purchase Items” and has a `purchase_item_id` plus `purchase_id`. A purchase-header endpoint/table is not evidenced. `/purchase-items/` is deliberately used to avoid implying a `purchases` header resource.
- Optional relationship route after schema confirmation: `GET /api/v1/sales/{sale_id}/items/`, equivalent to `/api/v1/sale-items/?sale_id={sale_id}`.

## Dashboard and reports

These are custom read-only endpoints derived from actual dashboard calculations. Require authentication and permission to view the corresponding data.

| Endpoint | Purpose / query parameters | Response fields | Status |
|---|---|---|---|
| `GET /api/v1/dashboard/summary/` | Dashboard KPI cards. Optional date range only if dashboard product behavior is confirmed. | `sales_revenue`, `inventory_value`, `units_on_hand`, `product_count`, `restock_alert_count`, and the threshold used. Exclude cancelled sales from revenue as current UI does. | `200`, `401`, `403` |
| `GET /api/v1/reports/sales-trend/` | Revenue chart. `range=7|30|all` (matches current controls). | `range`, `currency`, `points:[{"date":"YYYY-MM-DD","revenue":"0.00"}]`, `total_revenue`, `average_per_day`, `days_with_sales`. | `200`, `400`, `401`, `403` |
| `GET /api/v1/reports/inventory-by-category/` | Inventory-value donut. | `total_value`, `categories:[{"category_id":1,"category_name":"...","inventory_value":"0.00","percentage":0}]` | `200`, `401`, `403` |
| `GET /api/v1/reports/restock-alerts/` | Low-stock list with supplier contact. `threshold` optional only if server preference is not authoritative; `page`, `page_size`. | Paginated `results` including `product_id`, `product_name`, `quantity`, threshold and permitted supplier contact fields. | `200`, `400`, `401`, `403` |
| `GET /api/v1/reports/recent-sales/` | Latest sales; `limit` default 5, bounded. | `results` with invoice, customer display name, date, total, status. | `200`, `400`, `401`, `403` |
| `GET /api/v1/reports/recent-stock-movements/` | Latest stock changes; `limit` default 5, bounded. | `results` with movement ID, product display name, type, quantity, date, remarks. | `200`, `400`, `401`, `403` |

All report money values should be decimal strings. The UI computes current inventory value as quantity × product selling price; whether that is the correct business valuation is a product/schema decision.

## Account, preferences, and security

| Endpoint | Purpose and request | Expected response | Status / access |
|---|---|---|---|
| `GET /api/v1/account/profile/` | Read current profile. | `id`, `name`, `email`, `phone`, optional confirmed `warehouse_id`/store association, role display | `200`, `401`, `403`; self |
| `PATCH /api/v1/account/profile/` | Update editable `name`, `phone`, and confirmed store/warehouse ID. Email is read-only in the current UI. | Updated profile | `200`, `400`, `401`, `403`; self |
| `GET /api/v1/account/summary/` | Read profile cards/statistics. | `sales_recorded`, `purchases_added`, `products_managed`, `last_login`, `member_since` | `200`, `401`, `403`; self |
| `GET /api/v1/account/activity/` | Recent activity list; `page`, `page_size`. | Paginated activity entries, each with type, summary, timestamp | `200`, `401`, `403`; self |
| `GET /api/v1/account/preferences/` | Read stock alert, display, and notification settings. | `stock_alerts`, `display`, `notifications` objects | `200`, `401`, `403`; self |
| `PATCH /api/v1/account/preferences/` | Partial update of `stock_alerts.low_stock_threshold`, `stock_alerts.expiry_warning_days`, display currency/date format/unit/time zone, and six notification booleans. | Updated preferences | `200`, `400`, `401`, `403`; self |
| `POST /api/v1/auth/password/change/` | Body: `{"current_password":"...","new_password":"..."}`. Repeat-password is client confirmation and must not be sent. | Confirmation only; no password values | `200`, `400`, `401`, `403`, `429`; self |
| `GET /api/v1/auth/sessions/` | List sessions for current user. | `results:[{"id":"...","device":"...","last_active":"...","current":true}]`; expose only approved metadata | `200`, `401`, `403`; self |
| `DELETE /api/v1/auth/sessions/others/` | Revoke all sessions except current. | `{"revoked_count":1}` or `204`; select one contract | `200` or `204`, `401`, `403`; self |
| `GET /api/v1/account/export/` | Download authorized account/inventory export. Specify format via `?format=json` only if more than one format is offered. | Download response with appropriate content type/disposition | `200`, `401`, `403`, `429`; self |
| `DELETE /api/v1/account/` | **Conditional, not approved:** account-delete button currently states no deletion occurs. Require explicit product decision, re-authentication/confirmation and schema cascade/retention policy. | If approved, confirmation/status only | Not part of committed contract until approved |

The current UI's administrator permissions, account stats, activity, active sessions, and store options are sample/static values. Do not seed or treat them as real user data.

The Account view is in the static dashboard bundle; the separate Angular dashboard bundle does not currently expose it. The API contract remains useful if Account is added to that shell, but those endpoints are not currently called by the Angular UI.

## Demo-only data reset

The Angular shell has a **Reset demo data** button that restores the browser-local seeded collections. This is not a backend data-management requirement and has no API endpoint. Hide/remove or explicitly disable this control when switching to real server data; do not provide a production-wide reset endpoint for this demo action.

## Conditional assistant endpoint

The assistant currently answers deterministically from the browser's loaded data. This does not require a separate API if client-side logic is retained and receives sufficient report/list data. If a server-side assistant/query service is explicitly required, propose:

| Endpoint | Request | Response | Status / access |
|---|---|---|---|
| `POST /api/v1/assistant/queries/` | `{"question":"Which products need restocking?"}` (max 240 chars, matching current input limit) | `{"answer":"...","sources":[{"type":"product","id":1}]}` | `200`, `400`, `401`, `403`, `429`; authenticated |

This is conditional and is not included in the core endpoint count.

## CRUD inventory and counts

The six standard paths above apply to all 12 frontend collections: products, categories, dairy products, suppliers, customers, employees, sales, sale items, purchase line items, payments, warehouses, and stock movements. That is **72 proposed collection CRUD operations**. Add 4 auth/current-user operations and 6 dashboard/report operations plus 10 account/security/export operations for **92 core proposed endpoint operations**. The account-delete endpoint is conditional and the assistant endpoint is optional; neither is counted in the 92.

No endpoint is marked implemented. Actual coverage today is **0/92** because no backend/API is configured.
