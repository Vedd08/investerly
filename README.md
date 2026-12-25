# Investerly

| Folder | What it is | Hosting |
|---|---|---|
| `fintech-frontend` | Public website (React, Vite) | Vercel |
| `fintech-admin` | Admin panel (React, Vite) | Vercel, separate project |
| `fintech-backend` | API (Node 24, Express, MongoDB) | Render |

## Run locally

Copy each `.env.example` to `.env` and fill it in, then in each folder run
`npm ci` and `npm run dev`. The backend listens on port 5000; Vite forwards
`/api` to it.

## Deploy

**Backend (Render):** root directory `fintech-backend`, build `npm ci`, start
`npm start`. Set the variables from `fintech-backend/.env.example` with
`NODE_ENV=production`. The free plan blocks SMTP, so emails need a paid plan.

**Website and admin (Vercel):** root directory `fintech-frontend` or
`fintech-admin`, build `npm run build`, output `dist`. The website also needs
`VITE_TURNSTILE_SITE_KEY`. `VITE_` values are fixed at build time: redeploy
after changing them.

Both `vercel.json` files forward `/api` to `https://investerly.onrender.com`.
Change that address there if the backend moves.

## Make someone an admin

They register on the website first. Then, in `fintech-backend`:

    npm run set-role -- someone@example.com admin

## Old website

`/login.php` and `portal.investerly.in` are forwarded to the previous server
(137.59.55.62), which must stay online. See
`fintech-backend/middleware/legacyProxy.js`.
