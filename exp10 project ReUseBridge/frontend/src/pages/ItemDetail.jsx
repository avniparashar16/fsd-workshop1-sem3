import { useEffect, useState, useCallback } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { apiRequest } from "../api";
import { useAuth } from "../context/AuthContext";
import {
    REPORT_REASONS,
    formatDate,
    getCategoryFallbackImage,
    getStatusBadgeClass,
} from "../utils/constants";
import StatusTracker from "../components/StatusTracker";

export default function ItemDetail() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { user, refreshNotifications } = useAuth();

    const [item, setItem] = useState(null);
    const [myRequest, setMyRequest] = useState(null);
    const [pendingCount, setPendingCount] = useState(0);
    const [approvedRequest, setApprovedRequest] = useState(null);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [feedback, setFeedback] = useState("");

    const [requestMessage, setRequestMessage] = useState("");
    const [busy, setBusy] = useState(false);

    const [showReportForm, setShowReportForm] = useState(false);
    const [reportReason, setReportReason] = useState(REPORT_REASONS[0]);
    const [reportDetails, setReportDetails] = useState("");

    const loadItem = useCallback(async () => {
        try {
            setLoading(true);
            setError("");
            const data = await apiRequest(`/items/${id}`);
            setItem(data.item);
            setMyRequest(data.myRequest || null);
            setPendingCount(data.pendingRequestsCount || 0);
            setApprovedRequest(data.approvedRequest || null);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }, [id]);

    useEffect(() => {
        let active = true;
        apiRequest(`/items/${id}`)
            .then((data) => {
                if (active) {
                    setItem(data.item);
                    setMyRequest(data.myRequest || null);
                    setPendingCount(data.pendingRequestsCount || 0);
                    setApprovedRequest(data.approvedRequest || null);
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
    }, [id]);

    async function handleSendRequest(e) {
        e.preventDefault();
        setError("");
        setFeedback("");
        try {
            setBusy(true);
            const data = await apiRequest("/requests", {
                method: "POST",
                body: JSON.stringify({ itemId: item._id, message: requestMessage }),
            });
            setFeedback(data.message);
            setRequestMessage("");
            await loadItem();
            await refreshNotifications();
        } catch (err) {
            setError(err.message);
        } finally {
            setBusy(false);
        }
    }

    async function handleCancelRequest() {
        if (!myRequest) return;
        setError("");
        setFeedback("");
        try {
            setBusy(true);
            const data = await apiRequest(`/requests/${myRequest._id}/cancel`, {
                method: "PATCH",
            });
            setFeedback(data.message);
            await loadItem();
        } catch (err) {
            setError(err.message);
        } finally {
            setBusy(false);
        }
    }

    async function handleMarkHandedOver() {
        if (!approvedRequest) return;
        setError("");
        setFeedback("");
        try {
            setBusy(true);
            const data = await apiRequest(`/requests/${approvedRequest._id}/handover`, {
                method: "PATCH",
            });
            setFeedback(data.message);
            await loadItem();
            await refreshNotifications();
        } catch (err) {
            setError(err.message);
        } finally {
            setBusy(false);
        }
    }

    async function handleConfirmReceipt() {
        if (!myRequest) return;
        setError("");
        setFeedback("");
        try {
            setBusy(true);
            const data = await apiRequest(`/requests/${myRequest._id}/receive`, {
                method: "PATCH",
            });
            setFeedback(data.message);
            await loadItem();
            await refreshNotifications();
        } catch (err) {
            setError(err.message);
        } finally {
            setBusy(false);
        }
    }

    async function handleDeleteItem() {
        if (!window.confirm("Delete this listing permanently?")) return;
        setError("");
        try {
            setBusy(true);
            await apiRequest(`/items/${item._id}`, { method: "DELETE" });
            navigate("/my-listings");
        } catch (err) {
            setError(err.message);
            setBusy(false);
        }
    }

    async function handleReportSubmit(e) {
        e.preventDefault();
        setError("");
        setFeedback("");
        try {
            setBusy(true);
            const data = await apiRequest("/reports", {
                method: "POST",
                body: JSON.stringify({
                    itemId: item._id,
                    reason: reportReason,
                    details: reportDetails,
                }),
            });
            setFeedback(data.message);
            setShowReportForm(false);
            setReportDetails("");
        } catch (err) {
            setError(err.message);
        } finally {
            setBusy(false);
        }
    }

    if (loading) {
        return (
            <section className="page-section">
                <div className="container loading-box">Loading item details…</div>
            </section>
        );
    }

    if (!item) {
        return (
            <section className="page-section">
                <div className="container">
                    <div className="alert alert-error">{error || "Item not found."}</div>
                    <Link to="/items" className="btn btn-outline btn-sm">
                        ← Back to Listings
                    </Link>
                </div>
            </section>
        );
    }

    const fallbackSrc = getCategoryFallbackImage(item.category);
    const isOwner = user && item.owner?._id === user._id;
    const isAdmin = user && user.role === "admin";
    const isOpenForRequest = ["Available", "Requested"].includes(item.status) && !item.approvedRequest;
    const isApprovedRequester =
        user && myRequest && ["Approved", "Completed"].includes(myRequest.status);

    return (
        <section className="page-section">
            <div className="container">
                <div style={{ marginBottom: "16px" }}>
                    <Link to="/items" style={{ fontSize: "0.9rem", fontWeight: 500 }}>
                        ← Back to Browse Items
                    </Link>
                </div>

                {error && <div className="alert alert-error">{error}</div>}
                {feedback && <div className="alert alert-success">{feedback}</div>}

                <div className="detail-grid">
                    <div className="detail-image-wrap">
                        <img
                            src={item.imageUrl || fallbackSrc}
                            alt={item.title}
                            onError={(e) => {
                                if (e.currentTarget.src !== fallbackSrc) {
                                    e.currentTarget.src = fallbackSrc;
                                }
                            }}
                        />
                    </div>

                    <div className="card">
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px", marginBottom: "10px", flexWrap: "wrap" }}>
                            <span className="item-category-label">{item.category}</span>
                            <span className={getStatusBadgeClass(item.status)}>
                                {item.status}
                            </span>
                        </div>

                        <h1 style={{ fontSize: "1.8rem", marginBottom: "10px" }}>{item.title}</h1>
                        <p style={{ color: "var(--text)", marginBottom: "12px" }}>
                            {item.description}
                        </p>

                        <div className="detail-info-list">
                            <div className="detail-info-item">
                                <span>Condition</span>
                                <strong>{item.condition}</strong>
                            </div>
                            <div className="detail-info-item">
                                <span>Location</span>
                                <strong>{item.location}</strong>
                            </div>
                            <div className="detail-info-item">
                                <span>Listed By</span>
                                <strong>{item.owner?.name || "Community Member"}</strong>
                            </div>
                            <div className="detail-info-item">
                                <span>Listed On</span>
                                <strong>{formatDate(item.createdAt)}</strong>
                            </div>
                        </div>

                        {/* Contact info revealed only after approval for local handover */}
                        {(isOwner || isApprovedRequester || isAdmin) && item.owner?.email && !isOwner && (
                            <div className="alert alert-info">
                                <strong>Handover contact:</strong> {item.owner.name} ({item.owner.email})
                            </div>
                        )}
                        {isOwner && approvedRequest?.requester && (
                            <div className="alert alert-info">
                                <strong>Approved receiver:</strong> {approvedRequest.requester.name}
                                {approvedRequest.requester.email
                                    ? ` (${approvedRequest.requester.email})`
                                    : ""}
                                {approvedRequest.requester.location
                                    ? ` · ${approvedRequest.requester.location}`
                                    : ""}
                            </div>
                        )}

                        <div className="action-box">
                            {/* Case 1: Guest */}
                            {!user && (
                                <div>
                                    <p style={{ color: "var(--text-muted)", fontSize: "0.9rem" }}>
                                        Log in to request this item from {item.owner?.name || "the owner"}.
                                    </p>
                                    <Link to="/login" className="btn btn-primary">
                                        Login to Request
                                    </Link>
                                </div>
                            )}

                            {/* Case 2: Owner Controls */}
                            {isOwner && (
                                <div>
                                    {pendingCount > 0 && isOpenForRequest && (
                                        <div className="alert alert-info">
                                            You have <strong>{pendingCount}</strong> pending{" "}
                                            {pendingCount === 1 ? "request" : "requests"} waiting for review.{" "}
                                            <Link to="/requests" style={{ fontWeight: 600 }}>
                                                Review Requests →
                                            </Link>
                                        </div>
                                    )}

                                    <div className="action-buttons">
                                        {item.status === "Approved" && approvedRequest && (
                                            <button
                                                type="button"
                                                className="btn btn-teal"
                                                disabled={busy}
                                                onClick={handleMarkHandedOver}
                                            >
                                                Mark as Handed Over
                                            </button>
                                        )}
                                        {item.status !== "Reused" && (
                                            <>
                                                <Link
                                                    to={`/edit-item/${item._id}`}
                                                    className="btn btn-outline"
                                                >
                                                    Edit Listing
                                                </Link>
                                                <button
                                                    type="button"
                                                    className="btn btn-danger-outline"
                                                    disabled={busy}
                                                    onClick={handleDeleteItem}
                                                >
                                                    Delete
                                                </button>
                                            </>
                                        )}
                                    </div>
                                    {item.status === "Handed Over" && (
                                        <p className="form-hint" style={{ marginTop: "10px" }}>
                                            Waiting for the receiver to confirm receipt so this reuse can be counted.
                                        </p>
                                    )}
                                </div>
                            )}

                            {/* Case 3: Non-owner Logged-in User */}
                            {user && !isOwner && (
                                <div>
                                    {myRequest && myRequest.status === "Pending" && (
                                        <div>
                                            <div className="alert alert-info">
                                                Your request is <strong>Pending</strong> owner approval.
                                            </div>
                                            <button
                                                type="button"
                                                className="btn btn-danger-outline btn-sm"
                                                disabled={busy}
                                                onClick={handleCancelRequest}
                                            >
                                                Cancel Request
                                            </button>
                                        </div>
                                    )}

                                    {myRequest && myRequest.status === "Approved" && item.status === "Approved" && (
                                        <div className="alert alert-success">
                                            Your request was <strong>Approved</strong>! Meet the owner locally; once they mark it Handed Over, you can confirm receipt here.
                                        </div>
                                    )}

                                    {myRequest && myRequest.status === "Approved" && item.status === "Handed Over" && (
                                        <div>
                                            <div className="alert alert-info">
                                                The owner has marked this item as <strong>Handed Over</strong>. Confirm below once you have received it in person.
                                            </div>
                                            <button
                                                type="button"
                                                className="btn btn-teal"
                                                disabled={busy}
                                                onClick={handleConfirmReceipt}
                                            >
                                                Confirm Receipt &amp; Record Reuse
                                            </button>
                                        </div>
                                    )}

                                    {myRequest && myRequest.status === "Completed" && (
                                        <div className="alert alert-success">
                                            Completed! You confirmed receipt on {formatDate(item.receivedAt)} and this reuse is recorded.
                                        </div>
                                    )}

                                    {(!myRequest || ["Rejected", "Cancelled"].includes(myRequest.status)) && (
                                        <>
                                            {myRequest && (
                                                <div className="alert alert-error">
                                                    Your previous request was <strong>{myRequest.status}</strong>.
                                                </div>
                                            )}

                                            {isOpenForRequest ? (
                                                <form onSubmit={handleSendRequest}>
                                                    <div className="form-group">
                                                        <label htmlFor="req-msg">
                                                            Short note for the owner (optional)
                                                        </label>
                                                        <textarea
                                                            id="req-msg"
                                                            className="form-control"
                                                            style={{ minHeight: "72px" }}
                                                            placeholder="e.g., I can pick this up near Block B after 4 PM."
                                                            value={requestMessage}
                                                            onChange={(e) => setRequestMessage(e.target.value)}
                                                        />
                                                    </div>
                                                    <button
                                                        type="submit"
                                                        className="btn btn-teal"
                                                        disabled={busy}
                                                    >
                                                        {busy ? "Sending…" : "Request This Item"}
                                                    </button>
                                                </form>
                                            ) : (
                                                <div className="alert alert-info" style={{ marginBottom: 0 }}>
                                                    This item is currently <strong>{item.status}</strong> and cannot accept new requests.
                                                </div>
                                            )}
                                        </>
                                    )}

                                    {/* Report Listing Toggle */}
                                    <div style={{ marginTop: "16px", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px" }}>
                                        <button
                                            type="button"
                                            className="btn btn-outline btn-sm"
                                            onClick={() => setShowReportForm((p) => !p)}
                                        >
                                            {showReportForm ? "Close Report Form" : "Report Listing"}
                                        </button>

                                        {isAdmin && (
                                            <button
                                                type="button"
                                                className="btn btn-danger btn-sm"
                                                disabled={busy}
                                                onClick={handleDeleteItem}
                                            >
                                                Admin: Remove Listing
                                            </button>
                                        )}
                                    </div>

                                    {showReportForm && (
                                        <form onSubmit={handleReportSubmit} style={{ marginTop: "12px", padding: "14px", background: "var(--surface-alt)", borderRadius: "var(--radius-sm)", border: "1px solid var(--border)" }}>
                                            <div className="form-group">
                                                <label htmlFor="report-reason">Reason</label>
                                                <select
                                                    id="report-reason"
                                                    className="form-control"
                                                    value={reportReason}
                                                    onChange={(e) => setReportReason(e.target.value)}
                                                >
                                                    {REPORT_REASONS.map((r) => (
                                                        <option key={r} value={r}>
                                                            {r}
                                                        </option>
                                                    ))}
                                                </select>
                                            </div>
                                            <div className="form-group">
                                                <label htmlFor="report-details">Extra details (optional)</label>
                                                <textarea
                                                    id="report-details"
                                                    className="form-control"
                                                    style={{ minHeight: "64px" }}
                                                    placeholder="Briefly explain why you are reporting this listing."
                                                    value={reportDetails}
                                                    onChange={(e) => setReportDetails(e.target.value)}
                                                />
                                            </div>
                                            <button
                                                type="submit"
                                                className="btn btn-danger btn-sm"
                                                disabled={busy}
                                            >
                                                Submit Report
                                            </button>
                                        </form>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Six-stage reuse progress tracker */}
                <StatusTracker item={item} />
            </div>
        </section>
    );
}
