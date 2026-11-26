
import "dotenv/config";

const testFauxAPI = async () => {
    try {
        const response = await fetch(
            "https://research-api.faux.social/v1/posts?limit=5",
            {
                method: "GET",
                headers: {
                    Authorization: `Bearer ${process.env.FAUX_API_KEY}`
                }
            }
        );

        const data = await response.json();

        console.log("Status:", response.status);
        console.log("API Response:", data);

    } catch (error) {
        console.log("Error:", error.message);
    }
};

testFauxAPI();
