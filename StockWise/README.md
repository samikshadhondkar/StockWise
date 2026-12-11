# StockWise

## Run the Angular website

The Angular application is in `stockwise-angular`. From a terminal at the repository root:

```powershell
cd .\StockWise\stockwise-angular
npm ci
npm start
```

Open the local URL printed by Angular CLI (usually `http://localhost:4200`). This is the recommended way to run the Angular application.

For a quick static preview with `npx serve .`, run that command from the repository root or from this `StockWise` folder. Both entry points open the landing page first, then the demo sign-in, then the dashboard. The static preview uses the existing HTML/JavaScript shell; it does not compile or run Angular.

The landing page is `/`; use **Log in** or **Explore the demo** to open `/login`. A valid-format email and non-empty password open the dashboard at `/dashboard.html`. Unknown paths display a branded 404 page. Dashboard sections use URL fragments such as `/#products`.

To create a production build, run `npm run build` from `stockwise-angular`. The Vercel settings and full step-by-step deployment guide are in [`../deployment.md`](../deployment.md).

## Features and data

- The sign-in form is a frontend-only demo; it does not authenticate or store credentials.
- The inventory dashboard, tables, forms, assistant, and sample data are preserved from the original frontend.
- The dashboard theme toggle saves the light/dark preference in browser storage.
- Inventory records are saved in browser `localStorage` and remain on that device. Use **Reset demo data** and confirm the action to restore the sample records.
- The dashboard assistant answers from local browser data and does not call an external AI service.

Connect a backend API and real authentication before using this interface for shared or sensitive business data.

## Original static files

The original HTML/CSS/JavaScript files remain in this folder for reference. The Angular app and its npm scripts are in `stockwise-angular`.
