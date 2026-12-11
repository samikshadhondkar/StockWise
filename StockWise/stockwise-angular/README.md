# StockWise Angular

Angular application for the StockWise inventory demo.

## Development

From this directory, install dependencies and start the Angular development server:

```powershell
npm install
npm start
```

Open the URL printed by Angular CLI, usually `http://localhost:4200`. To make a production build, run `npm run build`.

The sign-in screen and app shell are Angular. The existing inventory dashboard logic is retained in `public/js/app.js` so the current tables, forms, and assistant keep working. The sign-in screen is a frontend-only demo and accepts any valid email with a non-empty password. Dashboard records use browser `localStorage`; they are not sent to a database. The dashboard assistant uses only the locally stored data.

The app uses a dark theme throughout its sign-in, dashboard, and transition screens.

The app serves the home page at `/`, `/index.html`, and `/dashboard.html`; unknown paths show a branded 404 page. Dashboard sections are fragment links such as `/#products`.

The Angular development server handles direct-route refreshes. When deploying the production build to a static host, configure its history fallback to serve `index.html` for application routes.
