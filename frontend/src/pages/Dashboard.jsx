import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import api from "../services/api";
import useAuthStore from "../store/authStore";

const SYMBOLS = [
  "AAPL", "GOOGL", "MSFT", "TSLA", "AMZN",
  "NVDA", "RELIANCE.NS", "TCS.NS", "INFY.NS", "WIPRO.NS",
];

const stockNames = {
  'AAPL': 'Apple Inc.', 'GOOGL': 'Alphabet Inc.', 'MSFT': 'Microsoft Corp.',
  'TSLA': 'Tesla Inc.', 'AMZN': 'Amazon.com Inc.', 'NVDA': 'NVIDIA Corp.',
  'RELIANCE.NS': 'Reliance Industries', 'TCS.NS': 'Tata Consultancy Services',
  'INFY.NS': 'Infosys Limited', 'WIPRO.NS': 'Wipro Limited',
};

export default function Dashboard() {
  const user = useAuthStore((s) => s.user);
  const navigate = useNavigate();
  const [stocks, setStocks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchStocks = useCallback(async () => {
    try {
      setError(null);
      const results = await Promise.all(
        SYMBOLS.map((sym) =>
          api.get(`/api/stocks/quote/${sym}`).then((r) => r.data).catch(() => null)
        )
      );
      setStocks(results.filter(Boolean));
    } catch {
      setError("Failed to fetch stock prices. Please try again.");
      toast.error("Failed to fetch stock prices");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    queueMicrotask(fetchStocks);
    const timer = setInterval(fetchStocks, 30000);
    return () => clearInterval(timer);
  }, [fetchStocks]);

  // Resolve display name: prefer API name, fallback to hardcoded map, then symbol
  const getDisplayName = (s) => {
    const apiName = s.name;
    // If API returned a real name (not just the symbol), use it
    if (apiName && apiName !== s.symbol && apiName.length > 0) return apiName;
    // Fallback to hardcoded map
    return stockNames[s.symbol] || s.symbol;
  };

  // Resolve change percent: prefer API changePct, fallback to calculation
  const getChangePercent = (s) => {
    // Backend returns 'changePct', not 'changePercent'
    if (s.changePct != null && !isNaN(s.changePct)) return s.changePct;
    if (s.changePercent != null && !isNaN(s.changePercent)) return s.changePercent;
    // Manual calculation fallback
    if (s.change != null && s.price != null) {
      const prevPrice = s.price - s.change;
      if (prevPrice !== 0) return (s.change / prevPrice) * 100;
    }
    return null;
  };

  return (
    <div className="container-fluid py-4" style={{ minHeight: "100vh" }}>
      {/* Header */}
      <div className="row mb-4 align-items-center">
        <div className="col">
          <h2 className="page-title">
            Market Overview
          </h2>
          <small className="page-subtitle">Live prices · Auto-refreshes every 30s</small>
        </div>
        <div className="col-auto">
          <div className="stat-card">
            <div className="stat-label">Available Balance</div>
            <div className="stat-value">
              ${user?.balance?.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) ?? "10,000.00"}
            </div>
          </div>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="error-msg mb-4 d-flex align-items-center justify-content-between">
          <span><strong>⚠ Error:</strong> {error}</span>
          <button className="btn btn-outline-primary btn-sm" onClick={fetchStocks}>
            Retry
          </button>
        </div>
      )}

      {/* Stocks Table */}
      <div className="card">
        <div className="card-body p-0">
          {loading ? (
            <div className="text-center py-5">
              <div className="spinner-border" style={{ color: "var(--accent-primary)", width: "3rem", height: "3rem" }} role="status">
                <span className="visually-hidden">Loading...</span>
              </div>
              <div className="mt-3" style={{ color: "var(--accent-light)" }}>Loading market data...</div>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover mb-0">
                <thead>
                  <tr>
                    <th>Symbol</th>
                    <th>Name</th>
                    <th>Price</th>
                    <th>Change</th>
                    <th>Change %</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {stocks.map((s) => {
                    const change = s.change ?? 0;
                    const isUp = change >= 0;
                    const changePct = getChangePercent(s);
                    const displayName = getDisplayName(s);

                    return (
                      <tr key={s.symbol}>
                        <td><strong style={{ color: "var(--accent-light)" }}>{s.symbol}</strong></td>
                        <td style={{ color: "var(--text-secondary)" }}>{displayName}</td>
                        <td>${s.price?.toFixed(2) ?? "—"}</td>
                        <td className={isUp ? "profit" : "loss"}>
                          {isUp ? "+" : ""}{change.toFixed(2)}
                        </td>
                        <td className={isUp ? "profit" : "loss"}>
                          {changePct != null
                            ? `${changePct >= 0 ? "+" : ""}${changePct.toFixed(2)}%`
                            : "—"}
                        </td>
                        <td>
                          <button
                            className="btn btn-outline-primary btn-sm"
                            onClick={() => navigate(`/trade?symbol=${s.symbol}`)}
                          >
                            Trade
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
