# StockWise Frontend-to-Schema Mapping

**Schema verification status: BLOCKED — no database schema was supplied in the inspected workspace.**

This document maps frontend evidence to provisional API resources. It does **not** certify database tables, columns, keys, constraints, nullability, or relationships. The frontend's JavaScript object named `SCHEMA` defines table display/form metadata only; sample records are stored in browser `localStorage` and are not a database schema.

## Schema source audit

| Evidence source | Finding |
|---|---|
| Repository files and supplied `StockWise-frontend (3).zip` | No SQL DDL, ERD, database export, Django schema, or migration files identified. The archive contains static frontend files only. |
| `StockWise/js/app.js` | Declares 12 UI collection configurations and seeded browser-only records. |
| `StockWise/README.md` and `deployment.md` | State that there is no API server; inventory/account demo data is browser-local. |
| Angular app sources | Sign-in is demo-only; dashboard JavaScript is loaded into the Angular shell. No HTTP API integration is configured. |

**Verified supplied database tables:** 0.  
**Frontend collections inferred:** 12.  
**Actual foreign keys/constraints verified:** 0. All candidate references below are UI-level evidence only.

## Table-by-table provisional mapping

UI key names and source field casing are preserved in the evidence column. The API field/resource names are a recommended normalized contract and must be reconciled with the actual schema.

| UI collection | Candidate schema entity (unverified) | Frontend primary-key label | Candidate columns shown | Candidate relationships evidenced in UI | Required API coverage |
|---|---|---|---|---|---|
| `products` | Product/catalog table | `product_id` | `product_name`, `category_id`, `supplier_id`, `price`, `quantity`, `description` | `category_id` → category display; `supplier_id` → supplier display | Full CRUD; search/order/page; filter by category/supplier; dashboard/report reads |
| `categories` | Category table | `category_id` | `category_name`, `category_code`, `description`, `gst_rate`, `aisle_number`, `status`, `created_date` | Product/category display reference | Full CRUD; search/order/page |
| `dairy` | Dairy/perishable product table or product subtype | `Product_ID` | `Product_Name`, `Category_ID`, `Supplier_ID`, `Purchase_Price`, `Selling_Price`, `Quantity`, `Expiry_Date` | Category and supplier references | Full CRUD; expiry and category/supplier filtering |
| `suppliers` | Supplier table | `supplier_id` | `supplier_name`, `contact_person`, `phone`, `email`, `address`, `city`, `registration_date` | Products/dairy reference supplier | Full CRUD; search/order/page |
| `customers` | Customer table | `customer_id` | `customer_name`, `email`, `phone`, `address`, `city`, `customer_type` | Sales and payments reference customer | Full CRUD; search/order/page |
| `employees` | Employee/staff table | `Employee_ID` | `First_Name`, `Last_Name`, `Gender`, `Phone_Number`, `Email_Address`, `Salary`, `Joining_Date` | Sales reference employee | Full CRUD; salary protected by authorization |
| `sales` | Sales/invoice table | `sale_id` | `invoice_number`, `customer_id`, `employee_id`, `warehouse_id`, `sale_date`, `subtotal`, `discount_amount`, `tax_amount`, `total_amount`, `sale_status` | Customer, employee, warehouse references; sale items refer to sales | Full CRUD; filters by references/status/date; dashboard/report reads |
| `sale-items` | Sales line-item table | `Sale_Item_ID` | `Sales_ID`, `Product_ID`, `Product_Name`, `Quantity`, `Unit_Price`, `Discount`, `Total_Amount` | Sales and product references; product name/price may be snapshots | Full CRUD; filter by sale/product; optional nested sale item read |
| `purchases` | Purchase line-item table (UI label: “Purchase Items”) | `purchase_item_id` | `purchase_id`, `product_id`, `quantity`, `unit_cost`, `discount`, `tax_amount`, `line_total` | Product reference; `purchase_id` appears as scalar grouping key | Full CRUD; filter by purchase/product; purchase-header entity is not evidenced |
| `payments` | Customer payment table | `Payment_ID` | `Customer_id`, `Payment_Date`, `Payment_Amount`, `Payment_Method`, `Payment_Status`, `Transaction_ID`, `Remarks` | Customer reference | Full CRUD; filter by customer/method/status/date |
| `warehouses` | Warehouse/location table | `WarehouseID` | `WarehouseName`, `Location`, `ManagerName`, `ContactNumber`, `Capacity`, `WarehouseStatus` | Sales and stock movements reference warehouse; account store selector may relate to warehouse but currently uses hard-coded names | Full CRUD; search/order/page |
| `stock-moves` | Inventory movement/transaction table | `TransactionID` | `ProductID`, `WarehouseID`, `TransactionType`, `Quantity`, `TransactionDate`, `Remarks` | Product and warehouse references | Full CRUD; filter by references/type/date; define atomic stock effects |

## Relationship diagram inferred from UI only

```text
Category 1 ── * Product
Supplier 1 ── * Product
Category 1 ── * Dairy product
Supplier 1 ── * Dairy product
Customer 1 ── * Sale
Employee 1 ── * Sale
Warehouse 1 ── * Sale
Sale 1 ── * Sale item
Product 1 ── * Sale item
Product 1 ── * Purchase line item
Customer 1 ── * Payment
Product 1 ── * Stock movement
Warehouse 1 ── * Stock movement
```

These are inferred from dropdown configuration/reference rendering and must not be treated as database foreign keys until the schema confirms them. The UI reveals no many-to-many junction except relationships that could be represented through line-item tables. It does not expose a purchase-header form/table, payment-to-sale relationship, supplier-to-purchase relationship, or account-to-warehouse foreign key.

## Required schema questions before approval

1. Is `dairy` a separate physical entity or a category/subtype of `products`? The UI maintains separate collections but overlaps fields and behavior.
2. Is `purchases` a purchase-line table, and where are purchase header fields such as supplier/date/status stored? No header entity is shown.
3. Are `Sales_ID` / `sale_id`, `Product_ID` / `product_id`, and other mixed-case fields actual column names or frontend-only labels?
4. Which fields are primary/foreign keys, nullable, generated, unique, indexed, or constrained? The frontend declares none of these reliably.
5. Are sale `Product_Name`, `Unit_Price`, totals, and purchase line totals immutable snapshots or derived values?
6. What is the correct stock ledger behavior for create/edit/delete of `IN`, `OUT`, `TRANSFER`, and `ADJUSTMENT` movements? Current browser logic only changes product stock on selected create cases.
7. Are warehouse/account-store choices actual warehouses? Current choices are hard-coded labels with no IDs.
8. What are the permitted values and transition rules for category, sale, payment, warehouse, and transaction statuses?
9. What are the actual deletion, cascade/restrict, archival, and audit policies?
10. Which roles can read/write employee salaries, account settings, sessions, exports, or other sensitive data?
11. Is `low_stock_threshold` per account, warehouse, product, or global? UI preference currently does not drive the fixed 15-unit dashboard threshold.
12. Do existing tables include preferences, notifications, sessions, activity, or account profile attributes? Those are UI concepts, not evidenced schema entities; do not add tables solely from this document.

## API coverage mapping

| Frontend capability | Candidate entities | Required API |
|---|---|---|
| Product/catalog and partner CRUD | Products, categories, dairy, suppliers, customers, employees | Six CRUD operations per resource; paginated search/order and required reference filters |
| Transaction entry and review | Sales, sale items, purchase line items, payments | Six CRUD operations per resource; filters by referenced IDs/status/date |
| Warehouse inventory tracking | Warehouses, stock movements, products | Six CRUD operations per resource; atomic server stock rules and reporting |
| Reference dropdowns and readable relationships | Categories, suppliers, customers, employees, warehouses, products, sales | Authenticated list/detail responses with stable related IDs and supported filters |
| Dashboard/reporting | Products, categories, sales, sale items as confirmed, stock movements | Summary, sales trend, inventory by category, restock, latest sales/movements |
| Account/security | User/account and optional preferences/session/activity entities (all unverified) | Profile/preferences/summary/activity reads and updates; password/session/export operations |
| Authentication | User/auth provider (not visible as a frontend table) | Login, refresh, logout, current-user APIs; do not expose auth internals as CRUD |

Do not create database tables or public CRUD endpoints for account preferences, notifications, activity, sessions, or assistant data without matching the actual schema and business design. They are API behaviors suggested by the UI and may be implemented using existing identity/provider infrastructure.
