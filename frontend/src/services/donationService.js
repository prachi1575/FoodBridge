const API_URL = "https://foodbridge-backend-mm21.onrender.com/api";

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

export const getDonations = async () => {
    const response = await fetch(`${API_URL}/donations`);
    const result = await readResponse(response);

    return result.data;
};

export const deleteDonation = async (id) => {
    const response = await fetch(`${API_URL}/donations/${id}`, {
        method: "DELETE",
        headers: {
            ...getAuthHeaders()
        }
    });

    return readResponse(response);
};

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