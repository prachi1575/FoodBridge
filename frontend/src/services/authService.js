const API_URL = "https://foodbridge-backend-mm21.onrender.com/api/auth";

// LOGIN USER
export async function loginUser(email, password) {
    const response = await fetch(`${API_URL}/login`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({ email, password })
    });

    const result = await response.json();

    if (!response.ok) {
        throw new Error(result.message || "Login failed");
    }

    if (!result.token || !result.user) {
        throw new Error("Login response is missing the token or user");
    }

    // Store authentication details
    localStorage.setItem("token", result.token);
    localStorage.setItem("user", JSON.stringify(result.user));

    return result;
}

// LOGOUT USER
export function logoutUser() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
}

// GET AUTHENTICATION TOKEN
export function getToken() {
    return localStorage.getItem("token");
}