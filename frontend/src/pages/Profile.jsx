import { useEffect, useState } from "react";
import useAuthStore from "../store/authStore";
import api from "../services/api";
import { Link } from "react-router-dom";

export default function Profile() {
  const { user } = useAuthStore();
  const [favorites, setFavorites] = useState([]);

  useEffect(() => {
    api.get("/api/stocks/favorites").then((res) => {
      setFavorites(res.data);
    }).catch(() => {});
  }, []);

  if (!user) return null;

  return (
    <div className="container-fluid py-4">
      <h2 className="page-title mb-4">
        Profile
      </h2>

      {/* Profile Header */}
      <div className="card p-4 mb-4">
        <div className="d-flex align-items-center gap-4 flex-wrap">
          <div
            style={{
              width: "80px", height: "80px", background: "var(--bg-secondary)",
              border: "2px solid var(--accent-primary)", borderRadius: "12px",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: "2.5rem", fontWeight: "bold", color: "var(--accent-light)",
            }}
          >
            {user.username?.[0]?.toUpperCase()}
          </div>
          <div>
            <h3 className="mb-1">{user.username}</h3>
            <div className="text-muted" style={{ fontSize: "0.9rem" }}>{user.email}</div>
            <div className="mt-2">
              <span className={user.role === "ADMIN" ? "badge-admin" : "badge-user"}>
                {user.role === "ADMIN" ? "Admin" : "User"}
              </span>
            </div>
          </div>
          <div className="ms-auto">
            <div className="stat-card" style={{ minWidth: "160px" }}>
              <div className="stat-label">Available Balance</div>
              <div className="stat-value profit">
                ${user.balance?.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) ?? "10,000.00"}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="row g-4">
        {/* Watchlist */}
        <div className="col-12 col-lg-4">
          <div className="card h-100">
            <div className="card-header">
              Watchlist
            </div>
            <div className="card-body">
              {favorites.length === 0 ? (
                <div className="text-center py-4 text-muted">
                  No favorited stocks yet.<br />
                  <small>Star stocks on the Trade page to add them here.</small>
                </div>
              ) : (
                <div className="d-flex flex-column gap-2">
                  {favorites.map((f) => (
                    <div
                      key={f.symbol}
                      className="d-flex justify-content-between align-items-center p-2"
                      style={{ border: "1px solid var(--border)", borderRadius: "8px" }}
                    >
                      <div>
                        <strong>{f.symbol}</strong>
                        <div className="text-muted" style={{ fontSize: "0.8rem" }}>{f.name}</div>
                      </div>
                      <span className="text-muted" style={{ fontSize: "0.75rem" }}>{f.market}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Quick Links */}
        <div className="col-12 col-lg-8">
          <div className="card">
            <div className="card-header">
              Quick Access
            </div>
            <div className="card-body">
              <div className="row g-3">
                {[
                  { label: "Go to Dashboard", href: "/dashboard" },
                  { label: "View Portfolio", href: "/portfolio" },
                  { label: "Trade Stocks", href: "/trade" },
                  { label: "Market News", href: "/news" },
                ].map((item) => (
                  <div className="col-6 col-md-3" key={item.href}>
                    <Link
                      to={item.href}
                      className="btn btn-outline-primary w-100"
                      style={{ fontSize: "0.8rem" }}
                    >
                      {item.label}
                    </Link>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
