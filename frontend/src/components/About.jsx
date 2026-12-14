function About() {
    return (
        <section className="about" id="about">

            <div className="about-heading">
                <h2>Why <span>FoodBridge?</span></h2>

                <p>
                    Every day, tons of perfectly good food goes to waste
                    while millions of people struggle to find their next
                    meal. FoodBridge aims to bridge this gap by connecting
                    food donors with people and organizations in need.
                </p>
            </div>

            <div className="about-cards">

                <div className="about-card">
                    <h3>Reduce Food Waste</h3>
                    <p>
                        Help restaurants, hotels and individuals
                        redistribute surplus food instead of
                        throwing it away.
                    </p>
                </div>

                <div className="about-card">
                    <h3>Feed Communities</h3>
                    <p>
                        Connect NGOs with available food donations
                        to support underprivileged communities.
                    </p>
                </div>

                <div className="about-card">
                    <h3>Connect People</h3>
                    <p>
                        Bring donors, NGOs and volunteers together
                        through one unified platform.
                    </p>
                </div>

            </div>

        </section>
    );
}

export default About;