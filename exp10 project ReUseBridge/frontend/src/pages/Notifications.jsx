import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../api";
import { useAuth } from "../context/AuthContext";
import { formatDateTime } from "../utils/constants";

export default function Notifications() {
    const { setUnreadCount } = useAuth();
    const [notifications, setNotifications] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        let active = true;
        apiRequest("/notifications")
            .then((data) => {
                if (active) {
                    setNotifications(data.notifications || []);
                    setUnreadCount(data.unreadCount || 0);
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
    }, [setUnreadCount]);

    async function markAsRead(id) {
        try {
            await apiRequest(`/notifications/${id}/read`, { method: "PATCH" });
            setNotifications((prev) =>
                prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
            );
            setUnreadCount((c) => Math.max(0, c - 1));
        } catch (err) {
            setError(err.message);
        }
    }

    async function markAllRead() {
        try {
            await apiRequest("/notifications/read-all", { method: "PATCH" });
            setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
            setUnreadCount(0);
        } catch (err) {
            setError(err.message);
        }
    }

    const hasUnread = notifications.some((n) => !n.isRead);

    return (
        <section className="page-section">
            <div className="container" style={{ maxWidth: "820px" }}>
                <div className="page-header">
                    <div>
                        <h1>Notifications</h1>
                        <p className="page-subtitle">
                            Updates on your listings, requests, approvals, and confirmed reuses.
                        </p>
                    </div>
                    {hasUnread && (
                        <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={markAllRead}
                        >
                            Mark All Read
                        </button>
                    )}
                </div>

                {error && <div className="alert alert-error">{error}</div>}

                {loading ? (
                    <div className="loading-box">Loading alerts…</div>
                ) : notifications.length === 0 ? (
                    <div className="empty-state">
                        <h3>No notifications yet</h3>
                        <p>When someone requests your item or responds to yours, you will see it here.</p>
                    </div>
                ) : (
                    <div className="stack-list">
                        {notifications.map((n) => (
                            <div
                                key={n._id}
                                className={`notif-card ${n.isRead ? "" : "unread"}`}
                            >
                                <div>
                                    <div style={{ fontWeight: n.isRead ? 400 : 600 }}>
                                        {n.message}
                                    </div>
                                    <div style={{ fontSize: "0.78rem", color: "var(--text-muted)", marginTop: "3px" }}>
                                        {formatDateTime(n.createdAt)}
                                    </div>
                                </div>
                                <div className="action-buttons">
                                    {n.link && (
                                        <Link to={n.link} className="btn btn-outline btn-sm">
                                            Open
                                        </Link>
                                    )}
                                    {!n.isRead && (
                                        <button
                                            type="button"
                                            className="btn btn-teal btn-sm"
                                            onClick={() => markAsRead(n._id)}
                                        >
                                            Read
                                        </button>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </section>
    );
}
