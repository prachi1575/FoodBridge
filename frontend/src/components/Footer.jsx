function Footer() {
    return (
        <footer className="footer">

            <div className="footer-container">

                {/* Brand Section */}

                <div className="footer-brand">

                    <h2>
                        Food<span>Bridge</span>
                    </h2>

                    <p>
                        Connecting surplus food with people in need.
                        Together, let's reduce food waste and build
                        a hunger-free community.
                    </p>

                </div>

                {/* Quick Links */}

                <div className="footer-links">

                    <h3>Quick Links</h3>

                    <a href="#home">Home</a>
                    <a href="#about">About Us</a>
                    <a href="#how-it-works">How It Works</a>
                    <a href="#impact">Our Impact</a>

                </div>

                {/* Get Involved */}

                <div className="footer-links">

                    <h3>Get Involved</h3>

                    <a href="#">Donate Food</a>
                    <a href="#">Find Food</a>
                    <a href="#">Become a Volunteer</a>

                </div>

                {/* Contact */}

                <div className="footer-contact">

                    <h3>Contact Us</h3>

                    <p>Email: support@foodbridge.com</p>
                    <p>India</p>

                </div>

            </div>

            <div className="footer-bottom">

                <p>
                    © 2026 FoodBridge. All Rights Reserved.
                </p>

                <p>
                    Made with care for a hunger-free world.
                </p>

            </div>

        </footer>
    );
}

export default Footer;