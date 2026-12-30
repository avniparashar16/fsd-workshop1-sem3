import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../api";
import { useAuth } from "../context/AuthContext";
import { formatDate, getStatusBadgeClass } from "../utils/constants";

export default function MyListings() {
    const { user } = useAuth();
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [feedback, setFeedback] = useState("");

    useEffect(() => {
        if (!user?._id) return;
        let active = true;
        apiRequest(`/items?owner=${user._id}`)
            .then((data) => {
                if (active) {
                    setItems(data.items || []);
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
    }, [user]);

    async function handleDelete(itemId) {
        if (!window.confirm("Remove this listing permanently?")) return;
        setError("");
        setFeedback("");
        try {
            await apiRequest(`/items/${itemId}`, { method: "DELETE" });
            setFeedback("Listing deleted.");
            setItems((prev) => prev.filter((item) => item._id !== itemId));
        } catch (err) {
            setError(err.message);
        }
    }

    return (
        <section className="page-section">
            <div className="container">
                <div className="page-header">
                    <div>
                        <h1>My Listings</h1>
                        <p className="page-subtitle">
                            Track, edit, or remove the resources you have posted on ReUseBridge.
                        </p>
                    </div>
                    <Link to="/add-item" className="btn btn-teal">
                        + Add New Item
                    </Link>
                </div>

                {error && <div className="alert alert-error">{error}</div>}
                {feedback && <div className="alert alert-success">{feedback}</div>}

                {loading ? (
                    <div className="loading-box">Loading your listings…</div>
                ) : items.length === 0 ? (
                    <div className="empty-state">
                        <h3>You haven’t listed any items yet</h3>
                        <p>Share an unused book, calculator, or hostel item with your campus.</p>
                        <Link to="/add-item" className="btn btn-primary btn-sm">
                            List Your First Item
                        </Link>
                    </div>
                ) : (
                    <div className="table-wrap">
                        <table>
                            <thead>
                                <tr>
                                    <th>Item</th>
                                    <th>Category</th>
                                    <th>Condition</th>
                                    <th>Location</th>
                                    <th>Stage</th>
                                    <th>Listed On</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {items.map((item) => (
                                    <tr key={item._id}>
                                        <td>
                                            <Link
                                                to={`/items/${item._id}`}
                                                style={{ fontWeight: 600 }}
                                            >
                                                {item.title}
                                            </Link>
                                        </td>
                                        <td>{item.category}</td>
                                        <td>{item.condition}</td>
                                        <td>{item.location}</td>
                                        <td>
                                            <span className={getStatusBadgeClass(item.status)}>
                                                {item.status}
                                            </span>
                                        </td>
                                        <td>{formatDate(item.createdAt)}</td>
                                        <td>
                                            <div className="action-buttons">
                                                <Link
                                                    to={`/items/${item._id}`}
                                                    className="btn btn-outline btn-sm"
                                                >
                                                    View
                                                </Link>
                                                {item.status !== "Reused" && (
                                                    <>
                                                        <Link
                                                            to={`/edit-item/${item._id}`}
                                                            className="btn btn-outline btn-sm"
                                                        >
                                                            Edit
                                                        </Link>
                                                        <button
                                                            type="button"
                                                            className="btn btn-danger-outline btn-sm"
                                                            onClick={() => handleDelete(item._id)}
                                                        >
                                                            Delete
                                                        </button>
                                                    </>
                                                )}
                                            </div>
                                        </td>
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
