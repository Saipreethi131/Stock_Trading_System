import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import useAuthStore from "../store/authStore";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const { login, loading } = useAuthStore();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      return toast.error("Please fill in both fields");
    }
    try {
      await login(email.trim(), password);
      toast.success("Welcome back, trader!");
      navigate("/dashboard");
    } catch (err) {
      toast.error(err.response?.data?.message || "Login failed");
    }
  };

  return (
    <div className="min-vh-100 d-flex align-items-center justify-content-center" style={{ background: "var(--bg-primary)" }}>
      <div style={{ width: "100%", maxWidth: "420px", padding: "0 16px" }}>
        <div className="text-center mb-4">
          <h1 style={{ color: "var(--accent-light)", fontWeight: "800", fontSize: "2.2rem" }}>
            TradeX
          </h1>
          <small className="text-muted">Access your trading account</small>
        </div>

        <div className="card p-4">
          <form onSubmit={handleSubmit}>
            <div className="mb-3">
              <label className="form-label">Email</label>
              <input
                type="email"
                className="form-control"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
              />
            </div>

            <div className="mb-4">
              <label className="form-label">Password</label>
              <input
                type="password"
                className="form-control"
                placeholder="Your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary w-100"
              disabled={loading}
            >
              {loading ? "Signing in..." : "Sign In"}
            </button>
          </form>

          <p className="text-center mt-3 mb-0 text-muted">
            New here?{" "}
            <Link to="/register" style={{ color: "var(--accent-light)", textDecoration: "none" }}>Create an account</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
