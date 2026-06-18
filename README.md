# TradeX — Stock Trading Simulator

TradeX is a simulated financial trading platform that enables users to practice stock trading in a risk-free environment. The application retrieves real-time market data for US and Indian equities, validates and processes mock trade orders against a simulated cash balance, tracks historical portfolio performance and asset allocations, aggregates live financial news broadcasts, and runs a conversational AI assistant for market analysis.

---

## Features

- **Simulated Trading Engine**: Buy and sell equities from US and Indian markets using a virtual cash balance ($10,000 starting capital) with automated balance validation and real-time transaction processing.
- **User Management**: Secure JWT-based session tokens with role-based permissions (User/Admin) and persistent login authentication.
- **Market Data Feed**: Real-time quote search and stock price ticker dashboard retrieving stock metrics including prices, absolute daily change, and percentage change.
- **Portfolio Analytics**: Live calculation of holdings performance (Total Invested, Current Valuation, absolute P&L, and percentage gains) paired with interactive Recharts asset allocation visualizations.
- **Star Watchlist**: Personalized stock lists enabling simulated traders to follow specific tickers from their account profile.
- **Financial News Feed**: Aggregated news headlines with relative publishing times, multi-market coverage, live YouTube financial broadcasts integration, and dynamic channel switching.
- **AI Markets Co-pilot**: Conversational helper powered by LLMs (via Groq/OpenRouter) to provide stock summaries, market analysis, and answers to educational queries.
- **Administrative Control Panel**: Aggregated system metrics (total registered accounts, aggregate trades, volume transacted), account moderation utilities (role elevation and deletion), and a global transaction ledger auditing all mock trades.

---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 19, Vite, Bootstrap 5.3, Zustand, Axios, Recharts |
| **Backend** | Node.js, Express, Mongoose (MongoDB), JWT |
| **Price Data** | Finnhub API, Yahoo Finance fallback scraper |
| **AI Copilot** | OpenRouter / Groq API |
| **News Feed** | Newsdata.io, MarketAux, Alpha Vantage, YouTube scraping |

---

## Project Structure

```text
backend/
  controllers/      authController, adminController, tradeController, stockController, newsController, aiController
  models/           User, Trade
  routes/           authRoutes, adminRoutes, tradeRoutes, stockRoutes, newsRoutes, aiRoutes, portfolioRoutes
  services/         priceService, newsService, newsAggregator
  middleware/       authMiddleware (JWT protection)
  utils/            logger
frontend/
  src/
    pages/          Landing, Login, Register, Dashboard, Portfolio, Trade, Profile, News, AdminPanel
    components/     layout/, news/, ai/
    store/          authStore (Zustand state management)
    services/       api.js (Axios base configuration)
```

---

## Local Setup

### Prerequisites
- Node.js 18+
- MongoDB (Running locally or a MongoDB Atlas URI)

### 1. Backend Configuration
1. Navigate to the backend directory:
   ```bash
   cd backend
   npm install
   ```
2. Create a `backend/.env` file with the following variables:
   ```env
   PORT=5001
   MONGO_URI=mongodb://localhost:27017/tradex
   JWT_SECRET=your_secret_here
   FRONTEND_URL=http://localhost:5173
   NODE_ENV=development

   # AI Assistant Keys (At least one required)
   OPENROUTER_API_KEY=your_key_here
   GROQ_API_KEY=your_key_here

   # Stock & News Data (Optional — falls back to scrapers if omitted)
   FINNHUB_API_KEY=
   ALPHAVANTAGE_API_KEY=
   NEWSDATA_API_KEY=
   MARKETAUX_API_KEY=
   ```
3. Start the server:
   ```bash
   npm run dev    # Starts on port 5001
   ```

### 2. Frontend Configuration
1. Navigate to the frontend directory:
   ```bash
   cd ../frontend
   npm install
   ```
2. Create a `frontend/.env` file:
   ```env
   VITE_API_URL=http://localhost:5001
   ```
3. Run the development server:
   ```bash
   npm run dev    # Starts on port 5173
   ```

---

## API Reference

### Authentication
| Method | Route | Authentication | Description |
|---|---|---|---|
| POST | `/api/auth/register` | — | Register a new simulated trader account |
| POST | `/api/auth/login` | — | Log in and establish session token |
| POST | `/api/auth/logout` | — | Log out and invalidate local cookie |
| GET | `/api/auth/me` | User | Get logged-in user profile |

### Market & Trading
| Method | Route | Authentication | Description |
|---|---|---|---|
| GET | `/api/stocks/quote/:symbol` | User | Live price quote for symbol |
| GET | `/api/stocks/search?q=` | User | Query stock listings by ticker/name |
| GET | `/api/stocks/chart/:symbol` | User | Monthly stock prices for chart rendering |
| GET | `/api/stocks/favorites` | User | List user's watchlist equities |
| POST | `/api/trades` | User | Execute simulated BUY/SELL trade order |
| GET | `/api/trades` | User | List user's last 5 trade orders |

### Portfolio
| Method | Route | Authentication | Description |
|---|---|---|---|
| GET | `/api/portfolio` | User | List active user asset holdings |
| GET | `/api/portfolio/summary` | User | Aggregate value, investment, and P&L sums |

### News & Copilot
| Method | Route | Authentication | Description |
|---|---|---|---|
| GET | `/api/news/feed` | — | Fetch live aggregated articles |
| GET | `/api/news/live?channel=`| — | Retrieve live stream details for channel |
| POST | `/api/ai/chat` | — | Chat query AI trading co-pilot |

### Administration
| Method | Route | Authentication | Description |
|---|---|---|---|
| GET | `/api/admin/stats` | Admin | Retrieve system summary figures |
| GET | `/api/admin/users` | Admin | List all registered users |
| PUT | `/api/admin/users/:id/role`| Admin | Update a user's role (USER/ADMIN) |
| DELETE| `/api/admin/users/:id` | Admin | Delete a user account |
| GET | `/api/admin/transactions` | Admin | System audit trail of all trades |
