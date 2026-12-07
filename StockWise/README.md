# StockWise

Inventory frontend for `Inventorydb` (plain HTML, CSS and JavaScript, no build step).

## Run it in VS Code
1. Unzip and open the `StockWise` folder in VS Code (File > Open Folder).
2. Install the **Live Server** extension, right-click `index.html` and choose **Open with Live Server**.
   (Double-clicking `index.html` also works.) The admin sign-in screen is the entry page; submitting the demo form opens the dashboard.

## Files
- `index.html` - admin sign-in entry page
- `dashboard.html` - inventory dashboard
- `css/styles.css` - styling, light and dark themes, animations
- `js/app.js` - tables, forms, dashboard, local inventory assistant, and sample data
- `js/admin-login.js` - sign-in form interactions

## Data
Records are saved in the browser's localStorage, so edits stay on this device only.
The seed data is in the `seed()` function in `js/app.js`. Use "Reset demo data" in the sidebar to restore it.
The dashboard assistant answers inventory, product, supplier, and sales questions using the records already loaded in this browser; it does not call an external AI service.
To connect the real MySQL database, replace `load()` and `save()` in `js/app.js` with `fetch()` calls to a backend API (Node/Express, Flask, etc.).
The admin sign-in screen is a frontend-only demo that continues to the dashboard with any valid email and non-empty password; connect an authentication backend before using it to protect administrator access.
