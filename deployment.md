# StockWise Deployment Guide

## Deploy the latest static frontend

The latest account-page and dashboard changes are in the static frontend under `StockWise/`. To deploy that version, import this repository into Vercel and set the **Root Directory** to `StockWise`. The `StockWise/vercel.json` configuration selects the **Other** framework preset, skips installation/build steps, and serves the project root. No environment variables are required.

Push the changes you want deployed to the GitHub repository before importing or redeploying. Vercel can only build files committed to the selected branch. The remainder of this guide describes the separate Angular app in `StockWise/stockwise-angular`; use it only if you intend to deploy that version instead.

The sections below cover the separate Angular application in `StockWise/stockwise-angular`. The latest static frontend is the recommended deployment target for the account and dashboard changes described above.

## 1. Project overview

StockWise is an inventory-management demo with a marketing landing page, a demo sign-in screen, and an inventory dashboard. The landing page is `/`; the sign-in page is `/login`; the dashboard is `/dashboard.html`. Unknown routes display the branded 404 page.

The sign-in is a frontend demonstration only. It accepts a valid email address and a non-empty password, but does not authenticate a user. Dashboard records and the theme preference are stored in that browser's `localStorage`. Do not treat this demo as a secured, multi-user production inventory service until a backend and real authentication have been added.

## 2. Technology stack and detected versions

Versions observed in the development environment:

| Technology  | Detected version |
| ----------- | ---------------- |
| Angular     | 22.3.3           |
| Angular CLI | 22.3.1           |
| TypeScript  | 6.0.3            |
| Node.js     | 22.22.3          |
| npm         | 11.17.0          |
| RxJS        | 7.8.2            |

The interface uses standalone Angular components and Angular Router. The interactive inventory dashboard is the existing JavaScript application served from `public/js/app.js`; Angular hosts the landing, sign-in, and dashboard shells. npm is the package manager. Vitest and jsdom are used for focused Angular unit tests.

## 3. System requirements

- Node.js 22.x. The application was verified with Node.js 22.22.3.
- npm 11.x. The application was verified with npm 11.17.0.
- Git, if you plan to publish changes through GitHub.
- A current browser such as Chrome, Edge, Firefox, or Safari.
- Internet access for the first npm install and for the Google Fonts stylesheet. The application has system-font fallbacks.

Check your installed versions in PowerShell, Command Prompt, or a terminal:

```powershell
node --version
npm --version
```

## 4. Project folder structure

From the repository root, the main files are:

```text
deployment.md
StockWise/
  README.md
  index.html, dashboard.html
  css/                         Original frontend styles
  js/                          Original dashboard and sign-in scripts
  stockwise-angular/
    package.json
    package-lock.json
    angular.json
    vercel.json
    src/
      app/
        landing.*              Landing page and its unit test
        home.*                 Demo sign-in and dashboard shell
        not-found.*            Branded 404 page
        app.routes.ts          Angular routes
      styles.css               Shared Industrial Luxe theme tokens
      index.html               Angular document entry point
    public/
      js/app.js                Dashboard engine copied into the Angular app
      stockwise-logo.svg       StockWise logo
    dist/                      Generated build output; do not edit by hand
```

Run npm commands in `StockWise/stockwise-angular`. That folder contains the Angular `package.json` and the lockfile used to install the application. The repository-level lockfile is not the Angular application's dependency manifest.

## 5. Installation instructions

Open a terminal at the repository root (the folder containing `.git`) and install the exact locked dependencies:

```powershell
cd .\StockWise\stockwise-angular
npm ci
```

`npm ci` uses `package-lock.json` and is the recommended reproducible install for both local development and deployment. Use `npm install` only when intentionally changing dependencies.

## 6. Local development setup

From `StockWise/stockwise-angular`, start Angular's development server:

```powershell
npm start
```

Open the address printed by Angular CLI, normally `http://localhost:4200`. To select a local interface and port explicitly:

```powershell
npm start -- --host 127.0.0.1 --port 4200
```

Stop the server with **Ctrl+C**. For a quick static preview of the same landing → sign-in → dashboard flow, you can run `npx serve .` from either the repository root or the `StockWise` folder:

```powershell
# From the repository root
npx serve .

# Or from the StockWise folder
cd .\StockWise
npx serve .
```

The repository-root `index.html` forwards to the static entry page in `StockWise/`. This static preview uses the existing HTML/JavaScript shell; it does not compile or run Angular. Do not run `npx serve .` from `StockWise/stockwise-angular`; use `npm start` there to run Angular.

## 7. Environment variables explanation

There are currently **no application environment variables**, `.env` files, or environment-specific API endpoints. The demo has no backend API. You do not need to configure environment variables to run or deploy the current frontend.

Never put passwords, signing keys, database credentials, or other server secrets into Angular source files or browser-delivered configuration. Anything embedded in a frontend build can be read by visitors.

## 8. Seed data enable/disable instructions

The dashboard creates sample records in the browser when no saved inventory exists. It stores that inventory under the local-storage key `stockwise.db.v2`; the theme preference uses `stockwise.theme`. Seed records are part of the demo code, not a server database or a Vercel setting.

- Use **Reset demo data** in the dashboard and confirm the action to restore the sample records.
- Clearing site data in the browser removes the locally saved copy. On the next dashboard visit the sample data is created again.
- There is no seed-data environment flag or supported “disable seeds” switch. To use real records, connect a backend and replace the demo data loading and saving logic; simply deleting local storage does not disable the seed data.

## 9. API backend configuration

No API server is included or configured. The dashboard reads and writes browser-local data, and its assistant responds from that local demo data. There are no API endpoints, API keys, proxy settings, or API health checks to configure for this deployment.

Before using this project with real business data, implement and test the backend integration described in section 23. Do not put database credentials or private API keys in the frontend.

## 10. Production build instructions

From `StockWise/stockwise-angular`, run:

```powershell
npm run build
```

The production files are written to:

```text
StockWise/stockwise-angular/dist/stockwise-angular/browser/
```

This folder contains the static site entry point and compiled assets. It is generated output; make changes in `src/` or `public/`, then rebuild.

Useful local checks are:

```powershell
npm test
npx tsc --noEmit -p tsconfig.app.json
npm run build
```

There is no ESLint configuration or `lint` script in this project. The installed Prettier formatter can check specific files with `npx prettier --check <file-paths>`.

## 11. Vercel account setup

1. Visit [vercel.com](https://vercel.com/) and create or sign in to a Vercel account.
2. Choose **Continue with GitHub** and authorize Vercel to access the repository you intend to deploy.
3. Keep the GitHub account and repository permissions limited to the project you want Vercel to access.

You do not need to install Vercel CLI to deploy through the Vercel dashboard.

## 12. GitHub repository setup

The current Git repository is `samikshadhondkar/StockWise`. In GitHub, open that repository and confirm the application files are committed. If you are starting a different repository, create an empty GitHub repository first; do not add a second README or license if you plan to push this existing repository history.

From the repository root, check the current branch and remote:

```powershell
git status
git branch --show-current
git remote -v
```

The deployment guide assumes the repository contains the `StockWise/stockwise-angular` folder.

## 13. Pushing the project to GitHub

Review `git status` before staging so you know which files will be included. From the repository root:

```powershell
git add deployment.md StockWise
git status
git commit -m "Update StockWise application"
git push origin main
```

If Git reports that your branch is not named `main`, replace `main` with the branch shown by `git branch --show-current`. If this is a new local repository without an `origin`, add the GitHub URL once, then push:

```powershell
git remote add origin https://github.com/<YOUR-GITHUB-USERNAME>/<YOUR-REPOSITORY>.git
git push -u origin main
```

Replace the placeholders with your own GitHub account and repository. Do not run `git remote add origin` if `git remote -v` already lists the correct remote.

## 14. Connecting GitHub with Vercel

1. In Vercel, choose **Add New → Project**.
2. Find the GitHub repository and select **Import**.
3. If prompted, grant access to that repository.
4. Configure the project settings in the next section before choosing **Deploy**.

Vercel watches the connected Git branch. A successful push to the configured production branch starts a new deployment.

## 15. Configuring Vercel project settings

This repository contains the Angular app in a subfolder. Use these settings in the Vercel import form or **Project Settings → Build and Deployment**:

| Setting          | Value                            |
| ---------------- | -------------------------------- |
| Root Directory   | `StockWise/stockwise-angular`    |
| Framework Preset | Angular                          |
| Node.js Version  | 22.x                             |
| Install Command  | `npm ci`                         |
| Build Command    | `npm run build`                  |
| Output Directory | `dist/stockwise-angular/browser` |

Enable the option to include files outside the root directory only if Vercel asks for it; the Angular build itself reads and compiles from within its root directory. The `vercel.json` rewrite in the Angular project sends route requests to `index.html`, allowing Angular Router to handle direct links and browser refreshes.

If Vercel does not accept a detected setting, enter the values above explicitly. Do not set the output directory to the outer `dist/stockwise-angular` folder; the deployable browser files are in its `browser` subfolder.

## 16. Configuring production environment variables

No production variables are required by the current application. Leave **Environment Variables** empty for this frontend-only demo. Do not invent an API URL or add secrets; the application does not currently read either.

If a future backend integration introduces a public API base URL, first add and test the application code that reads it, then set the corresponding deployment value for **Production** (and separately for Preview/Development if needed). A frontend API URL is public information, not a place to store a secret.

## 17. Deploying the project

1. Confirm the settings in section 15.
2. Leave environment variables empty for the current demo.
3. Select **Deploy**.
4. Wait for the install and build steps to finish.
5. Open the Vercel-provided deployment URL and follow section 18.

For later updates, push a commit to the Git branch configured as Production. Vercel creates a deployment automatically; a preview deployment is created for other branches or pull requests when enabled.

## 18. Testing the deployed application

Replace `<DEPLOYMENT-URL>` with the HTTPS domain shown in Vercel:

1. Open `<DEPLOYMENT-URL>/` and check the landing page and logo.
2. Use **Log in** or **Explore the demo**. The browser should open `/login`.
3. Try submitting an invalid email or an empty password; the browser's form validation should prevent entry.
4. Enter a valid-format email and any non-empty password. Confirm the demo dashboard opens at `/dashboard.html`.
5. Refresh `/dashboard.html` directly, then open `/index.html`, `/login`, and an unknown path in separate tabs. Confirm each route returns the Angular app and displays its intended page.
6. Use dashboard section navigation, search, theme toggle, and a representative form/modal. Confirm the layout works at desktop and mobile widths.
7. Check the browser developer console and Network panel for failed assets or JavaScript errors.

This is a static frontend with no API, so there is no API integration or backend availability test to perform. A real login or shared cross-device inventory test is not possible until a backend is added.

## 19. Custom domain configuration

1. In Vercel, open the project and go to **Settings → Domains**.
2. Enter the domain you own and follow Vercel's on-screen DNS instructions.
3. At your domain registrar, add the exact A, AAAA, or CNAME record Vercel displays. DNS requirements can vary by domain and configuration, so use the values shown in your Vercel dashboard rather than copying an old example.
4. Add both the apex domain (for example, `example.com`) and `www` if you want both names to work.
5. Wait for Vercel to verify DNS and issue HTTPS, then test both the homepage and nested routes.

## 20. Troubleshooting common deployment errors

- **A directory listing appears:** use Vercel's `StockWise/stockwise-angular` Root Directory, not the repository root or the legacy static folder.
- **Build cannot find `package.json`:** check Root Directory and ensure the Angular `package.json` and `package-lock.json` are committed in the selected folder.
- **Build fails after a dependency update:** run `npm ci` and `npm run build` locally from `StockWise/stockwise-angular`; commit both the manifest and lockfile when changing dependencies.
- **The deployment says output is missing:** set Output Directory to `dist/stockwise-angular/browser`.
- **Refreshing `/login` or `/dashboard.html` shows a host 404:** confirm `StockWise/stockwise-angular/vercel.json` is committed and that the Vercel Root Directory points to that folder, then redeploy.
- **Logo or dashboard assets are missing:** confirm `public/stockwise-logo.svg` and `public/js/app.js` are present and committed. Check the browser Network panel for the failed request path.
- **A custom domain does not resolve:** compare registrar DNS records with the exact values Vercel shows, remove conflicting records, and allow time for DNS propagation.
- **Sign-in appears to accept any password:** this is the current demo behavior, not a deployment security setting. Do not use it to protect real data.
- **Inventory differs between devices:** demo records are saved in each browser's local storage; there is no shared server database.

## 21. How to update the project after deployment

1. Edit the source in `StockWise/stockwise-angular/src/` or the dashboard asset in `StockWise/stockwise-angular/public/js/app.js`.
2. Run the tests, TypeScript check, and production build from the Angular project folder.
3. Review the changed files with `git status` and `git diff`.
4. Commit the intended changes and push them to GitHub.

Do not edit files under `dist/`; the next build replaces them.

## 22. How to redeploy new changes

With GitHub connected, pushing a commit to the production branch triggers a new Vercel deployment:

```powershell
git add <files-you-reviewed>
git commit -m "Describe the update"
git push origin main
```

Open the Vercel project **Deployments** tab and wait for the newest deployment to show **Ready**. Open its URL and repeat the route and interaction checks in section 18. You can also use **Redeploy** on an existing deployment in Vercel, but rebuilding from a new commit is the normal way to publish code changes.

## 23. How to configure a future backend

The following work is required before this demo can support real users or shared inventory:

1. Build or select a backend that provides authenticated API endpoints and a database for users, products, locations, stock movements, sales, and other required records.
2. Define the API contract, validation rules, authorization policies, migrations, backup plan, and a health endpoint.
3. Add Angular services that use `HttpClient` (provided by `@angular/common/http`) and register `provideHttpClient()` in the app providers. Replace the local-storage data access and hard-coded demo seed path with API loading and saving.
4. Add real authentication using a reviewed identity provider or secure backend-managed session. Protect API routes on the server; hiding a frontend route is not authorization.
5. Configure the backend's CORS allowlist for the local development origin and the deployed HTTPS domain. Use HTTPS between the frontend and API.
6. If the frontend needs an API base URL, implement a documented build-time or runtime configuration mechanism, then set only that non-secret URL in the matching Vercel environment. Keep database passwords, signing keys, and private credentials on the server.
7. Test successful requests, validation errors, unauthorized responses, expired sessions, timeouts, offline behavior, and recovery. Add automated API integration tests before moving real data into the service.

No backend URL or code sample is supplied here because this repository does not identify a backend framework or API contract. Choose those before writing deployment-specific API configuration.

## 24. Rollback instructions

In Vercel:

1. Open the project and select **Deployments**.
2. Find the last deployment that passed production checks.
3. Open its action menu and choose **Promote to Production** (the exact label may vary in the dashboard).
4. Confirm the domain serves the restored deployment and test the routes.

If the problem is in Git, revert the bad commit with a new commit and push it; do not rewrite shared history unless your team intentionally chooses that workflow. A frontend rollback does not reverse database changes. If a future backend has migrations, plan and test database rollback separately.

## 25. Production maintenance checklist

- [ ] Treat the sign-in and inventory as demo-only until real authentication and a backend are implemented.
- [ ] Review dependency updates and run `npm ci`, `npm test`, the TypeScript check, and `npm run build`.
- [ ] Check the deployment log and browser console after each release.
- [ ] Verify `/`, `/login`, `/dashboard.html`, `/index.html`, and an unknown path after deployment.
- [ ] Check responsive layouts, keyboard use, focus visibility, color contrast, and reduced-motion behavior.
- [ ] Keep GitHub and Vercel access restricted to trusted maintainers; never commit secrets.
- [ ] Confirm HTTPS and custom-domain DNS status.
- [ ] Monitor broken assets and client-side errors.
- [ ] If a backend is added, monitor API health, error rates, authentication events, database backups, retention, and security updates.
- [ ] Keep a known-good Vercel deployment available for rollback.
