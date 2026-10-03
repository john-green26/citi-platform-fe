# Citi Prime Brokerage

Vite + React + TypeScript client for personal wealth accounts. Sign in to see your own cash, holdings, and activity. The figures come from the API for the signed-in person.

The API is a separate repository: [new-platform-be](https://github.com/rashidpkn/new-platform-be).

## Install and run

Requires Node.js. Start the API first so it is listening on port `4318`, then from this repository:

```bash
npm install
cp .env.example .env
npm run dev
```

The dev server binds to [http://127.0.0.1:4317](http://127.0.0.1:4317). Open that host, or `http://localhost:4317`. Visitors who are not signed in are sent to the login page.

Leave `VITE_API_URL` unset unless the API is on another host. The client then calls `http://<the page hostname>:4318/api` and sends the httpOnly session cookie with each request. Do not commit `.env`.

## Scripts

- `npm run dev` — dev server
- `npm run build` — typecheck and production build
- `npm run preview` — serve the production build

## Screens

Login, register, portfolio overview, trading, bonds, term deposits, funding activity, add funds, withdraw funds, account details, documents, banking details, and change password. A new account shows an empty portfolio until you add funds. Search, notifications, the account menu, allocation details, and transaction details open as dialogs. Below the `lg` breakpoint the sidebar becomes a full-screen menu and a bottom navigation bar.

Holdings are the balances recorded on your account. The app does not show live market prices.
