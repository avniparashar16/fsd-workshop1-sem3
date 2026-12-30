import { useEffect, useState } from "react";
import { apiRequest } from "../api";
import { useAuth } from "../context/AuthContext";
import { formatDate } from "../utils/constants";

export default function Profile() {
    const { user, updateUserLocal } = useAuth();
    const [summary, setSummary] = useState(null);
    const [name, setName] = useState(user?.name || "");
    const [location, setLocation] = useState(user?.location || "");
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [feedback, setFeedback] = useState("");

    useEffect(() => {
        async function loadProfile() {
            try {
                const data = await apiRequest("/auth/me");
                setName(data.user.name);
                setLocation(data.user.location || "");
                setSummary(data.summary);
            } catch (err) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        }
        loadProfile();
    }, []);

    async function handleSave(e) {
        e.preventDefault();
        setError("");
        setFeedback("");
        try {
            setSaving(true);
            const data = await apiRequest("/auth/me", {
                method: "PUT",
                body: JSON.stringify({ name: name.trim(), location: location.trim() }),
            });
            updateUserLocal(data.user);
            setFeedback(data.message);
        } catch (err) {
            setError(err.message);
        } finally {
            setSaving(false);
        }
    }

    return (
        <section className="page-section">
            <div className="container" style={{ maxWidth: "760px" }}>
                <div className="page-header">
                    <div>
                        <h1>My Profile</h1>
                        <p className="page-subtitle">
                            Manage your display details and view your reuse contribution.
                        </p>
                    </div>
                    <span className={`badge ${user?.role === "admin" ? "badge-approved" : "badge-available"}`}>
                        Role: {user?.role}
                    </span>
                </div>

                {error && <div className="alert alert-error">{error}</div>}
                {feedback && <div className="alert alert-success">{feedback}</div>}

                {loading ? (
                    <div className="loading-box">Loading profile…</div>
                ) : (
                    <>
                        <div className="stats-grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))" }}>
                            <div className="stat-card">
                                <div className="stat-value">{summary?.listedCount ?? 0}</div>
                                <div className="stat-label">Items Listed</div>
                            </div>
                            <div className="stat-card teal">
                                <div className="stat-value">{summary?.reusedSharedCount ?? 0}</div>
                                <div className="stat-label">Shared &amp; Reused</div>
                            </div>
                            <div className="stat-card teal">
                                <div className="stat-value">{summary?.reusedReceivedCount ?? 0}</div>
                                <div className="stat-label">Received &amp; Reused</div>
                            </div>
                            <div className="stat-card amber">
                                <div className="stat-value">{summary?.requestsSentCount ?? 0}</div>
                                <div className="stat-label">Total Requests Sent</div>
                            </div>
                        </div>

                        <div className="card">
                            <h3 style={{ marginBottom: "14px" }}>Account Information</h3>
                            <form onSubmit={handleSave}>
                                <div className="form-group">
                                    <label htmlFor="prof-email">Email (read-only)</label>
                                    <input
                                        id="prof-email"
                                        type="email"
                                        className="form-control"
                                        value={user?.email || ""}
                                        disabled
                                    />
                                </div>

                                <div className="form-row">
                                    <div className="form-group">
                                        <label htmlFor="prof-name">Full Name</label>
                                        <input
                                            id="prof-name"
                                            type="text"
                                            className="form-control"
                                            value={name}
                                            onChange={(e) => setName(e.target.value)}
                                            required
                                        />
                                    </div>
                                    <div className="form-group">
                                        <label htmlFor="prof-location">Default Locality</label>
                                        <input
                                            id="prof-location"
                                            type="text"
                                            className="form-control"
                                            placeholder="e.g., Indirapuram"
                                            value={location}
                                            onChange={(e) => setLocation(e.target.value)}
                                        />
                                    </div>
                                </div>

                                <p className="form-hint" style={{ marginBottom: "16px" }}>
                                    Member since {formatDate(user?.createdAt)}
                                </p>

                                <button
                                    type="submit"
                                    className="btn btn-primary"
                                    disabled={saving}
                                >
                                    {saving ? "Saving…" : "Save Changes"}
                                </button>
                            </form>
                        </div>
                    </>
                )}
            </div>
        </section>
    );
}
