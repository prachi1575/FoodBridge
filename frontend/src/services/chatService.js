import { io } from "socket.io-client";

const API_URL = "https://foodbridge-backend-mm21.onrender.com/api";
const SOCKET_URL = "https://foodbridge-backend-mm21.onrender.com";

const getToken = () => localStorage.getItem("token");

// HANDLE API RESPONSE
const readResponse = async (response) => {
    const text = await response.text();

    let data;

    try {
        data = JSON.parse(text);
    } catch {
        throw new Error(
            `Invalid server response (${response.status}). Check the backend URL and deployment.`
        );
    }

    if (!response.ok) {
        throw new Error(data.message || "Chat request failed");
    }

    return data;
};

// COMMON REST REQUEST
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

    return readResponse(response);
};

// GET OLD MESSAGES FROM DATABASE
export const getMessages = async (bookingId) => {
    const result = await request(
        `/bookings/${bookingId}/messages`
    );

    return result.data;
};

// SEND MESSAGE THROUGH REST API
export const sendMessage = async (bookingId, text) => {
    const result = await request(
        `/bookings/${bookingId}/messages`,
        {
            method: "POST",
            body: JSON.stringify({ text })
        }
    );

    return result.data;
};

// CREATE SOCKET CONNECTION
export const connectChatSocket = () => {
    const token = getToken();

    return io(SOCKET_URL, {
        auth: {
            token
        },
        transports: ["websocket", "polling"],
        reconnection: true,
        reconnectionAttempts: 5,
        reconnectionDelay: 1000
    });
};