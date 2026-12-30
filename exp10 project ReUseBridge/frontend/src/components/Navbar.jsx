import { useState } from "react";
import { NavLink, Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
    const { user, unreadCount, logout } = useAuth();
    const [menuOpen, setMenuOpen] = useState(false);
    const navigate = useNavigate();

    function handleLogout() {
        logout();
        setMenuOpen(false);
        navigate("/");
    }

    function closeMenu() {
        setMenuOpen(false);
    }

    return (
        <header className="navbar">
            <div className="container navbar-inner">
                <Link to="/" className="brand" onClick={closeMenu}>
                    <span className="brand-mark">RB</span>
                    <span>
                        <span className="brand-re">Re</span>UseBridge
                    </span>
                </Link>

                <button
                    type="button"
                    className="nav-toggle"
                    aria-label="Toggle navigation"
                    onClick={() => setMenuOpen((prev) => !prev)}
                >
                    {menuOpen ? "✕" : "☰"}
                </button>

                <nav className={`nav-menu ${menuOpen ? "open" : ""}`}>
                    <NavLink to="/" end className="nav-link" onClick={closeMenu}>
                        Home
                    </NavLink>
                    <NavLink to="/items" className="nav-link" onClick={closeMenu}>
                        Browse Items
                    </NavLink>

                    {user ? (
                        <>
                            <NavLink to="/add-item" className="nav-link" onClick={closeMenu}>
                                Add Item
                            </NavLink>
                            <NavLink to="/dashboard" className="nav-link" onClick={closeMenu}>
                                Dashboard
                            </NavLink>
                            <NavLink to="/requests" className="nav-link" onClick={closeMenu}>
                                Requests
                            </NavLink>
                            <NavLink to="/my-listings" className="nav-link" onClick={closeMenu}>
                                My Listings
                            </NavLink>
                            <NavLink
                                to="/notifications"
                                className="nav-link notif-link"
                                onClick={closeMenu}
                            >
                                Alerts
                                {unreadCount > 0 && (
                                    <span className="notif-badge">{unreadCount}</span>
                                )}
                            </NavLink>
                            {user.role === "admin" && (
                                <NavLink to="/admin" className="nav-link" onClick={closeMenu}>
                                    Admin
                                </NavLink>
                            )}
                            <span className="nav-divider" />
                            <NavLink to="/profile" className="nav-link" onClick={closeMenu}>
                                {user.name.split(" ")[0]}
                            </NavLink>
                            <button
                                type="button"
                                className="btn btn-outline btn-sm"
                                onClick={handleLogout}
                            >
                                Logout
                            </button>
                        </>
                    ) : (
                        <>
                            <span className="nav-divider" />
                            <NavLink to="/login" className="nav-link" onClick={closeMenu}>
                                Login
                            </NavLink>
                            <Link
                                to="/register"
                                className="btn btn-teal btn-sm"
                                onClick={closeMenu}
                            >
                                Register
                            </Link>
                        </>
                    )}
                </nav>
            </div>
        </header>
    );
}
