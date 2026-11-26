import { apiresponse } from "../utils/apiresponse.js";
import { asynchandler } from "../utils/asynchandler.js";
import { User } from "../model/user.model.js";

const searchuser = asynchandler(async (req, res) => {
    // 1. Search query URL params se lena (?q=... ya ?username=...)
    const query = req.query.q || req.query.username || req.query.search || "";
    const trimmedQuery = query.trim();

    // 2. Agar search empty hai toh empty array return karo
    if (!trimmedQuery) {
        return res.status(200).json(
            new apiresponse(200, [], "No query provided")
        );
    }

    // 3. Partial match (username ya name me) case-insensitive search
    const users = await User.find({
        $or: [
            { username: { $regex: trimmedQuery, $options: "i" } },
            { name: { $regex: trimmedQuery, $options: "i" } },
        ],
    })
    .select("name username avatarUrl bio followersCount followingCount")
    .limit(10);

    return res.status(200).json(
        new apiresponse(200, users, "Users fetched successfully")
    );
});

export {
    searchuser,
};