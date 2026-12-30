import { Routes, Route, Navigate, useLocation, Link } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";

import Home from "./pages/Home";
import Items from "./pages/Items";
import ItemDetail from "./pages/ItemDetail";
import AddItem from "./pages/AddItem";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import MyRequests from "./pages/MyRequests";
import MyListings from "./pages/MyListings";
import Notifications from "./pages/Notifications";
import Profile from "./pages/Profile";
import Admin from "./pages/Admin";

// Redirect guests to /login while preserving the page they tried to open
function ProtectedRoute({ children }) {
    const { user, loading } = useAuth();
    const location = useLocation();

    if (loading) {
        return <div className="container loading-box">Checking session…</div>;
    }
    if (!user) {
        return <Navigate to="/login" state={{ from: location }} replace />;
    }
    return children;
}

// Restrict page to admin users only
function AdminRoute({ children }) {
    const { user, loading } = useAuth();

    if (loading) {
        return <div className="container loading-box">Checking permissions…</div>;
    }
    if (!user) {
        return <Navigate to="/login" replace />;
    }
    if (user.role !== "admin") {
        return (
            <section className="page-section">
                <div className="container">
                    <div className="alert alert-error">
                        Admin access is required to view this page.
                    </div>
                    <Link to="/dashboard" className="btn btn-outline btn-sm">
                        Return to Dashboard
                    </Link>
                </div>
            </section>
        );
    }
    return children;
}

export default function App() {
    return (
        <div className="app-shell">
            <Navbar />
            <main className="main-content">
                <Routes>
                    {/* Public Routes */}
                    <Route path="/" element={<Home />} />
                    <Route path="/items" element={<Items />} />
                    <Route path="/items/:id" element={<ItemDetail />} />
                    <Route path="/login" element={<Login />} />
                    <Route path="/register" element={<Register />} />

                    {/* Protected User Routes */}
                    <Route
                        path="/add-item"
                        element={
                            <ProtectedRoute>
                                <AddItem />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path="/edit-item/:id"
                        element={
                            <ProtectedRoute>
                                <AddItem />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path="/dashboard"
                        element={
                            <ProtectedRoute>
                                <Dashboard />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path="/requests"
                        element={
                            <ProtectedRoute>
                                <MyRequests />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path="/my-listings"
                        element={
                            <ProtectedRoute>
                                <MyListings />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path="/notifications"
                        element={
                            <ProtectedRoute>
                                <Notifications />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path="/profile"
                        element={
                            <ProtectedRoute>
                                <Profile />
                            </ProtectedRoute>
                        }
                    />

                    {/* Admin Moderation Route */}
                    <Route
                        path="/admin"
                        element={
                            <AdminRoute>
                                <Admin />
                            </AdminRoute>
                        }
                    />

                    {/* Fallback */}
                    <Route
                        path="*"
                        element={
                            <section className="page-section">
                                <div className="container empty-state">
                                    <h2>Page not found</h2>
                                    <p>The page you are looking for does not exist.</p>
                                    <Link to="/" className="btn btn-primary btn-sm">
                                        Go Home
                                    </Link>
                                </div>
                            </section>
                        }
                    />
                </Routes>
            </main>
            <Footer />
        </div>
    );
}
