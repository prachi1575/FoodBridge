function HowItWorks() {
    return (
        <section className="how-it-works" id="how-it-works">

            <div className="works-heading">

                <h2>How <span>FoodBridge</span> Works</h2>

                <p>
                    Making food redistribution simple through
                    collaboration between donors, NGOs and volunteers.
                </p>

            </div>

            <div className="works-cards">

                {/* Step 1 */}

                <div className="works-card">

                    <div className="step-number">01</div>

                    <h3>Donate Food</h3>

                    <p>
                        Restaurants, hotels and individuals
                        list their surplus food on FoodBridge
                        with details about quantity and freshness.
                    </p>

                </div>

                {/* Step 2 */}

                <div className="works-card">

                    <div className="step-number">02</div>

                    <h3>NGO Claims Food</h3>

                    <p>
                        NGOs discover available food donations
                        and claim the ones that match their
                        community's requirements.
                    </p>

                </div>

                {/* Step 3 */}

                <div className="works-card">

                    <div className="step-number">03</div>

                    <h3>Deliver Food</h3>

                    <p>
                        Volunteers collect the donated food
                        and deliver it to communities
                        that need it.
                    </p>

                </div>

            </div>

        </section>
    );
}

export default HowItWorks;