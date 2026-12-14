const API_URL = "https://foodbridge-backend-mm21.onrender.com/api";

// Get JWT token for authentication
const getAuthHeaders = () => {
    const token = localStorage.getItem("token");

    return token
        ? { Authorization: `Bearer ${token}` }
        : {};
};

// Handle API responses safely
const readResponse = async (response) => {
    const text = await response.text();

    let result;

    try {
        result = JSON.parse(text);
    } catch (error) {
        throw new Error(
            `Server returned an invalid response. Status: ${response.status}. Check the API URL and backend deployment.`
        );
    }

    if (!response.ok) {
        throw new Error(
            result.message || `Request failed: ${response.status}`
        );
    }

    return result;
};

// NGO: Request food from a donor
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

// NGO: Get my booking requests
export const getMyBookings = async () => {
    const response = await fetch(`${API_URL}/bookings/my`, {
        method: "GET",
        headers: {
            ...getAuthHeaders()
        }
    });

    const result = await readResponse(response);

    return result.data;
};

// DONOR: Get booking requests received
export const getBookingRequests = async () => {
    const response = await fetch(`${API_URL}/bookings/requests`, {
        method: "GET",
        headers: {
            ...getAuthHeaders()
        }
    });

    const result = await readResponse(response);

    return result.data;
};

// DONOR: Accept or reject a booking
export const respondToBooking = async (bookingId, action) => {
    const response = await fetch(
        `${API_URL}/bookings/${bookingId}/respond`,
        {
            method: "PUT",
            headers: {
                "Content-Type": "application/json",
                ...getAuthHeaders()
            },
            body: JSON.stringify({
                action
            })
        }
    );

    return readResponse(response);
};