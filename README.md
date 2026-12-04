# Kisan Portal

A farmer crop inventory and profile app built with TanStack Start, React, TypeScript, and Supabase.

For Windows setup, backend configuration, and run commands, see [WINDOWS_RUN_GUIDE.md](./WINDOWS_RUN_GUIDE.md).

## Quick start

```powershell
npm install
npm run dev
```

Open the local URL printed by Vite. The supplied `.env` contains the original browser-safe Supabase configuration. Use the sample inventory from the sign-in screen to explore the app without creating an account; sample changes are not saved.

## Useful commands

```powershell
npm run typecheck
npm test
npm run lint
npm run build
npm run preview
```

Account sign-in and persistent records require an active Supabase-compatible backend. Phone registration also requires phone authentication and an SMS provider configured in that backend.
