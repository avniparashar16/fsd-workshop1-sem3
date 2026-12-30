import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { apiRequest } from "../api";
import { CATEGORIES, CONDITIONS } from "../utils/constants";
import ItemCard from "../components/ItemCard";

export default function Items() {
    const [searchParams, setSearchParams] = useSearchParams();
    const [search, setSearch] = useState(searchParams.get("search") || "");
    const [category, setCategory] = useState(searchParams.get("category") || "All");
    const [condition, setCondition] = useState(searchParams.get("condition") || "All");
    const [availableOnly, setAvailableOnly] = useState(
        searchParams.get("availableOnly") === "true"
    );

    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        let active = true;
        const params = new URLSearchParams();
        if (search.trim()) params.set("search", search.trim());
        if (category && category !== "All") params.set("category", category);
        if (condition && condition !== "All") params.set("condition", condition);
        if (availableOnly) params.set("availableOnly", "true");

        const query = params.toString();
        apiRequest(`/items${query ? `?${query}` : ""}`)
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
    }, [search, category, condition, availableOnly]);

    function handleClearFilters() {
        setSearch("");
        setCategory("All");
        setCondition("All");
        setAvailableOnly(false);
        setSearchParams({});
    }

    return (
        <section className="page-section">
            <div className="container">
                <div className="page-header">
                    <div>
                        <h1>Browse Resources</h1>
                        <p className="page-subtitle">
                            Search unused items shared by students and neighbors in your community.
                        </p>
                    </div>
                    <Link to="/add-item" className="btn btn-teal">
                        + List an Item
                    </Link>
                </div>

                <div className="filter-bar">
                    <div>
                        <label htmlFor="item-search" style={{ display: "block", fontSize: "0.8rem", fontWeight: 600, color: "var(--navy)", marginBottom: "4px" }}>
                            Search
                        </label>
                        <input
                            id="item-search"
                            type="text"
                            className="form-control"
                            placeholder="Keyword, e.g., calculator, textbook, Indirapuram"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </div>

                    <div>
                        <label htmlFor="filter-cat" style={{ display: "block", fontSize: "0.8rem", fontWeight: 600, color: "var(--navy)", marginBottom: "4px" }}>
                            Category
                        </label>
                        <select
                            id="filter-cat"
                            className="form-control"
                            value={category}
                            onChange={(e) => setCategory(e.target.value)}
                        >
                            <option value="All">All Categories</option>
                            {CATEGORIES.map((cat) => (
                                <option key={cat} value={cat}>
                                    {cat}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label htmlFor="filter-cond" style={{ display: "block", fontSize: "0.8rem", fontWeight: 600, color: "var(--navy)", marginBottom: "4px" }}>
                            Condition
                        </label>
                        <select
                            id="filter-cond"
                            className="form-control"
                            value={condition}
                            onChange={(e) => setCondition(e.target.value)}
                        >
                            <option value="All">Any Condition</option>
                            {CONDITIONS.map((cond) => (
                                <option key={cond} value={cond}>
                                    {cond}
                                </option>
                            ))}
                        </select>
                    </div>

                    <label className="checkbox-label">
                        <input
                            type="checkbox"
                            checked={availableOnly}
                            onChange={(e) => setAvailableOnly(e.target.checked)}
                        />
                        Open only
                    </label>

                    <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        style={{ marginBottom: "2px" }}
                        onClick={handleClearFilters}
                    >
                        Clear Filters
                    </button>
                </div>

                {error && <div className="alert alert-error">{error}</div>}

                {loading ? (
                    <div className="loading-box">Loading listings…</div>
                ) : (
                    <>
                        <div className="result-count">
                            <strong>{items.length}</strong>{" "}
                            {items.length === 1 ? "resource" : "resources"} found
                            {availableOnly ? " (open for requests)" : ""}
                        </div>

                        {items.length === 0 ? (
                            <div className="empty-state">
                                <h3>No matching items found</h3>
                                <p>Try clearing your filters or search with a broader keyword.</p>
                                <button
                                    type="button"
                                    className="btn btn-outline btn-sm"
                                    onClick={handleClearFilters}
                                >
                                    Reset Filters
                                </button>
                            </div>
                        ) : (
                            <div className="items-grid">
                                {items.map((item) => (
                                    <ItemCard key={item._id} item={item} />
                                ))}
                            </div>
                        )}
                    </>
                )}
            </div>
        </section>
    );
}
