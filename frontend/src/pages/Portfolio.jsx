import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from "recharts";
import api from "../services/api";

const COLORS = ["#7c3aed", "#a78bfa", "#c4b5fd", "#5b21b6", "#4c1d95"];

export default function Portfolio() {
  const [holdings, setHoldings] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [holdRes, sumRes] = await Promise.all([
          api.get("/api/portfolio"),
          api.get("/api/portfolio/summary"),
        ]);
        setHoldings(holdRes.data);
        setSummary(sumRes.data);
      } catch {
        toast.error("Failed to load portfolio");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="container-fluid py-5 text-center">
        <div className="spinner-border" style={{ color: "var(--accent-primary)" }} role="status" />
        <div className="mt-2 text-muted">Loading portfolio...</div>
      </div>
    );
  }

  const pieData = holdings.map((h) => ({
    name: h.symbol,
    value: parseFloat(((h.currentPrice || h.avgBuyPrice) * h.quantity).toFixed(2)),
  }));

  return (
    <div className="container-fluid py-4">
      <h2 className="page-title mb-4">
        Portfolio
      </h2>

      {/* Summary Cards */}
      {summary && (
        <div className="row g-3 mb-4">
          {[
            { label: "Total Invested", value: `$${summary.totalInvested.toFixed(2)}`, cls: "" },
            { label: "Current Value", value: `$${summary.currentValue.toFixed(2)}`, cls: "" },
            { label: "Total P&L", value: `${summary.pnl >= 0 ? "+" : ""}$${summary.pnl.toFixed(2)}`, cls: summary.pnl >= 0 ? "profit" : "loss" },
            { label: "P&L %", value: `${summary.pnlPercent >= 0 ? "+" : ""}${summary.pnlPercent.toFixed(2)}%`, cls: summary.pnlPercent >= 0 ? "profit" : "loss" },
          ].map((item) => (
            <div className="col-6 col-md-3" key={item.label}>
              <div className="stat-card">
                <div className="stat-label">{item.label}</div>
                <div className={`stat-value ${item.cls}`}>{item.value}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      {holdings.length === 0 ? (
        <div className="text-center py-5">
          <div className="fs-1 mb-3">💼</div>
          <h4>No holdings yet</h4>
          <p className="text-muted">Go to the <Link to="/trade" className="text-decoration-none" style={{ color: "var(--accent-light)" }}>Trade</Link> page to buy your first stock.</p>
        </div>
      ) : (
        <div className="row g-4">
          {/* Holdings Table */}
          <div className="col-12 col-xl-7">
            <div className="card">
              <div className="card-header">
                Holdings
              </div>
              <div className="card-body p-0">
                <div className="table-responsive">
                  <table className="table table-hover mb-0">
                    <thead>
                      <tr>
                        <th>Symbol</th>
                        <th>Quantity</th>
                        <th>Avg Buy</th>
                        <th>Cur Price</th>
                        <th>Value</th>
                        <th>P&L</th>
                        <th>P&L %</th>
                      </tr>
                    </thead>
                    <tbody>
                      {holdings.map((h) => {
                        const cur = h.currentPrice || h.avgBuyPrice;
                        const value = cur * h.quantity;
                        const invested = h.avgBuyPrice * h.quantity;
                        const pnl = value - invested;
                        const pnlPct = invested > 0 ? (pnl / invested) * 100 : 0;
                        const isUp = pnl >= 0;
                        return (
                          <tr key={h.symbol}>
                            <td><strong style={{ color: "var(--accent-light)" }}>{h.symbol}</strong></td>
                            <td>{h.quantity}</td>
                            <td>${h.avgBuyPrice.toFixed(2)}</td>
                            <td>${cur.toFixed(2)}</td>
                            <td>${value.toFixed(2)}</td>
                            <td className={isUp ? "profit" : "loss"}>
                              {isUp ? "+" : ""}${pnl.toFixed(2)}
                            </td>
                            <td className={isUp ? "profit" : "loss"}>
                              {isUp ? "+" : ""}{pnlPct.toFixed(2)}%
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>

          {/* Pie Chart */}
          <div className="col-12 col-xl-5">
            <div className="card h-100">
              <div className="card-header">
                Allocation
              </div>
              <div className="card-body">
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie data={pieData} cx="50%" cy="50%" outerRadius={100} dataKey="value" label={({ name }) => name}>
                      {pieData.map((_, i) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(v) => [`$${v.toFixed(2)}`, "Value"]}
                      contentStyle={{ background: "var(--bg-card)", border: "1px solid var(--border)", color: "var(--text-primary)" }}
                    />
                    <Legend formatter={(value) => <span style={{ color: "var(--text-secondary)" }}>{value}</span>} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
