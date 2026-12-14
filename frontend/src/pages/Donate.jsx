import { useState } from "react";
import { createDonation } from "../services/donationService";

function Donate() {

    const [formData, setFormData] = useState({
        donorName: "",
        foodName: "",
        quantity: "",
        foodType: "",
        location: "",
        expiryTime: ""
    });

    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(false);

    // Handle input changes
    const handleChange = (event) => {
        const { name, value } = event.target;

        setFormData({
            ...formData,
            [name]: value
        });
    };

    // Handle form submission
    const handleSubmit = async (event) => {
        event.preventDefault();

        setLoading(true);
        setMessage("");

        try {

            const donationData = {
                ...formData,
                quantity: Number(formData.quantity)
            };

            await createDonation(donationData);

            setMessage("Donation submitted successfully!");

            // Clear the form
            setFormData({
                donorName: "",
                foodName: "",
                quantity: "",
                foodType: "",
                location: "",
                expiryTime: ""
            });

        } catch (error) {

            setMessage(error.message || "Failed to submit donation.");

        } finally {

            setLoading(false);

        }
    };

    return (
        <div style={{ padding: "30px", maxWidth: "600px", margin: "auto" }}>

            <h1>Donate Food</h1>

            <form onSubmit={handleSubmit}>

                <label>Donor Name</label>
                <input
                    type="text"
                    name="donorName"
                    value={formData.donorName}
                    onChange={handleChange}
                    required
                />

                <br /><br />

                <label>Food Name</label>
                <input
                    type="text"
                    name="foodName"
                    value={formData.foodName}
                    onChange={handleChange}
                    required
                />

                <br /><br />

                <label>Quantity</label>
                <input
                    type="number"
                    name="quantity"
                    value={formData.quantity}
                    onChange={handleChange}
                    min="1"
                    required
                />

                <br /><br />

                <label>Food Type</label>
                <select
                    name="foodType"
                    value={formData.foodType}
                    onChange={handleChange}
                    required
                >
                    <option value="">Select Food Type</option>
                    <option value="Cooked Food">Cooked Food</option>
                    <option value="Raw Food">Raw Food</option>
                    <option value="Packaged Food">Packaged Food</option>
                </select>

                <br /><br />

                <label>Location</label>
                <input
                    type="text"
                    name="location"
                    value={formData.location}
                    onChange={handleChange}
                    required
                />

                <br /><br />

                <label>Expiry Time</label>
                <input
                    type="datetime-local"
                    name="expiryTime"
                    value={formData.expiryTime}
                    onChange={handleChange}
                    required
                />

                <br /><br />

                <button type="submit" disabled={loading}>
                    {loading ? "Submitting..." : "Submit Donation"}
                </button>

            </form>

            {message && <p>{message}</p>}

        </div>
    );
}

export default Donate;