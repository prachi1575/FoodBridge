import { useState } from "react";

const API_URL = "https://foodbridge-backend-mm21.onrender.com/api/auth";
function Register({ onRegistered, onSwitchToLogin }) {
    const [formData, setFormData] = useState({
        name: "",
        email: "",
        password: "",
        phone: "",
        location: "",
        role: "donor"
    });

    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const handleChange = (event) => {
        const { name, value } = event.target;

        setFormData((current) => ({
            ...current,
            [name]: value
        }));
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        setError("");
        setLoading(true);

        try {
            const response = await fetch(`${API_URL}/register`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(formData)
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || "Registration failed");
            }

            if (onRegistered) {
                onRegistered();
            }
        } catch (error) {
            setError(error.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <form onSubmit={handleSubmit}>
            <h2>Register</h2>

            <label>
                Name
                <input
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    required
                />
            </label>
            <br /><br />

            <label>
                Email
                <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    required
                />
            </label>
            <br /><br />

            <label>
                Password (minimum 8 characters)
                <input
                    type="password"
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    minLength={8}
                    required
                />
            </label>
            <br /><br />

            <label>
                Phone
                <input
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    required
                />
            </label>
            <br /><br />

            <label>
                Location
                <input
                    name="location"
                    value={formData.location}
                    onChange={handleChange}
                    required
                />
            </label>
            <br /><br />

            <label>
                Register as
                <select
                    name="role"
                    value={formData.role}
                    onChange={handleChange}
                    required
                >
                    <option value="donor">Food Donor</option>
                    <option value="ngo">NGO</option>
                </select>
            </label>
            <br /><br />

            {error && <p role="alert">{error}</p>}

            <button type="submit" disabled={loading}>
                {loading ? "Registering..." : "Register"}
            </button>

            <button
                type="button"
                onClick={onSwitchToLogin}
                style={{ marginLeft: "10px" }}
            >
                Back to Login
            </button>
        </form>
    );
}

export default Register;