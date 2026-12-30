import { useEffect, useState } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { apiRequest } from "../api";
import { useAuth } from "../context/AuthContext";
import { CATEGORIES, CONDITIONS, getCategoryFallbackImage } from "../utils/constants";

export default function AddItem() {
    const { id } = useParams(); // If present, we are editing an existing item
    const isEditMode = Boolean(id);
    const { user } = useAuth();
    const navigate = useNavigate();

    const [form, setForm] = useState({
        title: "",
        description: "",
        category: "Books",
        condition: "Good",
        location: user?.location || "",
        imageUrl: "",
    });
    const [loading, setLoading] = useState(isEditMode);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        if (!isEditMode) return;

        async function loadItem() {
            try {
                const data = await apiRequest(`/items/${id}`);
                const item = data.item;
                setForm({
                    title: item.title,
                    description: item.description,
                    category: item.category,
                    condition: item.condition,
                    location: item.location,
                    imageUrl: item.imageUrl || "",
                });
            } catch (err) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        }
        loadItem();
    }, [id, isEditMode]);

    function handleChange(e) {
        setForm({ ...form, [e.target.name]: e.target.value });
    }

    async function handleSubmit(e) {
        e.preventDefault();
        setError("");

        if (!form.title.trim() || !form.description.trim() || !form.location.trim()) {
            setError("Please fill in title, description, and location.");
            return;
        }

        try {
            setSubmitting(true);
            if (isEditMode) {
                await apiRequest(`/items/${id}`, {
                    method: "PUT",
                    body: JSON.stringify(form),
                });
                navigate(`/items/${id}`);
            } else {
                const data = await apiRequest("/items", {
                    method: "POST",
                    body: JSON.stringify(form),
                });
                navigate(`/items/${data.item._id}`);
            }
        } catch (err) {
            setError(err.message);
        } finally {
            setSubmitting(false);
        }
    }

    const previewFallback = getCategoryFallbackImage(form.category);

    return (
        <section className="page-section">
            <div className="container">
                <div className="card form-card">
                    <h1 style={{ fontSize: "1.75rem", marginBottom: "6px" }}>
                        {isEditMode ? "Edit Listing" : "List an Unused Item"}
                    </h1>
                    <p className="page-subtitle" style={{ marginBottom: "20px" }}>
                        {isEditMode
                            ? "Update details for your shared resource."
                            : "Share something usable with people nearby. Leave the image URL blank to use a clean category placeholder."}
                    </p>

                    {error && <div className="alert alert-error">{error}</div>}

                    {loading ? (
                        <div className="loading-box">Loading item details…</div>
                    ) : (
                        <form onSubmit={handleSubmit}>
                            <div className="form-group">
                                <label htmlFor="item-title">Item Title</label>
                                <input
                                    id="item-title"
                                    name="title"
                                    type="text"
                                    className="form-control"
                                    placeholder="e.g., Casio fx-991EX Scientific Calculator"
                                    value={form.title}
                                    onChange={handleChange}
                                    required
                                />
                            </div>

                            <div className="form-row">
                                <div className="form-group">
                                    <label htmlFor="item-category">Category</label>
                                    <select
                                        id="item-category"
                                        name="category"
                                        className="form-control"
                                        value={form.category}
                                        onChange={handleChange}
                                    >
                                        {CATEGORIES.map((cat) => (
                                            <option key={cat} value={cat}>
                                                {cat}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div className="form-group">
                                    <label htmlFor="item-condition">Condition</label>
                                    <select
                                        id="item-condition"
                                        name="condition"
                                        className="form-control"
                                        value={form.condition}
                                        onChange={handleChange}
                                    >
                                        {CONDITIONS.map((cond) => (
                                            <option key={cond} value={cond}>
                                                {cond}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div className="form-group">
                                <label htmlFor="item-description">Description</label>
                                <textarea
                                    id="item-description"
                                    name="description"
                                    className="form-control"
                                    placeholder="Describe the condition, edition/model, and anything included."
                                    value={form.description}
                                    onChange={handleChange}
                                    required
                                />
                            </div>

                            <div className="form-group">
                                <label htmlFor="item-location">Handover Location / Locality</label>
                                <input
                                    id="item-location"
                                    name="location"
                                    type="text"
                                    className="form-control"
                                    placeholder="e.g., ABES Campus Block B, Indirapuram, Raj Nagar"
                                    value={form.location}
                                    onChange={handleChange}
                                    required
                                />
                            </div>

                            <div className="form-group">
                                <label htmlFor="item-image">Image URL (optional)</label>
                                <input
                                    id="item-image"
                                    name="imageUrl"
                                    type="url"
                                    className="form-control"
                                    placeholder="https://example.com/item-photo.jpg"
                                    value={form.imageUrl}
                                    onChange={handleChange}
                                />
                                <div className="form-hint">
                                    Optional direct http/https image link. A category illustration is shown automatically if left empty.
                                </div>
                            </div>

                            <div
                                style={{
                                    border: "1px solid var(--border)",
                                    borderRadius: "var(--radius-sm)",
                                    overflow: "hidden",
                                    maxWidth: "240px",
                                    marginBottom: "20px",
                                }}
                            >
                                <img
                                    src={form.imageUrl || previewFallback}
                                    alt="Preview"
                                    style={{ width: "100%", height: "130px", objectFit: "cover" }}
                                    onError={(e) => {
                                        if (e.currentTarget.src !== previewFallback) {
                                            e.currentTarget.src = previewFallback;
                                        }
                                    }}
                                />
                            </div>

                            <div className="action-buttons">
                                <button
                                    type="submit"
                                    className="btn btn-teal"
                                    disabled={submitting}
                                >
                                    {submitting
                                        ? "Saving…"
                                        : isEditMode
                                        ? "Save Changes"
                                        : "Publish Listing"}
                                </button>
                                <Link
                                    to={isEditMode ? `/items/${id}` : "/items"}
                                    className="btn btn-outline"
                                >
                                    Cancel
                                </Link>
                            </div>
                        </form>
                    )}
                </div>
            </div>
        </section>
    );
}
