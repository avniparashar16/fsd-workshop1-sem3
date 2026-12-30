import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../api";
import { useAuth } from "../context/AuthContext";
import { formatDateTime, getStatusBadgeClass } from "../utils/constants";
import CategoryChart from "../components/CategoryChart";

export default function Dashboard() {
    const { user } = useAuth();
    const [communityStats, setCommunityStats] = useState(null);
    const [myStats, setMyStats] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        async function loadDashboard() {
            try {
                setLoading(true);
                const [community, personal] = await Promise.all([
                    apiRequest("/items/stats"),
                    apiRequest("/items/my-stats"),
                ]);
                setCommunityStats(community);
                setMyStats(personal);
            } catch (err) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        }
        loadDashboard();
    }, []);

    if (loading) {
        return (
            <section className="page-section">
                <div className="container loading-box">Loading dashboard statistics…</div>
            </section>
        );
    }

    return (
        <section className="page-section">
            <div className="container">
                <div className="page-header">
                    <div>
                        <h1>Dashboard</h1>
                        <p className="page-subtitle">
                            Welcome back, {user?.name}. Live reuse metrics fetched directly from MongoDB.
                        </p>
                    </div>
                    <div className="action-buttons">
                        <Link to="/add-item" className="btn btn-teal">
                            + Add Item
                        </Link>
                        <Link to="/requests" className="btn btn-outline">
                            Manage Requests
                        </Link>
                    </div>
                </div>

                {error && <div className="alert alert-error">{error}</div>}

                {/* 4 Core PPT Statistic Cards */}
                <div className="stats-grid">
                    <div className="stat-card">
                        <div className="stat-value">{communityStats?.totalListed ?? 0}</div>
                        <div className="stat-label">Total Items Listed</div>
                    </div>
                    <div className="stat-card">
                        <div className="stat-value">{communityStats?.available ?? 0}</div>
                        <div className="stat-label">Available Items</div>
                    </div>
                    <div className="stat-card amber">
                        <div className="stat-value">{communityStats?.pendingRequests ?? 0}</div>
                        <div className="stat-label">Pending Requests</div>
                    </div>
                    <div className="stat-card teal">
                        <div className="stat-value">{communityStats?.reused ?? 0}</div>
                        <div className="stat-label">Successfully Reused</div>
                    </div>
                </div>

                {/* Personal Quick Summary */}
                <div className="card" style={{ marginBottom: "22px" }}>
                    <h3 style={{ marginBottom: "12px" }}>Your Activity at a Glance</h3>
                    <div className="quick-links-grid">
                        <Link to="/my-listings" className="quick-link-card">
                            {myStats?.myListed ?? 0} My Listings
                            <small>{myStats?.myAvailable ?? 0} currently available</small>
                        </Link>
                        <Link to="/requests?tab=received" className="quick-link-card">
                            {myStats?.myPendingIncoming ?? 0} Incoming Pending
                            <small>{myStats?.myActiveHandovers ?? 0} approved / handing over</small>
                        </Link>
                        <Link to="/requests?tab=sent" className="quick-link-card">
                            {myStats?.myPendingSent ?? 0} Requests Sent
                            <small>{myStats?.myReusedReceived ?? 0} received &amp; reused</small>
                        </Link>
                        <Link to="/profile" className="quick-link-card">
                            {myStats?.myReusedShared ?? 0} Items You Shared
                            <small>Confirmed reused by others</small>
                        </Link>
                    </div>
                </div>

                {/* Chart.js Category Chart + Recent Activity */}
                <div className="dashboard-grid">
                    <div className="card">
                        <h3 style={{ marginBottom: "4px" }}>Items by Category (Listed vs Reused)</h3>
                        <p style={{ fontSize: "0.84rem", color: "var(--text-muted)", marginBottom: "14px" }}>
                            Generated via MongoDB aggregation and Chart.js
                        </p>
                        <CategoryChart byCategory={communityStats?.byCategory || []} />
                    </div>

                    <div className="card">
                        <h3 style={{ marginBottom: "10px" }}>Recent Community Activity</h3>
                        {(communityStats?.recentActivity || []).length === 0 ? (
                            <p style={{ color: "var(--text-muted)", margin: 0 }}>
                                No community activity yet.
                            </p>
                        ) : (
                            <ul className="activity-list">
                                {communityStats.recentActivity.map((entry) => (
                                    <li key={entry._id} className="activity-item">
                                        <div>
                                            <Link
                                                to={`/items/${entry._id}`}
                                                className="activity-title"
                                            >
                                                {entry.title}
                                            </Link>
                                            <div className="activity-meta">
                                                {entry.category} · {entry.ownerName} ·{" "}
                                                {formatDateTime(entry.timestamp)}
                                            </div>
                                        </div>
                                        <span className={getStatusBadgeClass(entry.status)}>
                                            {entry.status}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                </div>
            </div>
        </section>
    );
}
