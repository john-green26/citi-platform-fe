# Citi Prime Brokerage

Vite + React + TypeScript client for the personal wealth dashboard. It reads and updates the Nest API over HTTP.

The API is a separate repository: [new-platform-be](https://github.com/rashidpkn/new-platform-be).

## Install and run

Requires Node.js. Start the API first so it is listening on port `4318`, then from this repository:

```bash
npm install
cp .env.example .env
npm run dev
```

The dev server binds to [http://127.0.0.1:4317](http://127.0.0.1:4317).

`VITE_API_URL` is the base URL of the API. `.env.example` sets it to `http://127.0.0.1:4318/api`. The client uses that same default when the env file is absent. Do not commit `.env`.

## Scripts

- `npm run dev` — dev server
- `npm run build` — typecheck and production build
- `npm run preview` — serve the production build

## Screens

Portfolio overview, empty welcome state, trading, bonds, term deposits, funding activity, add funds, withdraw funds, account details, documents, banking details, set password, and the signed-out preview. Search, notifications, the account menu, allocation details, and transaction details open as dialogs. Below the `lg` breakpoint the sidebar becomes a full-screen menu and a bottom navigation bar.
