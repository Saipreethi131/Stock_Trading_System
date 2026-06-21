import { useState, useEffect, useRef, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import api from "../services/api";
import useAuthStore from "../store/authStore";

const QUICK_PICKS = ["AAPL", "TSLA", "GOOGL", "RELIANCE.NS", "TCS.NS"];

const stockNames = {
  'AAPL': 'Apple Inc.', 'GOOGL': 'Alphabet Inc.', 'MSFT': 'Microsoft Corp.',
  'TSLA': 'Tesla Inc.', 'AMZN': 'Amazon.com Inc.', 'NVDA': 'NVIDIA Corp.',
  'RELIANCE.NS': 'Reliance Industries', 'TCS.NS': 'Tata Consultancy Services',
  'INFY.NS': 'Infosys Limited', 'WIPRO.NS': 'Wipro Limited',
};

export default function Trade() {
  const [searchParams] = useSearchParams();
  const { user, updateUser } = useAuthStore();

  const [query, setQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [selectedStock, setSelectedStock] = useState(null);
  const [chartData, setChartData] = useState([]);
  const [tradeType, setTradeType] = useState("BUY");
  const [quantity, setQuantity] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [recentTrades, setRecentTrades] = useState([]);
  const [loadingStock, setLoadingStock] = useState(false);
  const searchRef = useRef(null);
  const debounceRef = useRef(null);

  // Fetch recent trades
  const fetchRecentTrades = useCallback(async () => {
    try {
      const res = await api.get("/api/trades");
      setRecentTrades((res.data || []).slice(0, 5));
    } catch {
      // silent fail
    }
  }, []);

  useEffect(() => {
    queueMicrotask(fetchRecentTrades);
  }, [fetchRecentTrades]);

  const loadStock = useCallback(async (symbol) => {
    setLoadingStock(true);
    try {
      const [quoteRes, chartRes] = await Promise.all([
        api.get(`/api/stocks/quote/${symbol}`),
        api.get(`/api/stocks/chart/${symbol}`),
      ]);
      setSelectedStock(quoteRes.data);
      const raw = chartRes.data;
      const formatted = Array.isArray(raw)
        ? raw.map((p) => ({ date: p.date || p.time || p.t, price: p.close || p.price || p.c }))
        : [];
      setChartData(formatted);
    } catch {
      toast.error("Failed to load stock data");
    } finally {
      setLoadingStock(false);
    }
  }, []);

  // Load stock from URL param on mount
  useEffect(() => {
    const sym = searchParams.get("symbol");
    if (sym) {
      queueMicrotask(() => {
        setQuery(sym);
        loadStock(sym);
      });
    }
  }, [searchParams, loadStock]);

  const handleSearch = (val) => {
    setQuery(val);
    clearTimeout(debounceRef.current);
    if (!val.trim()) { setSearchResults([]); setShowDropdown(false); return; }
    debounceRef.current = setTimeout(async () => {
      try {
        const res = await api.get(`/api/stocks/search?q=${encodeURIComponent(val)}`);
        setSearchResults(res.data?.slice(0, 8) || []);
        setShowDropdown(true);
      } catch { setSearchResults([]); }
    }, 300);
  };

  const selectStock = (sym) => {
    setQuery(sym);
    setShowDropdown(false);
    setSearchResults([]);
    loadStock(sym);
  };

  // Resolve display name
  const getDisplayName = (s) => {
    if (!s) return "";
    const apiName = s.name;
    if (apiName && apiName !== s.symbol && apiName.length > 0) return apiName;
    return stockNames[s.symbol] || s.symbol;
  };

  // Resolve change percent
  const getChangePercent = (s) => {
    if (!s) return null;
    if (s.changePct != null && !isNaN(s.changePct)) return s.changePct;
    if (s.changePercent != null && !isNaN(s.changePercent)) return s.changePercent;
    if (s.change != null && s.price != null) {
      const prevPrice = s.price - s.change;
      if (prevPrice !== 0) return (s.change / prevPrice) * 100;
    }
    return null;
  };

  const total = selectedStock ? (selectedStock.price * quantity).toFixed(2) : "0.00";
  const canAfford = user?.balance >= parseFloat(total);

  const handleTrade = async () => {
    if (!selectedStock) return toast.error("Select a stock first");
    if (quantity < 1) return toast.error("Quantity must be at least 1");
    if (tradeType === "BUY" && !canAfford) return toast.error("Insufficient balance");

    setSubmitting(true);
    try {
      const res = await api.post("/api/trades", {
        symbol: selectedStock.symbol,
        type: tradeType,
        quantity: parseInt(quantity, 10),
        price: selectedStock.price,
      });
      updateUser({ ...user, balance: res.data.balance });
      toast.success(`${tradeType} order executed! New balance: $${res.data.balance.toFixed(2)}`);
      setQuantity(1);
      fetchRecentTrades();
    } catch (err) {
      toast.error(err.response?.data?.message || "Trade failed");
    } finally {
      setSubmitting(false);
    }
  };

  const changePct = getChangePercent(selectedStock);
  const isUp = (selectedStock?.change ?? 0) >= 0;

  return (
    <div className="container-fluid py-4">
      <h2 className="page-title mb-4">
        Trade Stocks
      </h2>

      <div className="row g-4">
        {/* ═══ LEFT COLUMN ═══ */}
        <div className="col-12 col-md-5">
          {/* Search Bar */}
          <div className="mb-3" ref={searchRef} style={{ position: "relative" }}>
            <label className="form-label">Search Stock</label>
            <input
              className="form-control"
              placeholder="e.g. AAPL, Reliance, TSLA..."
              value={query}
              onChange={(e) => handleSearch(e.target.value)}
              onFocus={() => searchResults.length && setShowDropdown(true)}
            />
            {showDropdown && searchResults.length > 0 && (
              <div className="search-results">
                {searchResults.map((r) => (
                  <div
                    key={r.symbol}
                    className="search-result-item"
                    onClick={() => selectStock(r.symbol)}
                  >
                    <strong>{r.symbol}</strong> — {r.name}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Quick Pick Buttons */}
          <div className="mb-4">
            <small className="text-muted d-block mb-1">Quick Picks</small>
            <div className="d-flex flex-wrap gap-2 mt-1">
              {QUICK_PICKS.map((sym) => (
                <button
                  key={sym}
                  className="quick-pick-btn"
                  onClick={() => selectStock(sym)}
                >
                  {sym}
                </button>
              ))}
            </div>
          </div>

          {/* Buy/Sell Form Card */}
          <div className="card">
            <div className="card-header">
              Place Order
            </div>
            <div className="card-body">
              {/* Buy / Sell Toggle */}
              <div className="d-flex mb-3 gap-2">
                <button
                  type="button"
                  className={`btn flex-fill ${tradeType === "BUY" ? "btn-success" : "btn-outline-primary"}`}
                  onClick={() => setTradeType("BUY")}
                >
                  Buy
                </button>
                <button
                  type="button"
                  className={`btn flex-fill ${tradeType === "SELL" ? "btn-danger" : "btn-outline-primary"}`}
                  onClick={() => setTradeType("SELL")}
                >
                  Sell
                </button>
              </div>

              {!selectedStock && (
                <div className="text-center py-3 text-muted" style={{ fontSize: "0.85rem" }}>
                  Select a stock above to place an order
                </div>
              )}

              {selectedStock && (
                <>
                  <div className="mb-3">
                    <label className="form-label">Stock</label>
                    <div className="form-control" style={{ cursor: "default" }}>
                      {selectedStock.symbol} — {getDisplayName(selectedStock)}
                    </div>
                  </div>

                  <div className="mb-3">
                    <label className="form-label">Quantity</label>
                    <input
                      type="number"
                      className="form-control"
                      min={1}
                      value={quantity}
                      onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                    />
                  </div>

                  <div className="mb-3">
                    <label className="form-label">Price per Share</label>
                    <div className="form-control" style={{ cursor: "default" }}>
                      ${selectedStock.price?.toFixed(2)}
                    </div>
                  </div>

                  <div className="mb-3">
                    <label className="form-label">Estimated Total</label>
                    <div className="form-control fw-bold" style={{ cursor: "default", fontSize: "1.1rem" }}>
                      ${total}
                    </div>
                  </div>

                  <div className="mb-4">
                    <small className="text-muted">
                      Available balance:{" "}
                      <span className="profit" style={{ fontWeight: "bold" }}>
                        ${user?.balance?.toFixed(2) ?? "0.00"}
                      </span>
                    </small>
                    {tradeType === "BUY" && !canAfford && (
                      <div className="loss" style={{ fontSize: "0.8rem", marginTop: "4px" }}>
                        <small>⚠ Insufficient balance</small>
                      </div>
                    )}
                  </div>

                  <button
                    className={`btn w-100 fw-bold ${tradeType === "BUY" ? "btn-success" : "btn-danger"}`}
                    onClick={handleTrade}
                    disabled={submitting || (tradeType === "BUY" && !canAfford)}
                    style={{ padding: "10px", fontSize: "1rem" }}
                  >
                    {submitting ? (
                      <>
                        <span className="spinner-border spinner-border-sm me-2" role="status" />
                        Executing...
                      </>
                    ) : (
                      `${tradeType === "BUY" ? "Buy" : "Sell"} ${quantity} Share${quantity > 1 ? "s" : ""}`
                    )}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        {/* ═══ RIGHT COLUMN ═══ */}
        <div className="col-12 col-md-7">
          {loadingStock ? (
            <div className="card p-5 text-center">
              <div className="spinner-border" style={{ color: "var(--accent-primary)" }} role="status">
                <span className="visually-hidden">Loading...</span>
              </div>
              <div className="mt-2 text-muted">Loading stock data...</div>
            </div>
          ) : selectedStock ? (
            <>
              {/* Stock Info Card */}
              <div className="card mb-4">
                <div className="card-body">
                  <div className="d-flex justify-content-between align-items-start">
                    <div>
                      <h4 className="mb-1" style={{ color: "var(--accent-light)" }}>{selectedStock.symbol}</h4>
                      <div className="text-muted" style={{ fontSize: "0.9rem" }}>{getDisplayName(selectedStock)}</div>
                    </div>
                    <div className="text-end">
                      <h3 className="mb-0">{selectedStock.price?.toFixed(2)}</h3>
                      <div className={isUp ? "profit" : "loss"} style={{ fontSize: "0.95rem" }}>
                        {isUp ? "+" : ""}{selectedStock.change?.toFixed(2)}{" "}
                        ({changePct != null ? `${changePct >= 0 ? "+" : ""}${changePct.toFixed(2)}%` : "—"})
                      </div>
                    </div>
                  </div>
                  {/* Extra info row */}
                  <div className="d-flex gap-4 mt-3 pt-3" style={{ borderTop: "1px solid var(--border)" }}>
                    {[
                      { label: "Open", value: selectedStock.open },
                      { label: "High", value: selectedStock.high },
                      { label: "Low", value: selectedStock.low },
                      { label: "Prev Close", value: selectedStock.prevClose },
                    ].map((item) => (
                      <div key={item.label}>
                        <small className="text-muted">{item.label}</small>
                        <div style={{ color: "var(--text-secondary)", fontSize: "0.85rem" }}>
                          {item.value != null ? `$${Number(item.value).toFixed(2)}` : "—"}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Price Chart */}
              <div className="card">
                <div className="card-header">
                  Price History (1 Month)
                </div>
                <div className="card-body">
                  {chartData.length > 0 ? (
                    <ResponsiveContainer width="100%" height={320}>
                      <LineChart data={chartData}>
                        <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" />
                        <XAxis
                          dataKey="date"
                          tick={{ fill: "var(--text-muted)", fontSize: 10 }}
                          tickLine={false}
                          tickFormatter={(val) => {
                            if (!val) return "";
                            const d = new Date(val);
                            return isNaN(d) ? val : `${d.getMonth() + 1}/${d.getDate()}`;
                          }}
                        />
                        <YAxis domain={["auto", "auto"]} tick={{ fill: "var(--text-muted)", fontSize: 10 }} tickLine={false} />
                        <Tooltip
                          contentStyle={{ background: "var(--bg-card)", border: "1px solid var(--border)", color: "var(--text-primary)" }}
                          formatter={(v) => [`$${parseFloat(v).toFixed(2)}`, "Price"]}
                        />
                        <Line type="monotone" dataKey="price" stroke="var(--accent-primary)" dot={false} strokeWidth={2} />
                      </LineChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="text-center py-4 text-muted">No chart data available</div>
                  )}
                </div>
              </div>
            </>
          ) : (
            <div className="card p-5 text-center text-muted">
              <h5 style={{ color: "var(--accent-light)" }}>Select a stock to begin trading</h5>
              <p>Use the search bar or Quick Picks on the left to select a stock.</p>
            </div>
          )}
        </div>
      </div>

      {/* ═══ RECENT TRANSACTIONS ═══ */}
      <div className="row mt-4">
        <div className="col-12">
          <div className="card">
            <div className="card-header">
              Recent Transactions
            </div>
            <div className="card-body p-0">
              {recentTrades.length === 0 ? (
                <div className="text-center py-4 text-muted">
                  No recent trades. Execute your first trade above!
                </div>
              ) : (
                <div className="table-responsive">
                  <table className="table table-hover mb-0 recent-trades-table">
                    <thead>
                      <tr>
                        <th>Type</th>
                        <th>Symbol</th>
                        <th>Quantity</th>
                        <th>Price</th>
                        <th>Total</th>
                        <th>Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recentTrades.map((t, i) => {
                        const isBuy = t.type === "BUY";
                        return (
                           <tr key={t._id || i}>
                             <td>
                               <span className={isBuy ? "badge-buy" : "badge-sell"}>
                                 {t.type}
                               </span>
                             </td>
                             <td><strong style={{ color: "var(--accent-light)" }}>{t.symbol}</strong></td>
                             <td>{t.quantity}</td>
                             <td>${Number(t.price).toFixed(2)}</td>
                             <td>${Number(t.total).toFixed(2)}</td>
                             <td className="text-muted">
                               {t.timestamp ? new Date(t.timestamp).toLocaleDateString() : "—"}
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
      </div>
    </div>
  );
}
