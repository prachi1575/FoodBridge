function Hero() {
    return (
        <section className="hero" id="home">

            <div className="hero-content">

                <h1>
                    Turning Surplus Food
                    <span> Into Hope.</span>
                </h1>

                <p>
                    Connecting food donors, NGOs and volunteers
                    to ensure that no meal goes to waste and
                    everyone gets a chance to eat.
                </p>

                <div className="hero-buttons">
                    <button className="donate-btn">
                        Donate Food
                    </button>

                    <button className="find-btn">
                        Find Food
                    </button>
                </div>

            </div>

            <div className="hero-image">
                <img src="/hero.png" alt="Food donation" />
            </div>

        </section>
    );
}

export default Hero;