const API_URL = "https://foodbridge-backend-mm21.onrender.com/api";

const getAuthHeaders = () => {
    const token = localStorage.getItem("token");

    return token
        ? { Authorization: `Bearer ${token}` }
        : {};
};

// HANDLE API RESPONSE
const readResponse = async (response) => {
    const text = await response.text();

    let result;

    try {
        result = JSON.parse(text);
    } catch {
        throw new Error(
            `Invalid server response (${response.status}). Please check the backend.`
        );
    }

    if (!response.ok) {
        throw new Error(
            result.message || `Request failed: ${response.status}`
        );
    }

    return result;
};

// CREATE DONATION
export const createDonation = async (donationData) => {
    const response = await fetch(`${API_URL}/donate`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            ...getAuthHeaders()
        },
        body: JSON.stringify(donationData)
    });

    return readResponse(response);
};

// GET ALL DONATIONS
export const getDonations = async () => {
    const response = await fetch(`${API_URL}/donations`);

    const result = await readResponse(response);

    return result.data;
};

// DELETE DONATION
export const deleteDonation = async (id) => {
    const response = await fetch(`${API_URL}/donations/${id}`, {
        method: "DELETE",
        headers: {
            ...getAuthHeaders()
        }
    });

    return readResponse(response);
};

// UPDATE DONATION
export const updateDonation = async (id, donationData) => {
    const response = await fetch(`${API_URL}/donations/${id}`, {
        method: "PUT",
        headers: {
            "Content-Type": "application/json",
            ...getAuthHeaders()
        },
        body: JSON.stringify(donationData)
    });

    return readResponse(response);
};