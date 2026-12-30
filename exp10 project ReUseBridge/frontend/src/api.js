// Simple fetch() wrapper so every page talks cleanly to the Express backend.
// Change VITE_API_URL in frontend/.env if your backend runs on a different URL.
const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export function getToken() {
    return localStorage.getItem("reusebridge_token");
}

export function setToken(token) {
    if (token) {
        localStorage.setItem("reusebridge_token", token);
    } else {
        localStorage.removeItem("reusebridge_token");
    }
}

export async function apiRequest(path, options = {}) {
    const token = getToken();
    const headers = {
        "Content-Type": "application/json",
        ...(options.headers || {}),
    };

    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(`${API_BASE}${path}`, {
        ...options,
        headers,
    });

    let data;
    try {
        data = await response.json();
    } catch {
        data = {};
    }

    if (!response.ok) {
        const error = new Error(data.message || "Request failed. Please try again.");
        error.status = response.status;
        error.data = data;
        throw error;
    }

    return data;
}
