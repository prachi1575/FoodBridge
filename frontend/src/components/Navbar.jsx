function Navbar() {
    return (
        <nav className="navbar">

            {/* Logo */}
            <div className="logo">
                Food<span>Bridge</span>
            </div>

            {/* Navigation Links */}
            <div className="nav-links">
                <a href="/">Home</a>
                <a href="#about">About Us</a>
                <a href="#how-it-works">How It Works</a>
                <a href="#contact">Contact</a>
            </div>

            {/* Buttons */}
            <div className="nav-buttons">
                <button className="login-btn">Login</button>
                <button className="signup-btn">Get Started</button>
            </div>

        </nav>
    );
}

export default Navbar;