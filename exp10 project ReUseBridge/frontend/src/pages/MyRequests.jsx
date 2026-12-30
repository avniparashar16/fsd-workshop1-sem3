import { useEffect, useState, useCallback } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { apiRequest } from "../api";
import { useAuth } from "../context/AuthContext";
import { formatDateTime, getStatusBadgeClass } from "../utils/constants";

export default function MyRequests() {
    const [searchParams, setSearchParams] = useSearchParams();
    const initialTab = searchParams.get("tab") === "sent" ? "sent" : "received";
    const [activeTab, setActiveTab] = useState(initialTab);
    const { refreshNotifications } = useAuth();

    const [sent, setSent] = useState([]);
    const [received, setReceived] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [feedback, setFeedback] = useState("");
    const [busyId, setBusyId] = useState(null);

    const loadRequests = useCallback(async () => {
        try {
            setLoading(true);
            setError("");
            const data = await apiRequest("/requests");
            setSent(data.sent || []);
            setReceived(data.received || []);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        let active = true;
        apiRequest("/requests")
            .then((data) => {
                if (active) {
                    setSent(data.sent || []);
                    setReceived(data.received || []);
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

    function switchTab(tab) {
        setActiveTab(tab);
        setSearchParams({ tab });
        setFeedback("");
        setError("");
    }

    async function runAction(requestId, url, method, body) {
        setError("");
        setFeedback("");
        try {
            setBusyId(requestId);
            const data = await apiRequest(url, {
                method,
                ...(body ? { body: JSON.stringify(body) } : {}),
            });
            setFeedback(data.message);
            await loadRequests();
            await refreshNotifications();
        } catch (err) {
            setError(err.message);
        } finally {
            setBusyId(null);
        }
    }

    return (
        <section className="page-section">
            <div className="container">
                <div className="page-header">
                    <div>
                        <h1>My Requests &amp; Handovers</h1>
                        <p className="page-subtitle">
                            Approve incoming requests, mark handovers, and confirm items you receive.
                        </p>
                    </div>
                </div>

                {error && <div className="alert alert-error">{error}</div>}
                {feedback && <div className="alert alert-success">{feedback}</div>}

                <div className="tabs">
                    <button
                        type="button"
                        className={`tab-btn ${activeTab === "received" ? "active" : ""}`}
                        onClick={() => switchTab("received")}
                    >
                        Incoming Requests ({received.length})
                    </button>
                    <button
                        type="button"
                        className={`tab-btn ${activeTab === "sent" ? "active" : ""}`}
                        onClick={() => switchTab("sent")}
                    >
                        Requests I Sent ({sent.length})
                    </button>
                </div>

                {loading ? (
                    <div className="loading-box">Loading requests…</div>
                ) : activeTab === "received" ? (
                    received.length === 0 ? (
                        <div className="empty-state">
                            <h3>No incoming requests yet</h3>
                            <p>When someone requests one of your listed items, it will appear here.</p>
                        </div>
                    ) : (
                        <div className="stack-list">
                            {received.map((req) => {
                                const itemStatus = req.item?.status;
                                const isBusy = busyId === req._id;

                                return (
                                    <div key={req._id} className="request-card">
                                        <div className="request-info">
                                            <h3>
                                                <Link to={`/items/${req.item?._id}`}>
                                                    {req.item?.title || "Removed Item"}
                                                </Link>
                                            </h3>
                                            <div className="request-meta">
                                                Requested by <strong>{req.requester?.name}</strong>
                                                {req.requester?.location
                                                    ? ` (${req.requester.location})`
                                                    : ""}
                                                {" · "}
                                                {formatDateTime(req.createdAt)}
                                            </div>
                                            {req.message && (
                                                <div className="request-note">“{req.message}”</div>
                                            )}
                                            {["Approved", "Completed"].includes(req.status) &&
                                                req.requester?.email && (
                                                    <div style={{ fontSize: "0.84rem", color: "var(--teal-dark)" }}>
                                                        Contact: {req.requester.email}
                                                    </div>
                                                )}
                                            {itemStatus && (
                                                <div style={{ fontSize: "0.82rem", color: "var(--text-muted)", marginTop: "4px" }}>
                                                    Item stage:{" "}
                                                    <span className={getStatusBadgeClass(itemStatus)}>
                                                        {itemStatus}
                                                    </span>
                                                </div>
                                            )}
                                        </div>

                                        <div className="request-actions">
                                            <span className={getStatusBadgeClass(req.status)}>
                                                Request: {req.status}
                                            </span>

                                            {req.status === "Pending" && (
                                                <div className="action-buttons">
                                                    <button
                                                        type="button"
                                                        className="btn btn-teal btn-sm"
                                                        disabled={isBusy}
                                                        onClick={() =>
                                                            runAction(
                                                                req._id,
                                                                `/requests/${req._id}/respond`,
                                                                "PATCH",
                                                                { action: "approve" }
                                                            )
                                                        }
                                                    >
                                                        Approve
                                                    </button>
                                                    <button
                                                        type="button"
                                                        className="btn btn-danger-outline btn-sm"
                                                        disabled={isBusy}
                                                        onClick={() =>
                                                            runAction(
                                                                req._id,
                                                                `/requests/${req._id}/respond`,
                                                                "PATCH",
                                                                { action: "reject" }
                                                            )
                                                        }
                                                    >
                                                        Reject
                                                    </button>
                                                </div>
                                            )}

                                            {req.status === "Approved" &&
                                                itemStatus === "Approved" && (
                                                    <button
                                                        type="button"
                                                        className="btn btn-primary btn-sm"
                                                        disabled={isBusy}
                                                        onClick={() =>
                                                            runAction(
                                                                req._id,
                                                                `/requests/${req._id}/handover`,
                                                                "PATCH"
                                                            )
                                                        }
                                                    >
                                                        Mark Handed Over
                                                    </button>
                                                )}

                                            {req.status === "Approved" &&
                                                itemStatus === "Handed Over" && (
                                                    <span style={{ fontSize: "0.82rem", color: "var(--text-muted)" }}>
                                                        Awaiting receiver confirmation
                                                    </span>
                                                )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )
                ) : sent.length === 0 ? (
                    <div className="empty-state">
                        <h3>You haven’t requested any items yet</h3>
                        <p>Browse available resources to request something useful.</p>
                        <Link to="/items" className="btn btn-teal btn-sm">
                            Browse Items
                        </Link>
                    </div>
                ) : (
                    <div className="stack-list">
                        {sent.map((req) => {
                            const itemStatus = req.item?.status;
                            const isBusy = busyId === req._id;

                            return (
                                <div key={req._id} className="request-card">
                                    <div className="request-info">
                                        <h3>
                                            <Link to={`/items/${req.item?._id}`}>
                                                {req.item?.title || "Removed Item"}
                                            </Link>
                                        </h3>
                                        <div className="request-meta">
                                            Owner: <strong>{req.owner?.name}</strong>
                                            {req.item?.location ? ` · ${req.item.location}` : ""}
                                            {" · "}
                                            {formatDateTime(req.createdAt)}
                                        </div>
                                        {req.message && (
                                            <div className="request-note">Your note: “{req.message}”</div>
                                        )}
                                        {["Approved", "Completed"].includes(req.status) &&
                                            req.owner?.email && (
                                                <div style={{ fontSize: "0.84rem", color: "var(--teal-dark)" }}>
                                                    Owner contact: {req.owner.email}
                                                </div>
                                            )}
                                        {itemStatus && (
                                            <div style={{ fontSize: "0.82rem", color: "var(--text-muted)", marginTop: "4px" }}>
                                                Item stage:{" "}
                                                <span className={getStatusBadgeClass(itemStatus)}>
                                                    {itemStatus}
                                                </span>
                                            </div>
                                        )}
                                    </div>

                                    <div className="request-actions">
                                        <span className={getStatusBadgeClass(req.status)}>
                                            Request: {req.status}
                                        </span>

                                        {req.status === "Pending" && (
                                            <button
                                                type="button"
                                                className="btn btn-danger-outline btn-sm"
                                                disabled={isBusy}
                                                onClick={() =>
                                                    runAction(
                                                        req._id,
                                                        `/requests/${req._id}/cancel`,
                                                        "PATCH"
                                                    )
                                                }
                                            >
                                                Cancel Request
                                            </button>
                                        )}

                                        {req.status === "Approved" &&
                                            itemStatus === "Handed Over" && (
                                                <button
                                                    type="button"
                                                    className="btn btn-teal btn-sm"
                                                    disabled={isBusy}
                                                    onClick={() =>
                                                        runAction(
                                                            req._id,
                                                            `/requests/${req._id}/receive`,
                                                            "PATCH"
                                                        )
                                                    }
                                                >
                                                    Confirm Receipt
                                                </button>
                                            )}

                                        {req.status === "Approved" &&
                                            itemStatus === "Approved" && (
                                                <span style={{ fontSize: "0.82rem", color: "var(--text-muted)" }}>
                                                    Waiting for owner handover
                                                </span>
                                            )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </section>
    );
}
