import { Link } from "react-router-dom";

export default function Landing() {
  return (
    <div
      className="min-vh-100 d-flex flex-column align-items-center justify-content-center text-center px-3"
      style={{ background: "var(--bg-primary)" }}
    >
      <div style={{ maxWidth: "680px" }}>
        <div
          className="mb-3"
          style={{ color: "var(--accent-light)", fontSize: "0.85rem", letterSpacing: "0.3em", fontWeight: "600" }}
        >
          ● Live Market Feed Active
        </div>

        <h1
          style={{
            fontWeight: "800",
            fontSize: "clamp(3rem, 10vw, 6rem)",
            color: "var(--text-primary)",
            lineHeight: 1.1,
            marginBottom: "1.5rem",
          }}
        >
          TradeX
        </h1>

        <p style={{ color: "var(--text-secondary)", fontSize: "1.1rem", marginBottom: "2.5rem", lineHeight: 1.7 }}>
          Real-time stock trading platform. Buy and sell US and Indian stocks
          with a virtual balance of <span style={{ color: "var(--accent-light)", fontWeight: "600" }}>$10,000</span>.
        </p>

        <div className="d-flex gap-3 justify-content-center flex-wrap">
          <Link to="/login" className="btn btn-primary px-5 py-3" style={{ fontSize: "1rem" }}>
            Login
          </Link>
          <Link
            to="/register"
            className="btn btn-outline-primary px-5 py-3"
            style={{ fontSize: "1rem" }}
          >
            Register
          </Link>
        </div>

        <div className="mt-5 d-flex gap-4 justify-content-center flex-wrap text-muted" style={{ fontSize: "0.85rem" }}>
          <span>● US Markets (AAPL, TSLA, NVDA...)</span>
          <span>● Indian Markets (RELIANCE, TCS, INFY...)</span>
          <span>● Portfolio Tracking</span>
          <span>● AI Market Assistant</span>
        </div>
      </div>
    </div>
  );
}
