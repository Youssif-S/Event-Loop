# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Babel](https://babeljs.io/) (or [oxc](https://oxc.rs) when used in [rolldown-vite](https://vite.dev/guide/rolldown)) for Fast Refresh
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/) for Fast Refresh

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.

## Server Utility: Verify & Assign Role Script

Added a backend script to quickly verify a user and assign their requested / approved role (professor, ta, staff, etc.) without sending an email token.

Run (PowerShell):

```
cd server
node ./src/scripts/verifyAndAssignRole.js --email=user@guc.edu.eg --dry   # preview only
node ./src/scripts/verifyAndAssignRole.js --email=user@guc.edu.eg          # verify (uses role request)
node ./src/scripts/verifyAndAssignRole.js --email=user@guc.edu.eg --role=professor  # override role
```

Or via npm script shortcut (no args):

```
npm run verify:role -- --email=user@guc.edu.eg --role=ta
```

Notes:
- Requires MONGO_URI set in environment.
- If role request exists (pending or email_sent) its assignedRole/requestedRole is used unless you override with --role.
- Use --dry first to confirm planned changes.
