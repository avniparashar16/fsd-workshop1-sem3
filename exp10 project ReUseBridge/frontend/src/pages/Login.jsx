import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Login() {
    const { login } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const redirectTo = location.state?.from?.pathname || "/dashboard";

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [submitting, setSubmitting] = useState(false);

    async function handleSubmit(e) {
        e.preventDefault();
        setError("");

        if (!email.trim() || !password) {
            setError("Please enter both email and password.");
            return;
        }

        try {
            setSubmitting(true);
            await login(email.trim(), password);
            navigate(redirectTo, { replace: true });
        } catch (err) {
            setError(err.message);
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <section className="page-section">
            <div className="container">
                <div className="card auth-card">
                    <h1 style={{ fontSize: "1.75rem", marginBottom: "6px" }}>Welcome back</h1>
                    <p className="page-subtitle" style={{ marginBottom: "20px" }}>
                        Log in to list items, send requests, and track handovers.
                    </p>

                    {error && <div className="alert alert-error">{error}</div>}

                    <form onSubmit={handleSubmit}>
                        <div className="form-group">
                            <label htmlFor="login-email">Email Address</label>
                            <input
                                id="login-email"
                                type="email"
                                className="form-control"
                                placeholder="you@example.com"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="login-password">Password</label>
                            <input
                                id="login-password"
                                type="password"
                                className="form-control"
                                placeholder="Enter your password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                            />
                        </div>

                        <button
                            type="submit"
                            className="btn btn-primary btn-block"
                            disabled={submitting}
                        >
                            {submitting ? "Logging in…" : "Login"}
                        </button>
                    </form>

                    <p style={{ textAlign: "center", marginTop: "16px", marginBottom: 0, fontSize: "0.9rem" }}>
                        New to ReUseBridge?{" "}
                        <Link to="/register" style={{ fontWeight: 600 }}>
                            Create an account
                        </Link>
                    </p>
                </div>
            </div>
        </section>
    );
}
