# StockWise API Gap Report

**Overall finding:** The frontend is currently a browser-local demo with no API integration. The requested database schema was not supplied, so database-to-frontend verification is incomplete and all entity-to-table mappings remain provisional.

## Executive counts

| Measure | Result |
|---|---:|
| Functional screen types reviewed | 6: landing, sign-in, dashboard, login transition, logout transition, not-found |
| Static dashboard internal views | 14: 12 resource collections, dashboard, account |
| Angular dashboard internal views | 13: 12 resource collections and dashboard; Account is absent |
| Frontend collection configurations | 12 |
| Supplied/verified database tables | 0 (schema absent) |
| Existing API endpoints identified | 0 |
| Existing backend CRUD operations | 0 |
| Proposed collection CRUD operations | 72 (12 collections × 6 operations) |
| Proposed custom core operations | 20 (4 auth/current-user + 10 account/security/export + 6 dashboard/report) |
| Proposed core operations total | 92 |
| Proposed collection CRUD coverage | 100% of the 12 UI collections in the proposed spec; 0% implemented |
| Schema-backed CRUD coverage | Not calculable until schema is supplied |
| Conditional operations excluded from core total | Account deletion; optional assistant query |

“Page” counts treat the alternate static and Angular shells as duplicate implementations of the same feature. The dashboard’s internal fragment views are itemized separately.

## Critical gaps

### 1. No API layer or live persistence

- No `fetch`, Axios, Angular `HttpClient`, base URL, endpoint constants, API services, or backend environment configuration were found in the application source.
- Inventory records are loaded, seeded, and saved in browser `localStorage` (`stockwise.db.v2`). Account preferences are browser-local (`stockwise.account`); sign-in display values are in `sessionStorage`.
- Data is not shared across users/devices and client-side storage is not an authorization boundary.
- All 12 visible collections currently support local search/sort/add/edit/delete only. No server CRUD endpoint exists.
- The Angular shell includes a “Reset demo data” action that restores only browser-local seed records. It must not be connected to a production data reset API.

### 2. Schema is absent; no reliable DB comparison is possible

The JavaScript `SCHEMA` declaration is a UI form/table definition, not the supplied database design. Consequently, the following are unresolved:

- Actual table names/count, field names/types, primary keys, foreign keys, nullability, defaults, unique/index constraints, and deletion rules.
- Whether the twelve UI collections map one-to-one to physical tables.
- Whether any account/settings/activity/session entities exist.
- Whether the UI’s apparent foreign-key references correspond to real FK constraints.

Do not label the candidate entities as confirmed database tables or design migrations from this report alone.

## Missing API requirements

Every item below is missing today (not implemented). The requirements are proposed based on the UI.

### Collection CRUD and list capabilities

Full list/detail/create/PUT/PATCH/DELETE coverage is required for:

1. Products
2. Categories
3. Dairy products
4. Suppliers
5. Customers
6. Employees
7. Sales
8. Sale items
9. Purchase line items (frontend “Purchases” view)
10. Payments
11. Warehouses
12. Stock movements

For each collection, list APIs need page-number pagination, search across visible columns, allowlisted sort/order fields, and the relationship/status/date filters listed in `API_REQUIREMENTS.md`. The current frontend downloads local collections and has no pagination. For a server-backed implementation, do not require loading unbounded tables into the browser.

### Authentication and account/security

- Missing real login, logout, current-user, and refresh endpoints. Current sign-in accepts demo credentials and does not authenticate.
- Missing profile read/update, profile summary, activity, preferences, notification settings, password-change, active-session listing/revocation, and secure data export APIs.
- “Log out other devices” currently only removes sample session entries from local storage; it does not revoke server sessions.
- Password update is explicitly demo-only and sends/stores nothing.
- Account deletion is not implemented: confirmation text expressly says it will not delete the account. Treat the endpoint as conditional until product policy and schema cascade/retention behavior are approved.

### Dashboard/reporting

Missing custom read endpoints for:

- Summary KPIs: sales revenue, inventory value, units, product count, restock count.
- Sales revenue trend by selected time range.
- Inventory value by category.
- Restock alert list with supplier contact details.
- Recent sales and recent stock movements.

The current data is computed client-side. Cancelled sales are excluded from revenue; inventory value uses product quantity × selling price. Confirm those business definitions before API approval.

### Relationships and referential integrity

The UI references category/supplier from products and dairy products; customer/employee/warehouse from sales; sale/product from sale items; product from purchase lines; customer from payments; and product/warehouse from stock movements. List/dropdown data is resolved using client-loaded collections.

Missing server-side support includes:

- Returning stable related IDs and display data, with filters for referenced IDs.
- Validating references on writes and enforcing permission/tenant boundaries.
- A confirmed sale-to-line-item relation and any desired nested read (`GET /sales/{id}/items/`).
- Clarification whether `purchase_id` refers to a real purchase-header entity (none is shown).
- Clarification whether account “store” maps to a warehouse; current choices are free-standing hard-coded names.

No separate many-to-many relationship or junction is demonstrated by the UI. Do not invent one.

## Data/API inconsistencies and risks

| Finding | Evidence | Suggested correction / decision |
|---|---|---|
| Demo authentication | Static page stores a name/email in session storage; Angular `openDashboard()` navigates after a timer and does not call an API. | Integrate real server auth before protecting inventory or account data; make server identity authoritative. |
| Duplicate product concepts | `products` and `dairy` are separate editable collections with overlapping product/category/supplier/quantity data. | Confirm whether these are separate tables, a product type, or legacy duplicated data before endpoint/schema approval. |
| Purchases lacks header | UI calls the list “Purchase Items”; fields include `purchase_item_id` and `purchase_id` but no supplier/date/status. | Map to a line-item resource and confirm the purchase header/table relationship from the supplied schema. |
| Mixed field casing | UI uses `product_id`, `Product_ID`, `Sales_ID`, `Customer_id`, `WarehouseID`, etc. | Standardize external JSON to `snake_case` and explicitly map the old UI field names during integration. |
| Local stock arithmetic is incomplete | Stock movement creation adjusts product quantity only for IN/OUT; edit/delete and some movement types do not consistently reconcile stock. | Define and implement transactional server-side ledger/inventory rules; test transfer, adjustment, edit, delete, and concurrent updates. |
| Threshold mismatch | Dashboard uses constant 15; account preference defaults low-stock threshold to 10 and does not update that constant. | Choose one source of truth (prefer account/store preference if schema supports it) and return applied threshold in report responses. |
| Profile/store not relational | Account store dropdown contains static labels, no warehouse IDs. | Confirm a warehouse relation; use IDs and fetch authorized warehouses if required. |
| Account summaries are mock values | Account statistics, activity, active sessions, role and permissions are hard-coded sample data. | Back with authorized endpoints or remove/label until real data exists; do not report sample values as real. |
| Dashboard values are derived | Sales and inventory metrics are calculated from all local records. | Define server aggregation rules, date range/time zone, valuation method, and treatment of cancelled/pending records. |
| Employee salary exposure | Salary is visible and editable in employee table for the administrator UI. | Enforce role-based authorization and field-level read/write permissions server-side. |
| Destructive actions lack server semantics | Generic collection delete is local; account deletion explicitly does nothing. | Confirm soft/hard delete, referential integrity, audit, retention, confirmation, and restore policies. |
| Chat is local-only | Assistant uses hard-coded keyword matching against current browser arrays; no remote AI integration. | Keep client behavior if feasible, or define the optional assistant endpoint only if server-wide natural-language queries are desired. |
| Dashboard bundles have feature drift | Static `StockWise/js/app.js` includes Account/profile/preferences/security; the Angular `public/js/app.js` bundle does not. Angular alone exposes Reset demo data. | Pick and maintain one supported dashboard implementation, or keep the API contract shared and document Account as unavailable in Angular until that UI is ported. Keep reset demo-only. |

## Duplicate/inconsistent endpoint definitions

- No existing endpoint definitions were found, so no duplicate or inconsistent API URLs/methods exist to reconcile.
- Static and Angular implementations are alternate shells with shared data concepts but different dashboard/account behavior; neither defines API endpoints.
- The frontend uses both `products` and `dairy` entity concepts, and labels line items as purchases; these are data/resource naming ambiguities, not duplicate endpoint paths yet.

## CRUD coverage assessment

| Coverage interpretation | Result |
|---|---:|
| Existing API CRUD operations among the 72 operations for 12 frontend collections | 0/72 = **0%** |
| Operations specified in the proposed endpoint inventory for those 12 collections | 72/72 = **100%** |
| Actual database tables with appropriate API coverage | **Unknown / not measurable** (no database schema supplied) |

The 100% figure measures only that each frontend collection has a proposed six-operation CRUD contract. It does not mean endpoints exist, nor that all actual database tables are covered. Read-only/internal tables should not automatically receive public CRUD endpoints.

## Missing custom business endpoints

Core proposed custom requirements not present in the frontend today:

- Authentication lifecycle/current user (4 operations).
- Dashboard summary, sales trend, inventory-by-category, restock alerts, recent sales, recent movements (6 operations).
- Account profile, summary, activity, preferences/notification settings, password change, session management, export (10 operations).

Conditional:

- Account deletion is visibly offered but intentionally non-functional; resolve policy before exposing it.
- An assistant query endpoint is not required by the existing local assistant, but may be needed if server-side whole-dataset answers are expected.

## Required next steps before backend development

1. Supply the authoritative database schema/ERD/DDL, including constraints and relationship rules.
2. Reconcile all 12 frontend collections and fields to actual tables/columns; resolve `dairy` duplication and purchase header/line-item structure.
3. Approve business rules for stock movement posting, transaction totals, report metrics, status transitions, account/store mapping, and deletion.
4. Decide authentication strategy and role/field-level access, especially employee salary and account/session endpoints.
5. Confirm report range choices, pagination defaults, search/order allowlists, and whether assistant queries remain client-side.
6. Approve the four API documents after replacing provisional labels/fields with schema-verified mappings.

Until steps 1–4 are complete, this is a useful frontend integration specification but not an authoritative database-aligned backend contract.
