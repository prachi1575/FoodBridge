const API_URL = "https://foodbridge-backend-mm21.onrender.com/api/auth";

const getAuthHeaders = () => {
    const token = localStorage.getItem("token");

    return token
        ? { Authorization: `Bearer ${token}` }
        : {};
};

const readResponse = async (response) => {
    const result = await response.json();

    if (!response.ok) {
        throw new Error(result.message || `Request failed: ${response.status}`);
    }

    return result;
};

export const requestBooking = async (
    donationId,
    requestedQuantity,
    message
) => {
    const response = await fetch(`${API_URL}/bookings`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            ...getAuthHeaders()
        },
        body: JSON.stringify({
            donationId,
            requestedQuantity,
            message
        })
    });

    return readResponse(response);
};

export const getMyBookings = async () => {
    const response = await fetch(`${API_URL}/bookings/my`, {
        headers: getAuthHeaders()
    });

    const result = await readResponse(response);
    return result.data;
};

export const getBookingRequests = async () => {
    const response = await fetch(`${API_URL}/bookings/requests`, {
        headers: getAuthHeaders()
    });

    const result = await readResponse(response);
    return result.data;
};

export const respondToBooking = async (bookingId, action) => {
    const response = await fetch(
        `${API_URL}/bookings/${bookingId}/respond`,
        {
            method: "PUT",
            headers: {
                "Content-Type": "application/json",
                ...getAuthHeaders()
            },
            body: JSON.stringify({ action })
        }
    );

    return readResponse(response);
};