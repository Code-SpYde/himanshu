# Windows Run Guide

## 1. Install the prerequisites

- Install Node.js 24.x. npm is included with the Node.js installer.
- Install Visual Studio Code if you want to edit the project there.

Open PowerShell and confirm the tools are available:

```powershell
node --version
npm --version
```

The project was checked with Node.js 24.21.0 and npm 11.11.1.

## 2. Extract and open the project

1. Extract the downloaded ZIP file.
2. In Visual Studio Code, select **File → Open Folder** and choose the extracted `project` folder (the folder containing `package.json`).
3. Open a terminal in VS Code with **Terminal → New Terminal**. Confirm it is in the same folder as `package.json`.

## 3. Install the packages

In the VS Code PowerShell terminal, run:

```powershell
npm install
```

## 4. Check backend settings

The project ZIP includes the original `.env` settings. They are browser-safe Supabase URL and publishable-key values; the backend must still be active and accessible for sign-in and saved records.

If `.env` is missing, create it from the example:

```powershell
Copy-Item .env.example .env
```

Then open `.env` and set the URL and publishable key from the same Supabase or Lovable Cloud project in both the server and Vite variables:

```text
SUPABASE_URL=https://your-project-url
SUPABASE_PUBLISHABLE_KEY=your_publishable_key
VITE_SUPABASE_URL=https://your-project-url
VITE_SUPABASE_PUBLISHABLE_KEY=your_publishable_key
```

Restart the dev server after changing `.env`. Never put a Supabase service-role key in a `VITE_` variable or browser code.

## 5. Start the app

```powershell
npm run dev
```

Open the local address printed in the terminal, usually `http://localhost:5173`. Keep that terminal open while using the app. Press **Ctrl+C** in the terminal to stop it.

Choose **Open sample inventory** on the sign-in screen to try the app without signing in. Sample edits only live in the browser session and are not saved to the backend.

## 6. Run checks or make a production build

```powershell
npm run typecheck
npm test
npm run lint
npm run build
npm run preview
```

`npm run preview` serves the build locally. Run `npm run build` first.

## Backend services and credentials

- Sign-in and saved farmer profiles/crops require an active Supabase-compatible backend. The included `.env` targets the project configuration supplied with the original ZIP. If that project is unavailable or you do not have access, connect your own Supabase or Lovable Cloud project and replace the URL and publishable key.
- The database needs the `crop_records` and `profiles` tables and their row-level security policies. If they are not already installed, apply `drizzle/migrations/0000_create_crop_records.sql` and then `drizzle/migrations/0001_create_farmer_profiles.sql` using the backend's SQL editor and an authorized project owner account. Do not apply them again if those tables and policies already exist.
- Account creation verifies a phone number by SMS. Enable phone authentication and configure an SMS provider in the backend. The SMS provider may require its own account and credentials.
- You do not need a service-role key to run the local browser app. The demo inventory needs no backend credentials.
