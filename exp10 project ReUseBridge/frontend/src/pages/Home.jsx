import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../api";
import { CATEGORIES } from "../utils/constants";
import ItemCard from "../components/ItemCard";
import heroReuseImg from "../assets/hero-reuse.jpg";

export default function Home() {
    const [stats, setStats] = useState({
        totalListed: 0,
        available: 0,
        pendingRequests: 0,
        reused: 0,
    });
    const [recentItems, setRecentItems] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function loadHome() {
            try {
                const [statsData, itemsData] = await Promise.all([
                    apiRequest("/items/stats"),
                    apiRequest("/items?availableOnly=true"),
                ]);
                setStats(statsData);
                setRecentItems((itemsData.items || []).slice(0, 4));
            } catch {
                // Keep empty state gracefully if backend is offline
            } finally {
                setLoading(false);
            }
        }
        loadHome();
    }, []);

    return (
        <div>
            <section className="hero">
                <div className="container hero-grid">
                    <div>
                        <span className="hero-eyebrow">Campus &amp; Community Reuse</span>
                        <h1>Don’t throw away useful things you no longer need.</h1>
                        <p>
                            ReUseBridge connects people who have unused textbooks, calculators,
                            electronics, and hostel essentials with nearby peers who need them —
                            through a simple, trackable request and handover workflow.
                        </p>
                        <div className="hero-actions">
                            <Link to="/items" className="btn btn-primary">
                                Browse Available Items
                            </Link>
                            <Link to="/add-item" className="btn hero-btn-secondary">
                                List an Unused Item
                            </Link>
                        </div>
                    </div>

                    <figure className="hero-media">
                        <img
                            src={heroReuseImg}
                            alt="The 5Rs of Zero Waste — Reuse and repair illustration showing reusable everyday items"
                        />
                    </figure>
                </div>
            </section>

            <section className="impact-strip" aria-label="Community reuse statistics">
                <div className="container">
                    <div className="impact-strip-grid">
                        <div className="impact-mini-card">
                            <div className="impact-mini-value">{stats.totalListed}</div>
                            <div className="impact-mini-label">Total Listed</div>
                        </div>
                        <div className="impact-mini-card">
                            <div className="impact-mini-value">{stats.available}</div>
                            <div className="impact-mini-label">Available Now</div>
                        </div>
                        <div className="impact-mini-card">
                            <div className="impact-mini-value">{stats.pendingRequests}</div>
                            <div className="impact-mini-label">Pending Requests</div>
                        </div>
                        <div className="impact-mini-card highlight">
                            <div className="impact-mini-value">{stats.reused}</div>
                            <div className="impact-mini-label">Confirmed Reuses</div>
                        </div>
                    </div>
                    <p className="impact-note">
                        {stats.reused > 0
                            ? `${stats.reused} item${stats.reused === 1 ? " has" : "s have"} received a second life through confirmed local handovers.`
                            : "Every confirmed handover is counted here from live MongoDB records."}
                    </p>
                </div>
            </section>

            <section className="home-section">
                <div className="container">
                    <div className="section-header">
                        <h2>How ReUseBridge Works</h2>
                    </div>
                    <div className="steps-grid">
                        <div className="step-card">
                            <div className="step-number">01</div>
                            <h3>List Unused Resources</h3>
                            <p>
                                Owners post an item with category, condition, location, and an
                                optional photo URL in under a minute.
                            </p>
                        </div>
                        <div className="step-card">
                            <div className="step-number">02</div>
                            <h3>Search &amp; Request</h3>
                            <p>
                                Peers filter listings instead of scrolling through buried group
                                chats, then send a structured request.
                            </p>
                        </div>
                        <div className="step-card">
                            <div className="step-number">03</div>
                            <h3>Approve, Handover &amp; Reuse</h3>
                            <p>
                                Owner approves one request and hands it over locally. Once the
                                receiver confirms receipt, one reuse is recorded.
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            <section className="home-section tinted">
                <div className="container">
                    <div className="section-header">
                        <h2>Explore by Category</h2>
                        <Link to="/items" style={{ fontWeight: 600 }}>
                            View all listings →
                        </Link>
                    </div>
                    <div className="category-chips">
                        {CATEGORIES.map((category) => (
                            <Link
                                key={category}
                                to={`/items?category=${encodeURIComponent(category)}`}
                                className="category-chip"
                            >
                                {category}
                            </Link>
                        ))}
                    </div>
                </div>
            </section>

            <section className="home-section">
                <div className="container">
                    <div className="section-header">
                        <h2>Recently Listed Resources</h2>
                        <Link to="/items" className="btn btn-outline btn-sm">
                            Browse All
                        </Link>
                    </div>

                    {loading ? (
                        <div className="loading-box">Loading latest resources…</div>
                    ) : recentItems.length === 0 ? (
                        <div className="empty-state">
                            <h3>No available items yet</h3>
                            <p>Be the first in your community to share an unused item.</p>
                            <Link to="/add-item" className="btn btn-primary btn-sm">
                                List First Item
                            </Link>
                        </div>
                    ) : (
                        <div className="items-grid">
                            {recentItems.map((item) => (
                                <ItemCard key={item._id} item={item} />
                            ))}
                        </div>
                    )}
                </div>
            </section>
        </div>
    );
}
