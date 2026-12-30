import { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../api";
import { formatDate, formatDateTime, getStatusBadgeClass } from "../utils/constants";

export default function Admin() {
    const [tab, setTab] = useState("reports");
    const [overview, setOverview] = useState({
        stats: { totalUsers: 0, totalItems: 0, reusedItems: 0, openReportsCount: 0 },
        reports: [],
        items: [],
        users: [],
    });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [feedback, setFeedback] = useState("");

    const loadOverview = useCallback(async () => {
        try {
            setLoading(true);
            setError("");
            const data = await apiRequest("/admin/overview");
            setOverview(data);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        let active = true;
        apiRequest("/admin/overview")
            .then((data) => {
                if (active) {
                    setOverview(data);
                    setError("");
                }
            })
            .catch((err) => {
                if (active) setError(err.message);
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
        };
    }, []);

    async function handleRemoveItem(itemId) {
        if (!window.confirm("Remove this listing and resolve any open reports on it?")) return;
        setError("");
        setFeedback("");
        try {
            const data = await apiRequest(`/admin/items/${itemId}`, { method: "DELETE" });
            setFeedback(data.message);
            await loadOverview();
        } catch (err) {
            setError(err.message);
        }
    }

    async function handleReportAction(reportId, action) {
        setError("");
        setFeedback("");
        try {
            const data = await apiRequest(`/admin/reports/${reportId}`, {
                method: "PATCH",
                body: JSON.stringify({ action }),
            });
            setFeedback(data.message);
            await loadOverview();
        } catch (err) {
            setError(err.message);
        }
    }

    return (
        <section className="page-section">
            <div className="container">
                <div className="page-header">
                    <div>
                        <h1>Admin Moderation Panel</h1>
                        <p className="page-subtitle">
                            Review reported listings, manage platform items, and view registered accounts.
                        </p>
                    </div>
                </div>

                {error && <div className="alert alert-error">{error}</div>}
                {feedback && <div className="alert alert-success">{feedback}</div>}

                <div className="stats-grid">
                    <div className="stat-card">
                        <div className="stat-value">{overview.stats.totalUsers}</div>
                        <div className="stat-label">Registered Users</div>
                    </div>
                    <div className="stat-card">
                        <div className="stat-value">{overview.stats.totalItems}</div>
                        <div className="stat-label">Total Listings</div>
                    </div>
                    <div className="stat-card teal">
                        <div className="stat-value">{overview.stats.reusedItems}</div>
                        <div className="stat-label">Confirmed Reuses</div>
                    </div>
                    <div className="stat-card accent">
                        <div className="stat-value">{overview.stats.openReportsCount}</div>
                        <div className="stat-label">Open Reports</div>
                    </div>
                </div>

                <div className="tabs">
                    <button
                        type="button"
                        className={`tab-btn ${tab === "reports" ? "active" : ""}`}
                        onClick={() => setTab("reports")}
                    >
                        Reports ({overview.reports.length})
                    </button>
                    <button
                        type="button"
                        className={`tab-btn ${tab === "items" ? "active" : ""}`}
                        onClick={() => setTab("items")}
                    >
                        All Listings ({overview.items.length})
                    </button>
                    <button
                        type="button"
                        className={`tab-btn ${tab === "users" ? "active" : ""}`}
                        onClick={() => setTab("users")}
                    >
                        Users ({overview.users.length})
                    </button>
                </div>

                {loading ? (
                    <div className="loading-box">Loading admin data…</div>
                ) : tab === "reports" ? (
                    overview.reports.length === 0 ? (
                        <div className="empty-state">
                            <h3>No reports submitted</h3>
                            <p>The community listings look clean right now.</p>
                        </div>
                    ) : (
                        <div className="stack-list">
                            {overview.reports.map((report) => (
                                <div key={report._id} className="request-card">
                                    <div className="request-info">
                                        <h3>
                                            {report.item ? (
                                                <Link to={`/items/${report.item._id}`}>
                                                    {report.item.title}
                                                </Link>
                                            ) : (
                                                "Deleted Listing"
                                            )}
                                        </h3>
                                        <div className="request-meta">
                                            Reason: <strong>{report.reason}</strong> · Reported by{" "}
                                            {report.reporter?.name || "Unknown"} ·{" "}
                                            {formatDateTime(report.createdAt)}
                                        </div>
                                        {report.details && (
                                            <div className="request-note">{report.details}</div>
                                        )}
                                    </div>
                                    <div className="request-actions">
                                        <span className={getStatusBadgeClass(report.status)}>
                                            {report.status}
                                        </span>
                                        {report.status === "Open" && (
                                            <div className="action-buttons">
                                                {report.item && (
                                                    <button
                                                        type="button"
                                                        className="btn btn-danger btn-sm"
                                                        onClick={() =>
                                                            handleRemoveItem(report.item._id)
                                                        }
                                                    >
                                                        Remove Listing
                                                    </button>
                                                )}
                                                <button
                                                    type="button"
                                                    className="btn btn-outline btn-sm"
                                                    onClick={() =>
                                                        handleReportAction(report._id, "dismiss")
                                                    }
                                                >
                                                    Dismiss
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )
                ) : tab === "items" ? (
                    <div className="table-wrap">
                        <table>
                            <thead>
                                <tr>
                                    <th>Title</th>
                                    <th>Owner</th>
                                    <th>Category</th>
                                    <th>Stage</th>
                                    <th>Listed</th>
                                    <th>Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {overview.items.map((item) => (
                                    <tr key={item._id}>
                                        <td>
                                            <Link
                                                to={`/items/${item._id}`}
                                                style={{ fontWeight: 600 }}
                                            >
                                                {item.title}
                                            </Link>
                                        </td>
                                        <td>{item.owner?.name || "—"}</td>
                                        <td>{item.category}</td>
                                        <td>
                                            <span className={getStatusBadgeClass(item.status)}>
                                                {item.status}
                                            </span>
                                        </td>
                                        <td>{formatDate(item.createdAt)}</td>
                                        <td>
                                            <button
                                                type="button"
                                                className="btn btn-danger-outline btn-sm"
                                                onClick={() => handleRemoveItem(item._id)}
                                            >
                                                Remove
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <div className="table-wrap">
                        <table>
                            <thead>
                                <tr>
                                    <th>Name</th>
                                    <th>Email</th>
                                    <th>Location</th>
                                    <th>Role</th>
                                    <th>Joined</th>
                                </tr>
                            </thead>
                            <tbody>
                                {overview.users.map((u) => (
                                    <tr key={u._id}>
                                        <td style={{ fontWeight: 600 }}>{u.name}</td>
                                        <td>{u.email}</td>
                                        <td>{u.location || "—"}</td>
                                        <td>
                                            <span
                                                className={`badge ${
                                                    u.role === "admin"
                                                        ? "badge-approved"
                                                        : "badge-available"
                                                }`}
                                            >
                                                {u.role}
                                            </span>
                                        </td>
                                        <td>{formatDate(u.createdAt)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </section>
    );
}
