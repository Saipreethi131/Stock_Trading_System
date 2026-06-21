# 📈 TradeX — Stock Trading System

> A full-stack MERN application for real-time stock trading with a virtual balance, portfolio tracking, live US/Indian market data, an aggregated news terminal, an AI market assistant, and role-based admin controls.

🌐 **Live Demo:** [https://stocktradingsystem.vercel.app/](https://stocktradingsystem.vercel.app/)

---

## 🚀 Features

### 👤 User Features
- **Register / Login / Logout** — JWT-based auth, with the token set as an httpOnly cookie and also returned in the response body for `Authorization: Bearer` use.
- **Market Overview (Dashboard)** — live quotes for a fixed watchlist of US and Indian stocks (`AAPL`, `GOOGL`, `MSFT`, `TSLA`, `AMZN`, `NVDA`, `RELIANCE.NS`, `TCS.NS`, `INFY.NS`, `WIPRO.NS`), auto-refreshing every 30 seconds.
- **Trade** — search any stock by symbol/name, view live quote + 1-month price chart, and place market **BUY**/**SELL** orders against your virtual balance, with a running list of recent transactions.
- **Portfolio** — current holdings enriched with live prices, per-holding P&L, an allocation pie chart, and aggregate summary (total invested, current value, P&L, P&L %).
- **Watchlist / Favorites** — star stocks to add them to your personal favorites list, viewable on the Profile page.
- **Profile** — account summary (username, email, role, balance), watchlist, and quick navigation links.
- **News Terminal** —
  - Live business-news broadcasts embedded from YouTube (US: Bloomberg, CNBC, Reuters, Fox Business, Al Jazeera, Yahoo Finance; India: NDTV Profit, CNBC-TV18, ET Now, Business Today TV), with per-channel on/off toggles.
  - Aggregated headlines pulled from RSS feeds and multiple optional news APIs, with market (US/India/Global), "today only", and "company only" filters, and per-source toggles.
- **AI Market Assistant** — a chat assistant (global floating button + embedded in the News page) that answers market questions, grounded with recent headlines when a stock/company context is provided.
- **Quick Notes** — a lightweight notes panel (in the same floating button) for jotting down trade ideas, persisted to `localStorage`.

### 🛡️ Admin Features
- View all registered users (balances, roles).
- Promote/demote a user's role between `USER` and `ADMIN`.
- Delete a user account.
- View all trades across every user (most recent 200).
- View platform-wide stats: total users, total trades, total trading volume.

---

## 🛠️ Tech Stack

### Backend

| Technology | Purpose |
|---|---|
| Express 5 | HTTP server and routing |
| Mongoose | MongoDB object modeling |
| jsonwebtoken | Signing/verifying JWT auth tokens |
| bcryptjs | Password hashing |
| cookie-parser | Reading the httpOnly auth cookie |
| cors | Cross-origin request handling |
| helmet | Security-related HTTP headers |
| dotenv | Loading environment variables |
| cheerio | HTML parsing for the news scrapers (Moneycontrol, Economic Times, LiveMint) |
| express-rate-limit | Installed dependency (not currently wired into any route) |
| nodemailer | Installed dependency (not currently used) |
| socket.io | Installed dependency (not currently used) |
| yahoo-finance2 | Installed dependency (market data is instead fetched via raw `fetch` calls to Yahoo/Finnhub endpoints) |

### Frontend

| Technology | Purpose |
|---|---|
| React 19 | UI library |
| Vite | Dev server and build tool |
| React Router 7 | Client-side routing |
| Zustand | Auth state store |
| Axios | HTTP client for the backend API |
| Bootstrap 5 | Base UI styling (cards, tables, forms, nav) |
| Recharts | Portfolio pie chart and Trade price-history line chart |
| react-hot-toast | Toast notifications |
| lucide-react | Icons (AI chat, notes panel) |
| react-icons | Installed dependency |
| framer-motion | Installed dependency |
| driver.js | Installed dependency |
| react-ts-tradingview-widgets | Installed dependency |
| socket.io-client | Installed dependency |
| tailwindcss / @tailwindcss/vite | Installed dependencies (not wired into the Vite build; the few Tailwind-style utility classes used in `AiChat.jsx`/`GlobalFab.jsx` are not compiled) |

---

## 📁 Project Structure

```
Stock_Trading_System/
├── backend/
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── stockController.js
│   │   └── tradeController.js
│   ├── middleware/
│   │   ├── adminMiddleware.js
│   │   └── authMiddleware.js
│   ├── models/
│   │   ├── Portfolio.js
│   │   ├── Trade.js
│   │   └── User.js
│   ├── routes/
│   │   ├── adminRoutes.js
│   │   ├── aiRoutes.js
│   │   ├── authRoutes.js
│   │   ├── newsRoutes.js
│   │   ├── portfolioRoutes.js
│   │   ├── stockRoutes.js
│   │   └── tradeRoutes.js
│   ├── services/
│   │   ├── newsAggregator.js
│   │   ├── newsService.js
│   │   └── priceService.js
│   ├── utils/
│   │   └── logger.js
│   ├── server.js
│   └── package.json
└── frontend/
    ├── public/
    │   ├── favicon.svg
    │   └── icons.svg
    ├── src/
    │   ├── components/
    │   │   ├── ai/
    │   │   │   └── AiChat.jsx
    │   │   └── layout/
    │   │       ├── GlobalFab.jsx
    │   │       ├── Layout.jsx
    │   │       └── Navbar.jsx
    │   ├── config/
    │   │   └── broadcastChannels.js
    │   ├── pages/
    │   │   ├── AdminPanel.jsx
    │   │   ├── Dashboard.jsx
    │   │   ├── Landing.jsx
    │   │   ├── Login.jsx
    │   │   ├── News.jsx
    │   │   ├── Portfolio.jsx
    │   │   ├── Profile.jsx
    │   │   ├── Register.jsx
    │   │   └── Trade.jsx
    │   ├── services/
    │   │   └── api.js
    │   ├── store/
    │   │   └── authStore.js
    │   ├── App.jsx
    │   ├── index.css
    │   └── main.jsx
    ├── index.html
    ├── vite.config.js
    └── package.json
```

---

## ⚙️ Setup & Installation

### Prerequisites
- Node.js (v18+ recommended, for native `fetch` support used by the backend)
- npm
- A MongoDB database (local instance or MongoDB Atlas)

### 1. Clone the repository
```bash
git clone https://github.com/Saipreethi131/Stock_Trading_System.git
cd Stock_Trading_System
```

### 2. Backend Setup
```bash
cd backend
npm install
```

Create `backend/.env` with these variables:
```env
# Required
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_signing_secret

# Optional
PORT=5001
NODE_ENV=development
FRONTEND_URL=http://localhost:5173
APP_URL=http://localhost:5173

# Optional — enables /api/ai/chat (at least one of these two)
OPENROUTER_API_KEY=your_openrouter_api_key
OPENROUTER_MODEL=meta-llama/llama-3.3-8b-instruct:free
GROQ_API_KEY=your_groq_api_key
GROQ_MODEL=llama-3.1-8b-instant

# Optional — improve/extend quote & news coverage
FINNHUB_API_KEY=your_finnhub_api_key
MARKETAUX_API_KEY=your_marketaux_api_key
ALPHAVANTAGE_API_KEY=your_alphavantage_api_key
FMP_API_KEY=your_fmp_api_key
STOCKNEWS_API_KEY=your_stocknews_api_key
NEWSDATA_API_KEY=your_newsdata_api_key
```

### 3. Frontend Setup
```bash
cd ../frontend
npm install
```

Create `frontend/.env` with these variables:
```env
VITE_API_URL=http://localhost:5001
```

### 4. Run the Application
```bash
# Terminal 1 — Backend
cd backend && npm run dev

# Terminal 2 — Frontend
cd frontend && npm run dev
```

Visit: http://localhost:5173

---

## 🔌 API Endpoints

### Auth — `/api/auth`
| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Create a new account (username, email, password) |
| POST | `/api/auth/login` | Public | Log in with email + password |
| GET | `/api/auth/me` | User | Get the current authenticated user |
| POST | `/api/auth/logout` | Public | Clear the auth cookie |

### Stocks — `/api/stocks`
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/api/stocks/search?q=&market=` | User | Search stocks by symbol/name |
| GET | `/api/stocks/quote/:symbol` | User | Get a real-time quote |
| GET | `/api/stocks/chart/:symbol?interval=&range=` | User | Get historical OHLCV chart data |
| GET | `/api/stocks/news/:symbol?market=` | User | Get recent news for a symbol |
| GET | `/api/stocks/favorites` | User | List the current user's favorites |
| POST | `/api/stocks/favorites` | User | Add a stock to favorites (`symbol`, `name`, `market`) |
| DELETE | `/api/stocks/favorites/:symbol` | User | Remove a stock from favorites |

### Trades — `/api/trades`
| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/api/trades` | User | Execute a BUY/SELL order (`symbol`, `type`, `quantity`) |
| GET | `/api/trades` | User | Get the current user's trade history (last 100) |

### Portfolio — `/api/portfolio`
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/api/portfolio` | User | Get current holdings enriched with live prices |
| GET | `/api/portfolio/summary` | User | Get invested amount, current value, P&L, P&L % |

### News — `/api/news`
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/api/news/feed?market=&symbols=&q=&since=&dateOnly=&limit=` | Public | Aggregated, de-duplicated news feed |
| GET | `/api/news/live?channel=` | Public | Resolve a YouTube channel's current live video ID |

### AI — `/api/ai`
| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/api/ai/chat` | Public | Chat with the AI market assistant (`messages`, optional `context`) |

### Admin — `/api/admin`
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/api/admin/users` | Admin | List all users |
| PUT | `/api/admin/users/:id/role` | Admin | Update a user's role (`USER` or `ADMIN`) |
| DELETE | `/api/admin/users/:id` | Admin | Delete a user |
| GET | `/api/admin/transactions` | Admin | List all trades across all users (last 200) |
| GET | `/api/admin/stats` | Admin | Total users, total trades, total trading volume |

### Misc
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/health` | Public | Health check (DB connection state, uptime) |
| GET | `/` | Public | API root message |

---

## 🗄️ Database Schema

### User
| Field | Type | Notes |
|---|---|---|
| username | String | required, unique, 3–30 chars |
| email | String | required, unique, lowercased |
| passwordHash | String | required, bcrypt hash (stripped from JSON output) |
| avatar | String | default `""` |
| role | String enum | `USER` \| `ADMIN`, default `USER` |
| balance | Number | default `10000` |
| favorites | Array | `{ symbol, name, market: "INDIA"\|"USA" }` |
| timestamps | — | `createdAt`, `updatedAt` |

### Portfolio
| Field | Type | Notes |
|---|---|---|
| user | ObjectId | ref `User`, required |
| symbol | String | required, uppercased |
| name | String | default `""` |
| quantity | Number | required, default `0` |
| avgBuyPrice | Number | required |
| currentPrice | Number | last-known price |
| — | — | unique compound index on `{ user, symbol }` |

### Trade
| Field | Type | Notes |
|---|---|---|
| user | ObjectId | ref `User`, required, indexed |
| symbol | String | required, uppercased |
| name | String | default `""` |
| type | String enum | `BUY` \| `SELL`, required |
| quantity | Number | required, min `1` |
| price | Number | required |
| total | Number | required |
| timestamp | Date | default `Date.now` |

**Relationships:** `Portfolio.user` and `Trade.user` both reference `User._id`. A user has many `Portfolio` holdings (one per symbol) and many `Trade` records (one per executed order).

---

## 🔐 Security Implementation

- **Password hashing** — passwords are hashed with `bcryptjs` (10 salt rounds) before storage; `passwordHash` is stripped from every serialized `User` via a custom `toJSON`.
- **Password policy** — registration requires a password with at least 6 characters including a lowercase letter, uppercase letter, number, and symbol (enforced server-side via regex in `authController.js`).
- **JWT auth** — on register/login, a JWT (7-day expiry) is signed with `JWT_SECRET` and set as an `httpOnly` cookie (`secure`/`sameSite=none` in production); the token is also returned in the response body so the frontend can send it as a `Bearer` header as a fallback.
- **Route protection** — the `protect` middleware (`backend/middleware/authMiddleware.js`) verifies the JWT from the cookie or `Authorization` header and attaches the user to `req.user`; it gates all stock, trade, and portfolio routes plus `/api/auth/me`.
- **Role-based access** — `adminMiddleware` restricts `/api/admin/*` to users with `role === "ADMIN"`.
- **HTTP hardening** — `helmet()` is applied globally for standard security headers.
- **CORS allowlist** — only `FRONTEND_URL`, `localhost:5173`/`3000`, and any `*.vercel.app` origin are allowed, with `credentials: true`.
- **Error handling** — a global error handler avoids leaking internal error messages/stack traces when `NODE_ENV=production`.

---

## 👤 How to Create an Admin Account

After registering a normal account, run this in MongoDB (e.g. via MongoDB Atlas or `mongosh`):

```js
db.users.updateOne({ email: "your@email.com" }, { $set: { role: "ADMIN" } })
```

Log out and back in (or refresh) so the updated role is reflected in your session.
