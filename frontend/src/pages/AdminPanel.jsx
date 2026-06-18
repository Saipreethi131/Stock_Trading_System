import { useState, useEffect } from "react";
import toast from "react-hot-toast";
import api from "../services/api";

export default function AdminPanel() {
  const [tab, setTab] = useState("stats");
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const [statsRes, usersRes, txRes] = await Promise.all([
          api.get("/api/admin/stats"),
          api.get("/api/admin/users"),
          api.get("/api/admin/transactions"),
        ]);
        setStats(statsRes.data);
        setUsers(usersRes.data);
        setTransactions(txRes.data);
      } catch {
        toast.error("Failed to load admin data");
      } finally {
        setLoading(false);
      }
    };
    fetchAll();
  }, []);

  const handleRoleChange = async (id, role) => {
    try {
      const res = await api.put(`/api/admin/users/${id}/role`, { role });
      setUsers((prev) => prev.map((u) => (u._id === id ? res.data : u)));
      toast.success("Role updated");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update role");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this user? This cannot be undone.")) return;
    try {
      await api.delete(`/api/admin/users/${id}`);
      setUsers((prev) => prev.filter((u) => u._id !== id));
      toast.success("User deleted");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to delete user");
    }
  };

  if (loading) {
    return (
      <div className="container-fluid py-5 text-center">
        <div className="spinner-border" style={{ color: "var(--accent-primary)" }} role="status" />
        <div className="mt-2 text-muted">Loading admin panel...</div>
      </div>
    );
  }

  return (
    <div className="container-fluid py-4">
      <h2 className="page-title mb-4">
        Admin Panel
      </h2>

      {/* Tabs */}
      <ul className="nav nav-tabs mb-4">
        {["stats", "users", "transactions"].map((t) => (
          <li className="nav-item" key={t}>
            <button
              className={`nav-link ${tab === t ? "active" : ""}`}
              onClick={() => setTab(t)}
            >
              {t.charAt(0).toUpperCase() + t.slice(1)}
            </button>
          </li>
        ))}
      </ul>

      {/* Stats Tab */}
      {tab === "stats" && stats && (
        <div className="row g-3">
          {[
            { label: "Total Users", value: stats.totalUsers, icon: "👤" },
            { label: "Total Trades", value: stats.totalTrades, icon: "📊" },
            { label: "Total Volume", value: `$${stats.totalVolume.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, icon: "💹" },
          ].map((item) => (
            <div className="col-12 col-md-4" key={item.label}>
              <div className="stat-card">
                <div className="d-flex justify-content-between align-items-center mb-2">
                  <div className="stat-label mb-0">{item.label}</div>
                  <span className="fs-4">{item.icon}</span>
                </div>
                <div className="stat-value">{item.value}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Users Tab */}
      {tab === "users" && (
        <div className="card">
          <div className="card-body p-0">
            <div className="table-responsive">
              <table className="table table-hover mb-0">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Balance</th>
                    <th>Role</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u._id}>
                      <td>{u.username}</td>
                      <td style={{ color: "var(--text-secondary)" }}>{u.email}</td>
                      <td>${u.balance?.toFixed(2) ?? "0.00"}</td>
                      <td>
                        <span className={u.role === "ADMIN" ? "badge-admin" : "badge-user"}>
                          {u.role === "ADMIN" ? "Admin" : "User"}
                        </span>
                      </td>
                      <td>
                        <div className="d-flex gap-2">
                          <select
                            className="form-select form-select-sm"
                            style={{ width: "110px" }}
                            value={u.role}
                            onChange={(e) => handleRoleChange(u._id, e.target.value)}
                          >
                            <option value="USER">User</option>
                            <option value="ADMIN">Admin</option>
                          </select>
                          <button
                            className="btn btn-danger btn-sm"
                            onClick={() => handleDelete(u._id)}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Transactions Tab */}
      {tab === "transactions" && (
        <div className="card">
          <div className="card-body p-0">
            <div className="table-responsive">
              <table className="table table-hover mb-0">
                <thead>
                  <tr>
                    <th>User</th>
                    <th>Symbol</th>
                    <th>Type</th>
                    <th>Quantity</th>
                    <th>Price</th>
                    <th>Total</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((tx) => (
                    <tr key={tx._id}>
                      <td>{tx.user?.username || "—"}</td>
                      <td><strong style={{ color: "var(--accent-light)" }}>{tx.symbol}</strong></td>
                      <td>
                        <span className={tx.type === "BUY" ? "badge-buy" : "badge-sell"}>
                          {tx.type}
                        </span>
                      </td>
                      <td>{tx.quantity}</td>
                      <td>${tx.price?.toFixed(2)}</td>
                      <td>${tx.total?.toFixed(2)}</td>
                      <td style={{ color: "var(--text-secondary)", fontSize: "0.8rem" }}>
                        {new Date(tx.timestamp).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
