import { Link, useNavigate } from "react-router-dom";
import useAuthStore from "../../store/authStore";

export default function Navbar() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();

  if (!user) return null;

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <nav className="navbar navbar-expand-md fixed-top">
      <div className="container-fluid px-4">
        <Link className="navbar-brand" to="/dashboard">
          TradeX
        </Link>

        <button
          className="navbar-toggler"
          type="button"
          data-bs-toggle="collapse"
          data-bs-target="#navMenu"
          style={{ borderColor: "var(--border)" }}
        >
          <span style={{ color: "var(--text-secondary)" }}>☰</span>
        </button>

        <div className="collapse navbar-collapse" id="navMenu">
          <ul className="navbar-nav me-auto">
            <li className="nav-item">
              <Link className="nav-link" to="/dashboard">Dashboard</Link>
            </li>
            <li className="nav-item">
              <Link className="nav-link" to="/trade">Trade</Link>
            </li>
            <li className="nav-item">
              <Link className="nav-link" to="/portfolio">Portfolio</Link>
            </li>
            <li className="nav-item">
              <Link className="nav-link" to="/news">News</Link>
            </li>
            {user.role === "ADMIN" && (
              <li className="nav-item">
                <Link className="nav-link" to="/admin">Admin</Link>
              </li>
            )}
          </ul>

          <div className="d-flex align-items-center gap-3">
            <Link to="/profile" className="d-flex align-items-center text-decoration-none">
              <div 
                className="d-flex align-items-center justify-content-center rounded-circle"
                style={{ 
                  width: "32px", 
                  height: "32px", 
                  backgroundColor: "var(--accent-primary)", 
                  color: "#fff", 
                  fontWeight: "600",
                  fontSize: "14px",
                  marginRight: "8px"
                }}
              >
                {user.username ? user.username.charAt(0).toUpperCase() : "U"}
              </div>
              <span className="nav-link p-0 d-none d-sm-inline" style={{ color: "var(--text-secondary)" }}>
                {user.username}
              </span>
            </Link>
            <button
              onClick={handleLogout}
              className="btn btn-outline-primary btn-sm"
            >
              Logout
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
}
