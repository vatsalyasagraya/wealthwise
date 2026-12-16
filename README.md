# WealthWise

> A personal finance platform that makes wealth-building simple, visual, and habit-forming for young Indians.

---

## Problem Statement

Young Indians (18–30) are financially aware but overwhelmed. They have SIPs on Groww, stocks on Zerodha, gold somewhere but **no single place** that shows them the full picture. Most finance apps are either too complex or too shallow.

WealthWise bridges that gap.

---

## What It Does Today

- **Dashboard**: net worth, a portfolio breakdown by asset type, and your latest savings goals.
- **Portfolio Tracker**: add stocks, mutual funds, ETFs and gold, edit values inline, and see your allocation.
- **Savings Goals**: goals with a category, target and deadline; add or withdraw money and track progress.
- **Smart Rebalancer**: set and save a target allocation, and get buy/sell suggestions. Two modes:
  - *Buy & sell*: suggestions with a drift tolerance, so small differences are left alone.
  - *New money only*: never sells; it directs fresh money to underweight assets.
- **Accounts**: email and password sign-in, Google sign-in and password reset. Private pages are protected on the server.
- **Light and dark themes**, confirm-before-delete, and success/error notifications.

---

## Tech Stack

| Layer | Tool |
|---|---|
| Framework | Next.js 15 (App Router) + React 19 |
| Backend / DB / Auth | Supabase (`@supabase/ssr` for cookie sessions) |
| Styling | Tailwind CSS 4 |
| Charts | Recharts |
| Tests / Lint | Vitest, ESLint (`next/core-web-vitals`) |
| Hosting | Vercel |

---

## Getting Started

### Prerequisites
- Node.js 18+ (CI uses 22)
- A Supabase project

### 1. Install

```bash
git clone https://github.com/vatsalyasagraya/wealthwise.git
cd wealthwise
npm install
cp .env.example .env.local   # then fill in your Supabase URL and anon key
```

### 2. Set up the database

Run `supabase/migrations/0001_init.sql` in the Supabase SQL editor, or use `supabase db push`. It creates these tables:
- `investments`
- `goals`
- `user_settings`

It also turns on **Row Level Security**, so each user can read and change only their own rows. The script is safe to run on a project that already has the tables.

### 3. Configure auth (Supabase dashboard → Authentication)

- **URL Configuration**: add `http://localhost:3000/auth/callback` and your production `https://<your-domain>/auth/callback` to *Redirect URLs*.
- **Providers → Google** (optional): enable it and paste your Google OAuth client ID and secret.

### 4. Run

```bash
npm run dev     # http://localhost:3000
npm test        # unit tests (lib/)
npm run lint
npm run build
```

---

## Project Structure

```
wealthwise/
├── app/
│   ├── auth/callback/route.js  # exchanges email / OAuth codes for a session
│   ├── dashboard/  portfolio/  goals/  rebalancer/
│   ├── login/  reset-password/
│   └── layout.jsx              # theme, toast and confirm providers + sidebar
├── components/                 # Sidebar, Toast, ConfirmDialog, Skeleton, Icons…
├── lib/
│   ├── supabase.js             # browser Supabase client
│   ├── data.js                 # useInvestments / useGoals / useUserSettings hooks
│   ├── constants.js            # asset types, colours, defaults
│   ├── format.js               # ₹ formatting (₹1,23,456 · ₹3.4L · ₹1.2Cr)
│   ├── rebalance.js            # rebalancing maths (unit-tested)
│   └── useUser.js
├── middleware.js               # server-side route protection
└── supabase/migrations/        # database schema + RLS
```

---

## Roadmap

- [x] Auth: email and password, Google, password reset, server-side route protection
- [x] Dashboard, Portfolio, Goals, Rebalancer
- [x] Database schema with Row Level Security in the repo
- [x] Saved rebalancer targets, drift tolerance, "new money only" mode
- [x] Tests and CI
- [ ] **Real portfolio tracking**: buy/sell transactions, live MF NAV (AMFI) and stock prices, P&L and XIRR
- [ ] **True net worth**: FD, PPF, EPF, NPS, cash, real estate, crypto, loans and credit cards, plus a net-worth-over-time chart
- [ ] **Goals 2.0**: contribution history, "₹X/month needed", link goals to investments, streaks and reminders
- [ ] **Calculators**: SIP, step-up SIP, lumpsum, FIRE, emergency fund
- [ ] **Imports**: CAMS/KFintech CAS statement, Zerodha/Groww holdings CSV
- [ ] **Insights**: emergency-fund cover, fund overlap, expense ratios, LTCG harvesting
- [ ] Profile/settings, data export, account deletion, installable PWA

---

*WealthWise shows simple arithmetic on the numbers you enter. It is not investment advice.*

*Built with ❤️ by Vatsalya*
