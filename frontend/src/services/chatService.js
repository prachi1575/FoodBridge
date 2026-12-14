import { io } from "socket.io-client";

const API_URL = "https://foodbridge-backend-mm21.onrender.com/api/auth";
const SOCKET_URL =   "https://foodbridge-backend-mm21.onrender.com/api/auth";
const getToken = () => localStorage.getItem("token");

// REST REQUEST
const request = async (url, options = {}) => {
    const token = getToken();

    const response = await fetch(`${API_URL}${url}`, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            ...(token
                ? { Authorization: `Bearer ${token}` }
                : {}),
            ...options.headers
        }
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Chat request failed");
    }

    return data;
};

// GET OLD MESSAGES FROM DATABASE
export const getMessages = (bookingId) => {
    return request(`/bookings/${bookingId}/messages`);
};

// CREATE SOCKET CONNECTION
export const connectChatSocket = () => {
    const token = getToken();

    return io(SOCKET_URL, {
        auth: {
            token
        },
        transports: ["websocket", "polling"]
    });
};