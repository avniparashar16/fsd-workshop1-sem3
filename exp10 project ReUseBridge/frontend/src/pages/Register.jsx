import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Register() {
    const { register } = useAuth();
    const navigate = useNavigate();

    const [form, setForm] = useState({
        name: "",
        email: "",
        location: "",
        password: "",
        confirmPassword: "",
    });
    const [error, setError] = useState("");
    const [submitting, setSubmitting] = useState(false);

    function handleChange(e) {
        setForm({ ...form, [e.target.name]: e.target.value });
    }

    async function handleSubmit(e) {
        e.preventDefault();
        setError("");

        if (!form.name.trim() || !form.email.trim() || !form.password) {
            setError("Name, email, and password are required.");
            return;
        }
        if (form.password.length < 6) {
            setError("Password must be at least 6 characters.");
            return;
        }
        if (form.password !== form.confirmPassword) {
            setError("Passwords do not match.");
            return;
        }

        try {
            setSubmitting(true);
            await register(form.name.trim(), form.email.trim(), form.password, form.location.trim());
            navigate("/dashboard", { replace: true });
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
                    <h1 style={{ fontSize: "1.75rem", marginBottom: "6px" }}>Create account</h1>
                    <p className="page-subtitle" style={{ marginBottom: "20px" }}>
                        Join your campus reuse community. Standard accounts are created automatically.
                    </p>

                    {error && <div className="alert alert-error">{error}</div>}

                    <form onSubmit={handleSubmit}>
                        <div className="form-group">
                            <label htmlFor="reg-name">Full Name</label>
                            <input
                                id="reg-name"
                                name="name"
                                type="text"
                                className="form-control"
                                placeholder="e.g., Avni Parashar"
                                value={form.name}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="reg-email">Email Address</label>
                            <input
                                id="reg-email"
                                name="email"
                                type="email"
                                className="form-control"
                                placeholder="you@college.edu"
                                value={form.email}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="reg-location">Locality / Campus Hostel (optional)</label>
                            <input
                                id="reg-location"
                                name="location"
                                type="text"
                                className="form-control"
                                placeholder="e.g., Indirapuram, ABES Hostel 1"
                                value={form.location}
                                onChange={handleChange}
                            />
                        </div>

                        <div className="form-row">
                            <div className="form-group">
                                <label htmlFor="reg-password">Password</label>
                                <input
                                    id="reg-password"
                                    name="password"
                                    type="password"
                                    className="form-control"
                                    placeholder="Min. 6 chars"
                                    value={form.password}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                            <div className="form-group">
                                <label htmlFor="reg-confirm">Confirm</label>
                                <input
                                    id="reg-confirm"
                                    name="confirmPassword"
                                    type="password"
                                    className="form-control"
                                    placeholder="Repeat password"
                                    value={form.confirmPassword}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                        </div>

                        <button
                            type="submit"
                            className="btn btn-teal btn-block"
                            disabled={submitting}
                        >
                            {submitting ? "Creating account…" : "Register"}
                        </button>
                    </form>

                    <p style={{ textAlign: "center", marginTop: "16px", marginBottom: 0, fontSize: "0.9rem" }}>
                        Already have an account?{" "}
                        <Link to="/login" style={{ fontWeight: 600 }}>
                            Login here
                        </Link>
                    </p>
                </div>
            </div>
        </section>
    );
}
