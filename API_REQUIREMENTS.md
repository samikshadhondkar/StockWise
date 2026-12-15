# StockWise API Requirements

**Status:** Provisional frontend-derived requirements; not a schema-verified contract.  
**Version prefix:** `/api/v1/`  
**Backend status:** No API calls, API client, or backend are present in the inspected frontend.

## Scope and evidence

The inspected repository contains a static frontend and a separate Angular shell that loads the dashboard JavaScript. They share the same inventory demo. The README and deployment guide explicitly state that authentication is simulated and inventory/account data is browser-local. The available archive contains only another copy of static frontend files. No supplied database DDL, ERD, migration, or schema document was found.

Accordingly:

- The 12 “entities” below are UI collections declared in `StockWise/js/app.js`; they are not confirmed database tables.
- Field names, visible inputs, UI-required fields, and apparent references are extracted from that frontend declaration and its forms. They do not prove database nullability, constraints, or foreign keys.
- No request below is an existing or implemented endpoint. All API URLs are proposed.
- The frontend currently has zero API endpoints and zero backend CRUD operations.

## Screens and feature groups analyzed

| Screen / route | Frontend behavior | API requirement |
|---|---|---|
| Landing (`/`, `/index.html`) | Marketing page; navigation to sign-in; static preview figures | None. The preview is static content, not live reporting. |
| Sign-in (`/#login`, `/login`) | Email/password form; Angular demo accepts any valid email and non-empty password; static page also asks for a display name | Real sign-in and current-user APIs are required before protected data is served. |
| Dashboard (`/dashboard.html`, plus hash views) | Dashboard KPIs, sales trend, inventory mix, low-stock alerts, recent sales and stock movements | Dashboard summary/report endpoints and paginated/filterable collection endpoints. |
| Resource views (12 collections) | Search, sortable table, reference dropdowns, add/edit modal, delete confirmation | List/detail/create/replace/partial-update/delete for each collection; search, ordering, pagination, and evidenced relationship filters. |
| Account tab: Profile | Displays account details/activity/stats; edits name, phone, store; email is read-only | Profile read/update; account summary and activity reads. Store selection should use a confirmed warehouse/location relation. |
| Account tab: Preferences | Edits low-stock and expiry thresholds, currency, date format, unit, time zone | Read/update preferences. Current dashboard uses a hard-coded 15-unit threshold rather than the saved threshold. |
| Account tab: Notifications | Six notification toggles | Read/update notification preferences. Delivery behavior is not present in the frontend. |
| Account tab: Security | Password change, active sessions, log out other devices, data export, account deletion confirmation | Password change, session listing/revocation, export; deletion is only a non-operative confirmation and needs product/schema approval. |
| Inventory assistant | Locally answers questions about inventory, products, suppliers, and sales; no remote AI service | No mandatory assistant endpoint if the client can use the reporting/list endpoints. A query endpoint is conditional if answers must cover all server-side records without downloading them. |
| Login/logout transition screens; Angular 404 | Presentation/navigation only | No independent data endpoint. |
| Angular dashboard: Reset demo data | Restores local demo seed records after confirmation | No production API endpoint. Keep this demo-only and hide/remove it when real server data is connected; never map it to a destructive production reset. |

Static and Angular versions are alternate shells, not separate business requirements. The static sign-in includes a name field absent from the Angular sign-in. The static dashboard bundle contains the Account view; the Angular dashboard bundle does not. The Angular shell additionally exposes **Reset demo data**, which only restores browser-local seed data. Authentication must not rely on the client-supplied name.

## Frontend collection-to-API mapping

The UI currently exposes generic add/edit/delete on each collection. Thus each is proposed with all six standard CRUD operations. List and detail paths below are provisional resource naming, not confirmed physical table names.

Common CRUD mapping for every listed resource:

| User action | Method and URL | Parameters/body | Response |
|---|---|---|---|
| Open/search/sort collection | `GET /api/v1/{resource}/` | `page`, `page_size`, `search`, `ordering`; entity-specific filters listed below | Paginated response with `results` |
| Open a record/reference | `GET /api/v1/{resource}/{id}/` | Path ID | One serialized resource |
| Add record | `POST /api/v1/{resource}/` | Writable fields listed below; server assigns ID | Created resource |
| Replace record | `PUT /api/v1/{resource}/{id}/` | Complete writable representation | Updated resource |
| Save selected fields | `PATCH /api/v1/{resource}/{id}/` | Changed writable fields only | Updated resource |
| Confirm deletion | `DELETE /api/v1/{resource}/{id}/` | Path ID | No content |

For entities with a display reference, the UI loads the referenced collection to build a dropdown and resolves IDs to names in tables. The API must return stable foreign-key IDs and support the indicated filters. The current UI does not show a detail-page route; detail reads are included as requested API completeness and for relationship/reference use.

| UI collection / proposed resource | Frontend key / apparent ID | Writable fields shown in the UI | UI-required field(s) | Evidenced relationship / list filters |
|---|---|---|---|---|
| Products `/products/` | `products` / `product_id` | `product_name`, `category_id`, `supplier_id`, `price`, `quantity`, `description` | `product_name` | `category_id`, `supplier_id` |
| Categories `/categories/` | `categories` / `category_id` | `category_name`, `category_code`, `description`, `gst_rate`, `aisle_number`, `status`, `created_date` | `category_name` | None shown |
| Dairy products `/dairy-products/` | `dairy` / `Product_ID` | `Product_Name`, `Category_ID`, `Supplier_ID`, `Purchase_Price`, `Selling_Price`, `Quantity`, `Expiry_Date` | `Product_Name` | Category and supplier references |
| Suppliers `/suppliers/` | `suppliers` / `supplier_id` | `supplier_name`, `contact_person`, `phone`, `email`, `address`, `city`, `registration_date` | `supplier_name` | Product supplier references |
| Customers `/customers/` | `customers` / `customer_id` | `customer_name`, `email`, `phone`, `address`, `city`, `customer_type` | `customer_name` | Sales and payment customer references |
| Employees `/employees/` | `employees` / `Employee_ID` | `First_Name`, `Last_Name`, `Gender`, `Phone_Number`, `Email_Address`, `Salary`, `Joining_Date` | `First_Name` | Sales employee reference; salary requires administrator-only access |
| Sales `/sales/` | `sales` / `sale_id` | `invoice_number`, `customer_id`, `employee_id`, `warehouse_id`, `sale_date`, `subtotal`, `discount_amount`, `tax_amount`, `total_amount`, `sale_status` | None in the UI | `customer_id`, `employee_id`, `warehouse_id`; sale line items refer to sales |
| Sale items `/sale-items/` | `sale-items` / `Sale_Item_ID` | `Sales_ID`, `Product_ID`, `Product_Name`, `Quantity`, `Unit_Price`, `Discount`, `Total_Amount` | None in the UI | `sale_id` (UI field `Sales_ID`), `product_id` (UI field `Product_ID`) |
| Purchase line items `/purchase-items/` | `purchases` / `purchase_item_id` | `purchase_id`, `product_id`, `quantity`, `unit_cost`, `discount`, `tax_amount`, `line_total` | None in the UI | `purchase_id` is a scalar grouping key; `product_id` is a product reference |
| Payments `/payments/` | `payments` / `Payment_ID` | `Customer_id`, `Payment_Date`, `Payment_Amount`, `Payment_Method`, `Payment_Status`, `Transaction_ID`, `Remarks` | None in the UI | Customer reference |
| Warehouses `/warehouses/` | `warehouses` / `WarehouseID` | `WarehouseName`, `Location`, `ManagerName`, `ContactNumber`, `Capacity`, `WarehouseStatus` | `WarehouseName` | Sales and stock movement references |
| Stock movements `/stock-movements/` | `stock-moves` / `TransactionID` | `ProductID`, `WarehouseID`, `TransactionType`, `Quantity`, `TransactionDate`, `Remarks` | None in the UI | Product and warehouse references |

**Naming normalization needed:** UI fields mix `snake_case`, PascalCase, and mixed case (for example `Customer_id`, `Sales_ID`, and `WarehouseID`). A consistent JSON contract should use `snake_case` and the frontend must map to it when API integration is added. Do not assume the names above match database column names.

### Resource-specific list parameters

All collection endpoints should support the common `page`, `page_size`, `search`, and `ordering` parameters. `search` should cover the visible columns and record identifier (the current UI searches all displayed values). `ordering` should allow only explicitly approved fields, with a leading `-` for descending order.

| Collection | Additional useful filters evidenced by the UI |
|---|---|
| Products | `category_id`, `supplier_id`; optional `low_stock=true` / `quantity_lte` for restock views |
| Categories | `status` |
| Dairy products | `category_id`, `supplier_id`, `expiry_before`, `expired` |
| Suppliers | `city` |
| Customers | `city`, `customer_type` |
| Employees | `gender` (only if confirmed as a schema field); restrict salary exposure |
| Sales | `customer_id`, `employee_id`, `warehouse_id`, `sale_status`, `date_from`, `date_to` |
| Sale items | `sale_id`, `product_id` |
| Purchase line items | `purchase_id`, `product_id` |
| Payments | `customer_id`, `payment_status`, `payment_method`, `date_from`, `date_to` |
| Warehouses | `status` |
| Stock movements | `product_id`, `warehouse_id`, `transaction_type`, `date_from`, `date_to` |

Filters are proposals derived from visible fields/relationships and should be finalized against the actual schema. Avoid adding unsupported filters as public contract.

## Custom requirements beyond basic CRUD

| Feature/action | Proposed endpoint(s) | Reason and expected data |
|---|---|---|
| Sign in / restore identity | `POST /api/v1/auth/login/`; `GET /api/v1/auth/me/` | Replace demo acceptance with server authentication and return the authenticated profile/permissions. |
| Refresh / sign out | `POST /api/v1/auth/refresh/`; `POST /api/v1/auth/logout/` | Renew and revoke the selected authentication mechanism. |
| Dashboard cards | `GET /api/v1/dashboard/summary/` | Sales revenue, inventory value, units, product count, and restock count. Current cards derive from products and sales; cancelled sales are excluded. |
| Dashboard chart | `GET /api/v1/reports/sales-trend/` | Daily revenue series for a selected range; exclude cancelled invoices as current code does. |
| Inventory mix | `GET /api/v1/reports/inventory-by-category/` | Category-level current inventory value for the dashboard donut/legend. |
| Restock section | `GET /api/v1/reports/restock-alerts/` | Low-stock products with supplier name/phone for the dashboard; threshold must be defined consistently. |
| Latest records | `GET /api/v1/reports/recent-sales/`; `GET /api/v1/reports/recent-stock-movements/` | Dashboard’s latest five sales and movements. |
| Account/profile | `GET/PATCH /api/v1/account/profile/`; `GET /api/v1/account/summary/`; `GET /api/v1/account/activity/` | Current profile, visible account statistics, and recent activity. Summary/activity are currently hard-coded demo values. |
| Preferences and notification toggles | `GET/PATCH /api/v1/account/preferences/` | Persist stock thresholds, display options, and six notification preferences. |
| Password update | `POST /api/v1/auth/password/change/` | Current/new password flow. Never return or store passwords in frontend data. |
| Sessions | `GET /api/v1/auth/sessions/`; `DELETE /api/v1/auth/sessions/others/` | List active sessions and revoke other sessions. Each session must be scoped to the authenticated user. |
| Data export | `GET /api/v1/account/export/` | Download the authenticated user's authorized account/inventory data; format and privacy scope need confirmation. |
| Account deletion | `DELETE /api/v1/account/` | **Conditional/unapproved:** button opens a warning, but current confirmation explicitly does not delete anything. Confirm product behavior, retention, and schema cascade rules before specifying/implementing. |
| Assistant | No required endpoint in current implementation. Conditional `POST /api/v1/assistant/queries/` only if server-side natural-language answers are a product requirement. | The existing assistant is deterministic browser-local logic, not an external AI integration. |

Dashboard chart range values observed in the UI are `range=7|30|all`; `threshold` is optional only if the server preference is not authoritative; `limit` for recent lists defaults to `5` and must be bounded by the API. Use `date_from` / `date_to` only if the chart later offers arbitrary date ranges.

## Authentication, authorization, and error handling

- Require authentication for all inventory, dashboard, report, profile, preference, session, and export endpoints. Public landing content does not need an API.
- The login screen says administrator-only; enforce authorization on the server, not by hiding frontend routes. Restrict employee salary and account/session management to roles explicitly approved by the schema/product owner.
- The UI displays only administrator permissions, hard-coded; it is not evidence of a role/permission database design.
- Choose either secure server-managed session authentication or an approved token flow before implementation. If using browser cookies, use HTTPS, `HttpOnly`, `Secure`, and appropriate `SameSite`/CSRF protections. Do not store long-lived secrets in browser local storage.
- Validate all input server-side, including foreign keys, quantities, money, status transitions, and permission scope. UI validation is not a security boundary.
- Use standard JSON validation errors and meaningful `401`, `403`, `404`, `409`, and `429` responses. Do not return password hashes, secrets, or unrestricted internal tables.
- Determine delete/soft-delete behavior, uniqueness, nullable fields, and transaction rules from the supplied schema before finalizing write contracts.

## Pagination and response conventions

Recommended DRF `PageNumberPagination` response:

```json
{
  "count": 42,
  "next": "https://api.example.test/api/v1/products/?page=2",
  "previous": null,
  "results": [
    {
      "product_id": 101,
      "product_name": "Example product",
      "category_id": 3,
      "supplier_id": 8,
      "price": "12.50",
      "quantity": 20,
      "description": "Example"
    }
  ]
}
```

Use `page=1` by default, a documented `page_size` default (recommended 25), and a server-enforced maximum (recommended 100). Serialize monetary/decimal values as decimal strings, dates as ISO 8601, and IDs consistently. For creates/updates, return the saved representation. Use `204 No Content` for successful DELETE. The final field types and required/null rules await the schema.

## Verification snapshot

- Page types reviewed: 6 functional screen types (landing, sign-in, dashboard, login transition, logout transition, not-found); the static dashboard includes 12 collection views plus dashboard and account views. The Angular dashboard includes the 12 collections and dashboard, but lacks the account view.
- Frontend collections reviewed: 12.
- Supplied database tables analyzed: **0** (schema not present).
- Existing API endpoints found: **0**.
- Proposed collection CRUD coverage: **12/12 collections × 6 operations = 72/72 (100%)**, as a documentation proposal only; implemented API CRUD coverage is **0%**.
- Additional proposed endpoint operations: 4 auth/current-user, 10 account/security/export, and 6 dashboard/report operations. Account deletion remains conditional.
- Relationship endpoints as separate operations: none required by current screens; list filters and returned related IDs support the displayed references. Nested sale-item retrieval may be added after schema confirmation.
- Schema constraints, exact table count, field nullability, primary/foreign keys, unique rules, and delete behavior remain unverified.
