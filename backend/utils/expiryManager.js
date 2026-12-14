const Donation = require("../Models/Donation");

const expireDonations = async () => {
    try {
        const now = new Date();

        // Find donations whose expiry time has passed
        // and mark them as Expired.
        const result = await Donation.updateMany(
            {
                status: {
                    $in: ["Available", "Reserved"]
                },
                expiryTime: {
                    $lte: now
                }
            },
            {
                $set: {
                    status: "Expired"
                }
            }
        );

        if (result.modifiedCount > 0) {
            console.log(
                `${result.modifiedCount} donation(s) marked as Expired.`
            );
        }

        return result.modifiedCount;

    } catch (error) {
        console.error(
            "Donation expiry management error:",
            error.message
        );

        return 0;
    }
};

module.exports = expireDonations;