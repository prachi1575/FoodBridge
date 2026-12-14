import { useEffect, useMemo, useState } from "react";
import "./App.css";

import {
    getDonations,
    createDonation,
    deleteDonation,
    updateDonation
} from "./services/donationService";

import {
    requestBooking,
    getMyBookings,
    getBookingRequests,
    respondToBooking
} from "./services/bookingService";

import Login from "./components/Login";
import Register from "./components/Register";
import BookingChat from "./components/BookingChat";
import { logoutUser } from "./services/authService";

const emptyForm = {
    donorName: "",
    foodName: "",
    quantity: "",
    foodType: "",
    location: "",
    expiryTime: ""
};

function App() {
    const [user, setUser] = useState(() => {
        try {
            return JSON.parse(localStorage.getItem("user")) || null;
        } catch {
            return null;
        }
    });

    const [page, setPage] = useState("home");
    const [authMode, setAuthMode] = useState("login");
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    const [donations, setDonations] = useState([]);
    const [myBookings, setMyBookings] = useState([]);
    const [bookingRequests, setBookingRequests] = useState([]);

    const [formData, setFormData] = useState(emptyForm);
    const [editingId, setEditingId] = useState(null);
    const [activeChatBookingId, setActiveChatBookingId] = useState(null);
    const [quantityModalDonation, setQuantityModalDonation] = useState(null);
    const [requestedQuantity, setRequestedQuantity] = useState("");
    const [requestNote, setRequestNote] = useState("");
    const [requestLoading, setRequestLoading] = useState(false);

    const [message, setMessage] = useState("");
    const [messageType, setMessageType] = useState("success");
    const [loading, setLoading] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");
    const [currentTime, setCurrentTime] = useState(Date.now());

    // Live expiry countdown
    useEffect(() => {
        const timer = window.setInterval(() => {
            setCurrentTime(Date.now());
        }, 1000);

        return () => window.clearInterval(timer);
    }, []);

    // Calculate donation expiry information
    const getExpiryInfo = (expiryTime) => {
        const expiry = new Date(expiryTime).getTime();
        const remaining = expiry - currentTime;

        if (!Number.isFinite(expiry) || remaining <= 0) {
    return {
        label: "Food has expired",
        tone: "expired",
        expired: true
    };
}

        const totalMinutes = Math.floor(remaining / 60000);
        const days = Math.floor(totalMinutes / 1440);
        const hours = Math.floor((totalMinutes % 1440) / 60);
        const minutes = totalMinutes % 60;
        const seconds = Math.floor((remaining % 60000) / 1000);

        let countdown;

        if (days > 0) {
            countdown = `${days}d ${hours}h remaining`;
        } else if (hours > 0) {
            countdown = `${hours}h ${minutes}m remaining`;
        } else {
            countdown = `${minutes}m ${seconds}s remaining`;
        }

        if (remaining <= 6 * 60 * 60 * 1000) {
            return {
                label: countdown,
                tone: "urgent",
                expired: false
            };
        }

        if (remaining <= 24 * 60 * 60 * 1000) {
            return {
                label: countdown,
                tone: "soon",
                expired: false
            };
        }

        return {
            label: countdown,
            tone: "fresh",
            expired: false
        };
    };

    const role = user?.role || "donor";
    const currentUserId = user?._id || user?.id || null;

    const isDonor = user && role === "donor";
    const isNgo = user && role === "ngo";

    const showMessage = (text, type = "success") => {
        setMessage(text);
        setMessageType(type);

        window.setTimeout(() => {
            setMessage("");
        }, 4500);
    };

    const getId = (value) => {
        if (!value) return null;

        if (typeof value === "object") {
            return value._id || value.id || null;
        }

        return value;
    };

    const fetchDonations = async () => {
        try {
            const data = await getDonations();
            setDonations(Array.isArray(data) ? data : []);
        } catch (error) {
            showMessage(
                error.message || "Could not load donations.",
                "error"
            );
        }
    };

    const fetchBookings = async () => {
        if (!user) return;

        try {
            if (role === "ngo") {
                const data = await getMyBookings();
                setMyBookings(Array.isArray(data) ? data : []);
            } else {
                const data = await getBookingRequests();
                setBookingRequests(Array.isArray(data) ? data : []);
            }
        } catch (error) {
            showMessage(
                error.message || "Could not load booking requests.",
                "error"
            );
        }
    };

    useEffect(() => {
        fetchDonations();
    }, []);

    useEffect(() => {
        if (user) {
            fetchBookings();
            setPage("dashboard");
        } else {
            setMyBookings([]);
            setBookingRequests([]);
            setActiveChatBookingId(null);
        }
    }, [user]);

    const goTo = (target) => {
        setPage(target);
        setMobileMenuOpen(false);
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    const openAuth = (mode) => {
        setAuthMode(mode);
        goTo("auth");
    };

    const handleLogin = (loggedInUser) => {
        setUser(loggedInUser);
        showMessage("Welcome back to FoodBridge!");
        goTo("dashboard");
    };

    const handleLogout = () => {
        logoutUser();
        setUser(null);
        setMyBookings([]);
        setBookingRequests([]);
        setActiveChatBookingId(null);
        setFormData(emptyForm);
        setEditingId(null);
        showMessage("You have logged out.");
        goTo("home");
    };

    const handleChange = (event) => {
        const { name, value } = event.target;

        setFormData((current) => ({
            ...current,
            [name]: value
        }));
    };

    const resetForm = () => {
        setFormData(emptyForm);
        setEditingId(null);
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (!formData.expiryTime) {
            showMessage(
                "Please select a food expiry date and time.",
                "error"
            );
            return;
        }

        if (new Date(formData.expiryTime).getTime() <= Date.now()) {
            showMessage(
                "Expiry date and time must be in the future.",
                "error"
            );
            return;
        }

        setLoading(true);

        try {
            const data = {
                ...formData,
                quantity: Number(formData.quantity)
            };

            if (editingId) {
                await updateDonation(editingId, data);
                showMessage("Your donation has been updated.");
            } else {
                await createDonation(data);
                showMessage("Your donation is now listed.");
            }

            resetForm();
            await fetchDonations();
        } catch (error) {
            showMessage(
                error.message || "Could not save donation.",
                "error"
            );
        } finally {
            setLoading(false);
        }
    };

    const handleEdit = (donation) => {
        const expiry = donation.expiryTime
            ? new Date(donation.expiryTime)
            : null;

        const localExpiry = expiry
            ? new Date(
                  expiry.getTime() -
                  expiry.getTimezoneOffset() * 60000
              )
                  .toISOString()
                  .slice(0, 16)
            : "";

        setFormData({
            donorName: donation.donorName || "",
            foodName: donation.foodName || "",
            quantity: donation.quantity ?? "",
            foodType: donation.foodType || "",
            location: donation.location || "",
            expiryTime: localExpiry
        });

        setEditingId(donation._id);

        document.getElementById("donation-form")?.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Delete this donation?")) return;

        try {
            await deleteDonation(id);
            showMessage("Donation deleted.");
            await fetchDonations();
        } catch (error) {
            showMessage(
                error.message || "Could not delete donation.",
                "error"
            );
        }
    };
        const handleRequestFood = (donation) => {
        const expiryInfo = getExpiryInfo(donation.expiryTime);

        if (expiryInfo.expired || donation.status !== "Available") {
            showMessage(
                "This food is no longer available for requests.",
                "error"
            );
            return;
        }

        setQuantityModalDonation(donation);
        setRequestedQuantity("");
        setRequestNote("");
    };

    const submitFoodRequest = async (event) => {
        event.preventDefault();

        if (!quantityModalDonation || requestLoading) return;

        const expiryInfo = getExpiryInfo(
            quantityModalDonation.expiryTime
        );

        if (expiryInfo.expired) {
            showMessage(
                "This food has expired and cannot be requested.",
                "error"
            );
            setQuantityModalDonation(null);
            await fetchDonations();
            return;
        }

        const quantity = Number(requestedQuantity);
        const availableQuantity = Number(
            quantityModalDonation.quantity
        );

        if (!Number.isInteger(quantity) || quantity < 1) {
            showMessage(
                "Please enter a valid whole-number quantity.",
                "error"
            );
            return;
        }

        if (quantity > availableQuantity) {
            showMessage(
                "Requested quantity is more than the available amount.",
                "error"
            );
            return;
        }

        try {
            setRequestLoading(true);

            const result = await requestBooking(
                quantityModalDonation._id,
                quantity,
                requestNote.trim()
            );

            showMessage(result.message || "Food request sent.");

            setQuantityModalDonation(null);
            setRequestedQuantity("");
            setRequestNote("");

            await fetchBookings();
            await fetchDonations();
        } catch (error) {
            showMessage(
                error.message || "Could not send food request.",
                "error"
            );
        } finally {
            setRequestLoading(false);
        }
    };

    const handleRespond = async (bookingId, action) => {
        try {
            const result = await respondToBooking(bookingId, action);

            showMessage(result.message || `Request ${action}ed.`);

            await fetchBookings();
            await fetchDonations();
        } catch (error) {
            showMessage(
                error.message || "Could not update request.",
                "error"
            );
        }
    };

    const filteredDonations = useMemo(() => {
        const search = searchTerm.trim().toLowerCase();

        if (!search) return donations;

        return donations.filter((donation) =>
            [
                donation.foodName,
                donation.foodType,
                donation.location,
                donation.donorName
            ]
                .filter(Boolean)
                .some((value) =>
                    String(value).toLowerCase().includes(search)
                )
        );
    }, [donations, searchTerm]);

    const isOwner = (donation) => {
        const ownerId = getId(donation.owner);

        return (
            currentUserId &&
            ownerId &&
            String(currentUserId) === String(ownerId)
        );
    };

    const scrollToSection = (id) => {
        setPage("home");
        setMobileMenuOpen(false);

        window.setTimeout(() => {
            document.getElementById(id)?.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });
        }, 50);
    };

    return (
        <div className="site-shell">

            {/* NAVIGATION */}

            <header className="site-header">
                <nav className="navbar">

                    <button
                        className="brand"
                        onClick={() => goTo("home")}
                        aria-label="FoodBridge home"
                    >
                        <span className="brand-mark">F</span>

                        <span className="brand-name">
                            Food<span>Bridge</span>
                        </span>
                    </button>

                    <button
                        className="mobile-menu-button"
                        onClick={() =>
                            setMobileMenuOpen((open) => !open)
                        }
                        aria-label="Toggle navigation menu"
                        aria-expanded={mobileMenuOpen}
                    >
                        <span />
                        <span />
                        <span />
                    </button>

                    <div
                        className={`nav-content ${
                            mobileMenuOpen ? "nav-content-open" : ""
                        }`}
                    >
                        <div className="nav-links">
                            <button onClick={() => goTo("home")}>
                                Home
                            </button>

                            <button
                                onClick={() =>
                                    scrollToSection("how-it-works")
                                }
                            >
                                How it works
                            </button>

                            <button
                                onClick={() =>
                                    scrollToSection("our-impact")
                                }
                            >
                                Our impact
                            </button>

                            {user && (
                                <button
                                    onClick={() => goTo("dashboard")}
                                >
                                    Dashboard
                                </button>
                            )}
                        </div>

                        <div className="nav-actions">
                            {user ? (
                                <>
                                    <span className="nav-user">
                                        <span className="online-dot" />
                                        {user.name || user.email}
                                    </span>

                                    <button
                                        className="button button-outline button-small"
                                        onClick={handleLogout}
                                    >
                                        Log out
                                    </button>
                                </>
                            ) : (
                                <>
                                    <button
                                        className="nav-login"
                                        onClick={() =>
                                            openAuth("login")
                                        }
                                    >
                                        Log in
                                    </button>

                                    <button
                                        className="button button-primary button-small"
                                        onClick={() =>
                                            openAuth("register")
                                        }
                                    >
                                        Join FoodBridge
                                        <span aria-hidden="true">↗</span>
                                    </button>
                                </>
                            )}
                        </div>
                    </div>
                </nav>
            </header>

            {/* NOTIFICATION MESSAGE */}

            {message && (
                <div
                    className={`toast toast-${messageType}`}
                    role="status"
                >
                    <span>
                        {messageType === "error" ? "!" : "✓"}
                    </span>

                    {message}

                    <button
                        onClick={() => setMessage("")}
                        aria-label="Dismiss message"
                    >
                        ×
                    </button>
                </div>
            )}
                        {/* HOME PAGE */}

            {page === "home" && (
                <main>

                    {/* HERO SECTION */}

                    <section className="hero-section">
                        <div className="hero-copy">

                            <div className="eyebrow">
                                <span className="eyebrow-dot" />
                                GOOD FOOD. BETTER TOMORROWS.
                            </div>

                            <h1>
                                A little food can make a{" "}
                                <span>big difference.</span>
                            </h1>

                            <p className="hero-description">
                                FoodBridge connects people with surplus food
                                to the communities who need it. Share what
                                you have. Help someone today.
                            </p>

                            <div className="hero-actions">
                                <button
                                    className="button button-primary button-large"
                                    onClick={() =>
                                        user
                                            ? goTo("dashboard")
                                            : openAuth("register")
                                    }
                                >
                                    {user
                                        ? "Go to dashboard"
                                        : "Start making an impact"}

                                    <span aria-hidden="true">→</span>
                                </button>

                                <button
                                    className="button button-soft button-large"
                                    onClick={() =>
                                        scrollToSection("how-it-works")
                                    }
                                >
                                    See how it works
                                </button>
                            </div>

                            <div className="hero-trust">
                                <div
                                    className="trust-avatars"
                                    aria-hidden="true"
                                >
                                    <span>🥗</span>
                                    <span>🥕</span>
                                    <span>🍎</span>
                                </div>

                                <p>
                                    <strong>One community.</strong>{" "}
                                    Less waste, more care.
                                </p>
                            </div>
                        </div>

                        <div
                            className="hero-art"
                            aria-label="Illustration of food being shared"
                        >
                            <div className="hero-art-glow" />

                            <div className="floating-note note-top">
                                <span className="note-icon">♧</span>

                                <span>
                                    <strong>Food shared</strong>
                                    <small>Kindness in action</small>
                                </span>
                            </div>

                            <div className="food-illustration">
                                <div className="plate">
                                    <div className="plate-food food-leaf leaf-one" />
                                    <div className="plate-food food-leaf leaf-two" />
                                    <div className="plate-food food-carrot" />
                                    <div className="plate-food food-tomato" />
                                    <div className="plate-food food-pea" />
                                </div>
                            </div>

                            <div className="floating-note note-bottom">
                                <span className="note-icon note-icon-warm">
                                    ♥
                                </span>

                                <span>
                                    <strong>Small act, big impact</strong>
                                    <small>Every meal matters</small>
                                </span>
                            </div>

                            <div className="hero-sparkle sparkle-one">
                                ✦
                            </div>

                            <div className="hero-sparkle sparkle-two">
                                ✳
                            </div>
                        </div>
                    </section>

                    {/* IMPACT SECTION */}

                    <section className="stats-strip" id="our-impact">

                        <div className="stats-intro">
                            <span className="section-kicker">
                                OUR PURPOSE
                            </span>

                            <h2>
                                Good food should
                                <br />
                                never go to waste.
                            </h2>
                        </div>

                        <div className="stat-item">
                            <span className="stat-icon">♧</span>
                            <strong>Less waste</strong>
                            <p>
                                Give surplus food a second purpose.
                            </p>
                        </div>

                        <div className="stat-item">
                            <span className="stat-icon">♡</span>
                            <strong>More care</strong>
                            <p>
                                Connect with people in your community.
                            </p>
                        </div>

                        <div className="stat-item">
                            <span className="stat-icon">✦</span>
                            <strong>Real impact</strong>
                            <p>
                                Make sharing simple and meaningful.
                            </p>
                        </div>

                    </section>

                    {/* HOW IT WORKS */}

                    <section
                        className="how-section"
                        id="how-it-works"
                    >
                        <div className="section-heading">

                            <span className="section-kicker">
                                SIMPLE BY DESIGN
                            </span>

                            <h2>
                                Good things happen in{" "}
                                <span>three steps.</span>
                            </h2>

                            <p>
                                Whether you have food to share or people
                                to feed, getting started is easy.
                            </p>
                        </div>

                        <div className="steps-grid">

                            <article className="step-card">
                                <div className="step-number">01</div>
                                <div className="step-emoji">🥬</div>

                                <h3>Share food</h3>

                                <p>
                                    Donors list fresh, surplus food with
                                    a few simple details.
                                </p>
                            </article>

                            <article className="step-card step-card-featured">
                                <div className="step-number">02</div>
                                <div className="step-emoji">🤝</div>

                                <h3>Connect locally</h3>

                                <p>
                                    NGOs discover available donations
                                    and request what they need.
                                </p>
                            </article>

                            <article className="step-card">
                                <div className="step-number">03</div>
                                <div className="step-emoji">💚</div>

                                <h3>Make an impact</h3>

                                <p>
                                    Coordinate through chat and get food
                                    to the people who need it.
                                </p>
                            </article>

                        </div>
                    </section>

                    {/* CALL TO ACTION */}

                    <section className="cta-section">

                        <div>
                            <span className="section-kicker">
                                BE PART OF THE CHANGE
                            </span>

                            <h2>
                                There’s enough good
                                <br />
                                to go around.
                            </h2>

                            <p>
                                Join a community turning extra food
                                into something wonderful.
                            </p>
                        </div>

                        <button
                            className="button button-light button-large"
                            onClick={() =>
                                user
                                    ? goTo("dashboard")
                                    : openAuth("register")
                            }
                        >
                            Join FoodBridge
                            <span aria-hidden="true">→</span>
                        </button>

                    </section>

                </main>
            )}

            {/* LOGIN AND REGISTRATION PAGE */}

            {page === "auth" && (
                <main className="auth-page">

                    <div className="auth-visual">

                        <button
                            className="auth-back"
                            onClick={() => goTo("home")}
                        >
                            ← Back to home
                        </button>

                        <div className="auth-visual-content">

                            <span className="auth-pill">
                                A COMMUNITY THAT CARES
                            </span>

                            <h1>
                                Every meal shared is a little more hope.
                            </h1>

                            <p>
                                Connect with your community and help
                                good food find its way to someone
                                who needs it.
                            </p>

                            <div className="auth-visual-art">
                                🥦 <span>🍅</span> 🥕
                            </div>

                        </div>

                        <div className="auth-visual-footer">
                            FoodBridge · Share more. Waste less.
                        </div>

                    </div>

                    <div className="auth-panel">

                        <div className="auth-card">

                            <div className="auth-mobile-brand">
                                <span className="brand-mark">F</span>

                                <span className="brand-name">
                                    Food<span>Bridge</span>
                                </span>
                            </div>

                            <div className="auth-heading">

                                <span className="section-kicker">
                                    {authMode === "login"
                                        ? "WELCOME BACK"
                                        : "GET STARTED"}
                                </span>

                                <h2>
                                    {authMode === "login"
                                        ? "Good to see you."
                                        : "Join the good."}
                                </h2>

                                <p>
                                    {authMode === "login"
                                        ? "Log in to continue making a difference."
                                        : "Create your account and start sharing."}
                                </p>

                            </div>

                            <div
                                className="auth-switch"
                                role="tablist"
                                aria-label="Account access"
                            >

                                <button
                                    className={
                                        authMode === "login"
                                            ? "active"
                                            : ""
                                    }
                                    onClick={() => setAuthMode("login")}
                                    role="tab"
                                    aria-selected={authMode === "login"}
                                >
                                    Log in
                                </button>

                                <button
                                    className={
                                        authMode === "register"
                                            ? "active"
                                            : ""
                                    }
                                    onClick={() => setAuthMode("register")}
                                    role="tab"
                                    aria-selected={authMode === "register"}
                                >
                                    Create account
                                </button>

                            </div>

                            {authMode === "login" ? (
                                <Login onLogin={handleLogin} />
                            ) : (
                                <Register
                                    onRegistered={() => {
                                        setAuthMode("login");

                                        showMessage(
                                            "Registration successful. Please log in."
                                        );
                                    }}
                                    onSwitchToLogin={() =>
                                        setAuthMode("login")
                                    }
                                />
                            )}

                        </div>

                    </div>

                </main>
            )}
                        {/* DASHBOARD */}

            {page === "dashboard" && user && (
                <main
                    className={`dashboard-page ${
                        role === "ngo"
                            ? "dashboard-ngo"
                            : "dashboard-donor"
                    }`}
                >

                    {/* DASHBOARD WELCOME */}

                    <section className="dashboard-welcome">

                        <div>
                            <span className="section-kicker">
                                {isNgo
                                    ? "NGO WORKSPACE"
                                    : "DONOR WORKSPACE"}
                            </span>

                            <h1>
                                {isNgo
                                    ? "Let’s bring good food where it’s needed."
                                    : "Your kindness starts here."}
                            </h1>

                            <p>
                                {isNgo
                                    ? "Find food nearby, manage your requests, and coordinate with donors."
                                    : "Share surplus food, manage requests, and make a difference in your community."}
                            </p>
                        </div>

                        <div className="welcome-badge">
                            <span>{isNgo ? "🤝" : "🌱"}</span>

                            <div>
                                <strong>
                                    {isNgo
                                        ? "Community partner"
                                        : "Food donor"}
                                </strong>

                                <small>Making a difference</small>
                            </div>
                        </div>

                    </section>

                    {/* DASHBOARD NAVIGATION */}

                    <div className="dashboard-nav">

                        <button
                            className="dashboard-nav-active"
                            onClick={() => goTo("dashboard")}
                        >
                            Overview
                        </button>

                        <button
                            onClick={() =>
                                document
                                    .getElementById("available-food")
                                    ?.scrollIntoView({
                                        behavior: "smooth"
                                    })
                            }
                        >
                            {isNgo ? "Find food" : "Food listings"}
                        </button>

                        <button
                            onClick={() =>
                                document
                                    .getElementById("activity-section")
                                    ?.scrollIntoView({
                                        behavior: "smooth"
                                    })
                            }
                        >
                            {isNgo
                                ? "My requests"
                                : "Incoming requests"}
                        </button>

                    </div>

                    {/* DASHBOARD STATISTICS */}

                    <section className="dashboard-stats">

                        <article className="dashboard-stat">
                            <span className="dashboard-stat-icon">
                                ♧
                            </span>

                            <div>
                                <small>
                                    {isNgo
                                        ? "Available listings"
                                        : "Your food listings"}
                                </small>

                                <strong>
                                    {isNgo
                                        ? donations.length
                                        : donations.filter(isOwner).length}
                                </strong>
                            </div>
                        </article>

                        <article className="dashboard-stat">
                            <span className="dashboard-stat-icon">
                                ↗
                            </span>

                            <div>
                                <small>
                                    {isNgo
                                        ? "Your requests"
                                        : "Requests received"}
                                </small>

                                <strong>
                                    {isNgo
                                        ? myBookings.length
                                        : bookingRequests.length}
                                </strong>
                            </div>
                        </article>

                        <article className="dashboard-stat">
                            <span className="dashboard-stat-icon">
                                ✓
                            </span>

                            <div>
                                <small>Accepted requests</small>

                                <strong>
                                    {(isNgo
                                        ? myBookings
                                        : bookingRequests
                                    ).filter(
                                        (booking) =>
                                            booking.status === "Accepted"
                                    ).length}
                                </strong>
                            </div>
                        </article>

                    </section>

                    {/* DONOR: CREATE DONATION FORM */}

                    {isDonor && (
                        <section
                            className="dashboard-panel donation-panel"
                            id="donation-form"
                        >

                            <div className="panel-heading">

                                <div>
                                    <span className="section-kicker">
                                        {editingId
                                            ? "UPDATE LISTING"
                                            : "SHARE SOMETHING GOOD"}
                                    </span>

                                    <h2>
                                        {editingId
                                            ? "Edit your donation"
                                            : "Create a food donation"}
                                    </h2>

                                    <p>
                                        Tell your community what food
                                        you have available.
                                    </p>
                                </div>

                                <span className="panel-heading-icon">
                                    🥗
                                </span>

                            </div>

                            <form
                                className="donation-form"
                                onSubmit={handleSubmit}
                            >

                                <label>
                                    Donor or organization name

                                    <input
                                        name="donorName"
                                        value={formData.donorName}
                                        onChange={handleChange}
                                        placeholder="e.g. Green Kitchen"
                                        required
                                    />
                                </label>

                                <label>
                                    Food name

                                    <input
                                        name="foodName"
                                        value={formData.foodName}
                                        onChange={handleChange}
                                        placeholder="e.g. Fresh vegetable pulao"
                                        required
                                    />
                                </label>

                                <label>
                                    Quantity

                                    <input
                                        type="number"
                                        name="quantity"
                                        min="1"
                                        value={formData.quantity}
                                        onChange={handleChange}
                                        placeholder="Number of servings"
                                        required
                                    />
                                </label>

                                <label>
                                    Food type

                                    <select
                                        name="foodType"
                                        value={formData.foodType}
                                        onChange={handleChange}
                                        required
                                    >
                                        <option value="">
                                            Choose food type
                                        </option>

                                        <option value="Cooked Food">
                                            Cooked food
                                        </option>

                                        <option value="Raw Food">
                                            Raw food
                                        </option>

                                        <option value="Packaged Food">
                                            Packaged food
                                        </option>
                                    </select>
                                </label>

                                <label>
                                    Pickup location

                                    <input
                                        name="location"
                                        value={formData.location}
                                        onChange={handleChange}
                                        placeholder="Area or pickup address"
                                        required
                                    />
                                </label>

                                <label>
                                    Best before

                                    <input
                                        type="datetime-local"
                                        name="expiryTime"
                                        value={formData.expiryTime}
                                        onChange={handleChange}
                                        min={
                                            new Date(
                                                Date.now() -
                                                new Date().getTimezoneOffset() *
                                                60000
                                            )
                                                .toISOString()
                                                .slice(0, 16)
                                        }
                                        required
                                    />
                                </label>

                                <div className="form-actions">

                                    <button
                                        className="button button-primary"
                                        type="submit"
                                        disabled={loading}
                                    >
                                        {loading
                                            ? "Saving..."
                                            : editingId
                                                ? "Save changes"
                                                : "Publish donation"}

                                        <span aria-hidden="true">→</span>
                                    </button>

                                    {editingId && (
                                        <button
                                            className="button button-soft"
                                            type="button"
                                            onClick={resetForm}
                                        >
                                            Cancel edit
                                        </button>
                                    )}

                                </div>

                            </form>
                        </section>
                    )}

                    {/* AVAILABLE FOOD LISTINGS */}

                    <section
                        className="dashboard-panel"
                        id="available-food"
                    >

                        <div className="panel-heading listing-heading">

                            <div>
                                <span className="section-kicker">
                                    {isNgo
                                        ? "DISCOVER FOOD"
                                        : "YOUR COMMUNITY"}
                                </span>

                                <h2>
                                    {isNgo
                                        ? "Available food"
                                        : "Food listings"}
                                </h2>

                                <p>
                                    {isNgo
                                        ? "Browse donations and request what your community needs."
                                        : "Your donations and other available food listings."}
                                </p>
                            </div>

                            <label className="search-box">
                                <span>⌕</span>

                                <input
                                    value={searchTerm}
                                    onChange={(event) =>
                                        setSearchTerm(event.target.value)
                                    }
                                    placeholder="Search food or location"
                                    aria-label="Search food or location"
                                />
                            </label>

                        </div>

                        {filteredDonations.length === 0 ? (

                            <div className="empty-state">
                                <span>🍃</span>

                                <h3>No food listings found</h3>

                                <p>
                                    Try another search, or check back
                                    soon for new donations.
                                </p>
                            </div>

                        ) : (

                            <div className="food-grid">

                                {filteredDonations.map((donation) => {

                                    const expiryInfo = getExpiryInfo(
                                        donation.expiryTime
                                    );

                                    return (
                                        <article
                                            className="food-card"
                                            key={donation._id}
                                        >

                                            <div className="food-card-top">

                                                <span className="food-type-pill">
                                                    {donation.foodType ||
                                                        "Food donation"}
                                                </span>

                                                <span
                                                    className={`status-pill status-${String(
                                                        expiryInfo.expired
                                                            ? "Expired"
                                                            : donation.status ||
                                                              "Available"
                                                    ).toLowerCase()}`}
                                                >
                                                    {expiryInfo.expired
                                                        ? "Expired"
                                                        : donation.status ||
                                                          "Available"}
                                                </span>

                                            </div>

                                            <div className="food-card-emoji">
                                                🥘
                                            </div>

                                            <h3>{donation.foodName}</h3>

                                            <p className="food-donor">
                                                Shared by{" "}
                                                {donation.donorName ||
                                                    "Community donor"}
                                            </p>

                                            <div className="food-meta">

                                                <span>
                                                    📍 {donation.location}
                                                </span>

                                                <span>
                                                    🍽 {donation.quantity} servings
                                                </span>

                                            </div>

                                            {/* PROMINENT EXPIRY INFORMATION */}

                                            {donation.expiryTime && (
                                                <div
                                                    className={`food-expiry expiry-${expiryInfo.tone}`}
                                                >

                                                    <div className="expiry-heading">

                                                        <span className="expiry-indicator" />

                                                       <strong>
    {expiryInfo.expired
        ? "FOOD EXPIRED"
        : expiryInfo.tone === "urgent"
            ? "EXPIRING IN 6 HOURS"
            : expiryInfo.tone === "soon"
                ? "EXPIRING SOON"
                : "FRESH FOOD"}
</strong>
                                                    </div>

                                                    <div className="expiry-countdown">
                                                        {expiryInfo.label}
                                                    </div>

                                                    <div className="expiry-date">

                                                        <span>
                                                            Best before
                                                        </span>

                                                        <strong>
                                                            {new Date(
                                                                donation.expiryTime
                                                            ).toLocaleString()}
                                                        </strong>

                                                    </div>

                                                </div>
                                            )}

                                            {/* CARD ACTIONS */}

                                            <div className="food-card-actions">

                                                {isNgo &&
                                                    donation.status === "Available" &&
                                                    !expiryInfo.expired && (

                                                        <button
                                                            className="button button-primary button-full"
                                                            onClick={() =>
                                                                handleRequestFood(donation)
                                                            }
                                                        >
                                                            Request food{" "}
                                                            <span aria-hidden="true">
                                                                →
                                                            </span>
                                                        </button>

                                                    )}

                                                {isOwner(donation) && (
                                                    <>

                                                        <button
                                                            className="button button-soft"
                                                            onClick={() =>
                                                                handleEdit(donation)
                                                            }
                                                        >
                                                            Edit
                                                        </button>

                                                        <button
                                                            className="button button-danger"
                                                            onClick={() =>
                                                                handleDelete(donation._id)
                                                            }
                                                        >
                                                            Delete
                                                        </button>

                                                    </>
                                                )}

                                            </div>

                                        </article>
                                    );
                                })}

                            </div>

                        )}

                    </section>

                    {/* REQUEST AND BOOKING ACTIVITY */}

                    <section
                        className="dashboard-panel activity-panel"
                        id="activity-section"
                    >

                        <div className="panel-heading">

                            <div>
                                <span className="section-kicker">
                                    {isNgo
                                        ? "YOUR FOOD JOURNEY"
                                        : "COMMUNITY ACTIVITY"}
                                </span>

                                <h2>
                                    {isNgo
                                        ? "My booking requests"
                                        : "Requests for your donations"}
                                </h2>

                                <p>
                                    {isNgo
                                        ? "Track your requests and stay in touch with donors."
                                        : "Review requests from NGOs and coordinate next steps."}
                                </p>
                            </div>

                        </div>

                        {/* NGO BOOKING REQUESTS */}

                        {isNgo ? (

                            myBookings.length === 0 ? (

                                <div className="empty-state compact">
                                    <span>📬</span>

                                    <h3>No booking requests yet</h3>

                                    <p>
                                        When you request food, your bookings
                                        will appear here.
                                    </p>
                                </div>

                            ) : (

                                <div className="activity-list">

                                    {myBookings.map((booking) => (

                                        <article
                                            className="activity-card"
                                            key={booking._id}
                                        >

                                            <div className="activity-icon">
                                                🥗
                                            </div>

                                            <div className="activity-content">

                                                <div className="activity-title-row">

                                                    <h3>
                                                        {booking.donation?.foodName ||
                                                            "Food donation"}
                                                    </h3>

                                                    <span
                                                        className={`status-pill status-${String(
                                                            booking.status
                                                        ).toLowerCase()}`}
                                                    >
                                                        {booking.status}
                                                    </span>

                                                </div>

                                                <p>
                                                    Requested quantity:{" "}
                                                    <strong>
                                                        {booking.requestedQuantity}
                                                    </strong>
                                                </p>

                                                <p className="activity-message">
                                                    {booking.message ||
                                                        "No message added."}
                                                </p>

                                            </div>

                                            <button
                                                className="button button-outline"
                                                onClick={() =>
                                                    setActiveChatBookingId(
                                                        booking._id
                                                    )
                                                }
                                            >
                                                Chat with donor
                                            </button>

                                        </article>

                                    ))}

                                </div>

                            )

                        ) : (

                            /* DONOR INCOMING REQUESTS */

                            bookingRequests.length === 0 ? (

                                <div className="empty-state compact">
                                    <span>📬</span>

                                    <h3>No requests yet</h3>

                                    <p>
                                        When an NGO requests your food,
                                        you’ll see it here.
                                    </p>
                                </div>

                            ) : (

                                <div className="activity-list">

                                    {bookingRequests.map((booking) => (

                                        <article
                                            className="activity-card"
                                            key={booking._id}
                                        >

                                            <div className="activity-icon">
                                                🤝
                                            </div>

                                            <div className="activity-content">

                                                <div className="activity-title-row">

                                                    <h3>
                                                        {booking.donation?.foodName ||
                                                            "Food donation"}
                                                    </h3>

                                                    <span
                                                        className={`status-pill status-${String(
                                                            booking.status
                                                        ).toLowerCase()}`}
                                                    >
                                                        {booking.status}
                                                    </span>

                                                </div>

                                                <p>
                                                    NGO:{" "}
                                                    <strong>
                                                        {booking.ngo?.name ||
                                                            "Community NGO"}
                                                    </strong>
                                                </p>

                                                <p>
                                                    Requested quantity:{" "}
                                                    <strong>
                                                        {booking.requestedQuantity}
                                                    </strong>
                                                </p>

                                                <p className="activity-message">
                                                    {booking.message ||
                                                        "No message added."}
                                                </p>

                                                {booking.status === "Pending" && (

                                                    <div className="activity-actions">

                                                        <button
                                                            className="button button-primary button-small"
                                                            onClick={() =>
                                                                handleRespond(
                                                                    booking._id,
                                                                    "accept"
                                                                )
                                                            }
                                                        >
                                                            Accept request
                                                        </button>

                                                        <button
                                                            className="button button-danger button-small"
                                                            onClick={() =>
                                                                handleRespond(
                                                                    booking._id,
                                                                    "reject"
                                                                )
                                                            }
                                                        >
                                                            Decline
                                                        </button>

                                                    </div>

                                                )}

                                            </div>

                                            <button
                                                className="button button-outline"
                                                onClick={() =>
                                                    setActiveChatBookingId(
                                                        booking._id
                                                    )
                                                }
                                            >
                                                Chat with NGO
                                            </button>

                                        </article>

                                    ))}

                                </div>

                            )

                        )}

                    </section>

                </main>
            )}
                        {/* FOOD REQUEST MODAL */}

            {quantityModalDonation && (
                <div
                    className="modal-backdrop"
                    onClick={() =>
                        !requestLoading &&
                        setQuantityModalDonation(null)
                    }
                >
                    <section
                        className="quantity-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="quantity-modal-title"
                        onClick={(event) => event.stopPropagation()}
                    >

                        <button
                            type="button"
                            className="modal-close"
                            aria-label="Close quantity form"
                            onClick={() =>
                                setQuantityModalDonation(null)
                            }
                            disabled={requestLoading}
                        >
                            ×
                        </button>

                        <p className="modal-eyebrow">
                            FOOD REQUEST
                        </p>

                        <h2 id="quantity-modal-title">
                            Request {quantityModalDonation.foodName}
                        </h2>

                        <p className="modal-description">
                            {quantityModalDonation.quantity} servings available
                        </p>

                        <form onSubmit={submitFoodRequest}>

                            <label htmlFor="requested-quantity">
                                Quantity needed
                            </label>

                            <input
                                id="requested-quantity"
                                type="number"
                                min="1"
                                max={quantityModalDonation.quantity}
                                step="1"
                                value={requestedQuantity}
                                onChange={(event) =>
                                    setRequestedQuantity(event.target.value)
                                }
                                placeholder="Enter number of servings"
                                required
                                autoFocus
                            />

                            <label htmlFor="request-note">
                                Message for the donor (optional)
                            </label>

                            <textarea
                                id="request-note"
                                value={requestNote}
                                onChange={(event) =>
                                    setRequestNote(event.target.value)
                                }
                                placeholder="Add a note about your request..."
                                rows="3"
                                maxLength="500"
                            />

                            <div className="modal-actions">

                                <button
                                    type="button"
                                    className="button button-soft"
                                    onClick={() =>
                                        setQuantityModalDonation(null)
                                    }
                                    disabled={requestLoading}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    className="button button-primary"
                                    disabled={
                                        requestLoading || !requestedQuantity
                                    }
                                >
                                    {requestLoading
                                        ? "Sending..."
                                        : "Send request"}

                                    {!requestLoading && (
                                        <span aria-hidden="true">→</span>
                                    )}
                                </button>

                            </div>

                        </form>

                    </section>
                </div>
            )}

            {/* BOOKING CHAT */}

            {activeChatBookingId && user && (
                <div
                    className="chat-overlay"
                    role="dialog"
                    aria-modal="true"
                    aria-label="Booking chat"
                >
                    <div className="chat-modal">

                        <BookingChat
                            bookingId={activeChatBookingId}
                            currentUserId={currentUserId}
                            onClose={() =>
                                setActiveChatBookingId(null)
                            }
                        />

                    </div>
                </div>
            )}

            {/* FOOTER */}

            <footer className="site-footer">

                <div className="footer-main">

                    <div className="footer-brand">

                        <button
                            className="brand footer-brand-button"
                            onClick={() => goTo("home")}
                        >
                            <span className="brand-mark">F</span>

                            <span className="brand-name">
                                Food<span>Bridge</span>
                            </span>
                        </button>

                        <p>
                            Helping good food find its way to good people.
                        </p>

                    </div>

                    <div className="footer-links">

                        <strong>Explore</strong>

                        <button onClick={() => goTo("home")}>
                            Home
                        </button>

                        <button
                            onClick={() =>
                                scrollToSection("how-it-works")
                            }
                        >
                            How it works
                        </button>

                        <button
                            onClick={() =>
                                scrollToSection("our-impact")
                            }
                        >
                            Our impact
                        </button>

                    </div>

                    <div className="footer-links">

                        <strong>Get involved</strong>

                        <button
                            onClick={() =>
                                user
                                    ? goTo("dashboard")
                                    : openAuth("register")
                            }
                        >
                            Join FoodBridge
                        </button>

                        <button
                            onClick={() =>
                                user
                                    ? goTo("dashboard")
                                    : openAuth("login")
                            }
                        >
                            Log in
                        </button>

                    </div>

                </div>

                <div className="footer-bottom">

                    <span>
                        © {new Date().getFullYear()} FoodBridge.
                        Made with care.
                    </span>

                    <span>
                        Share more. Waste less. 💚
                    </span>

                </div>

            </footer>

        </div>
    );
}

export default App;