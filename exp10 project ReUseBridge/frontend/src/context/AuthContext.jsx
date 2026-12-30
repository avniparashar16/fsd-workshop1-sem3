import { createContext, useContext, useState, useEffect, useCallback } from "react";
import { apiRequest, getToken, setToken } from "../api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [unreadCount, setUnreadCount] = useState(0);

    const refreshNotifications = useCallback(async () => {
        if (!getToken()) {
            setUnreadCount(0);
            return;
        }
        try {
            const data = await apiRequest("/notifications");
            setUnreadCount(data.unreadCount || 0);
        } catch {
            // Silently ignore if session expired
        }
    }, []);

    // On first page load, check if a saved JWT token is still valid
    useEffect(() => {
        async function loadUser() {
            const token = getToken();
            if (!token) {
                setLoading(false);
                return;
            }
            try {
                const data = await apiRequest("/auth/me");
                setUser(data.user);
                await refreshNotifications();
            } catch {
                setToken(null);
                setUser(null);
                setUnreadCount(0);
            } finally {
                setLoading(false);
            }
        }
        loadUser();
    }, [refreshNotifications]);

    async function login(email, password) {
        const data = await apiRequest("/auth/login", {
            method: "POST",
            body: JSON.stringify({ email, password }),
        });
        setToken(data.token);
        setUser(data.user);
        await refreshNotifications();
        return data.user;
    }

    async function register(name, email, password, location) {
        const data = await apiRequest("/auth/register", {
            method: "POST",
            body: JSON.stringify({ name, email, password, location }),
        });
        setToken(data.token);
        setUser(data.user);
        setUnreadCount(0);
        return data.user;
    }

    function logout() {
        setToken(null);
        setUser(null);
        setUnreadCount(0);
    }

    function updateUserLocal(updatedUser) {
        setUser(updatedUser);
    }

    return (
        <AuthContext.Provider
            value={{
                user,
                loading,
                unreadCount,
                setUnreadCount,
                refreshNotifications,
                login,
                register,
                logout,
                updateUserLocal,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
    return useContext(AuthContext);
}
