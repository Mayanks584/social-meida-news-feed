import { ApiError } from "../utils/apierror.js";
import { asynchandler } from "../utils/asynchandler.js";
import jwt from "jsonwebtoken";
import { User } from "../model/user.model.js";

const extractToken = (req) => {
    const authHeader = req.header("Authorization");
    const bearerToken = authHeader?.replace(/^Bearer\s+/i, "").trim();
    return req.cookies?.accessToken || req.cookies?.acesstoken || bearerToken || null;
};

const auth = asynchandler(async (req, res, next) => {
    try {
        const token = extractToken(req);

        if (!token) {
            throw new ApiError(401, "Unauthorized request - Token not found");
        }

        // return the data of user of same access token and now decode has user data

        const decode = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);

        // reconfirmation if the user exists or not
        
        const user = await User.findById(decode?._id).select("-password -refreshToken");

        if (!user) {
            throw new ApiError(401, "Invalid Access Token - User does not exist");
        }

        /*
        Humne database se nikaala hua user Express ke req object ke andar 
        chipka diya (req.user = user).
        */
        req.user = user;

        next();
    } catch (error) {
        throw new ApiError(401, error?.message || "Unauthorized request");
    }
});

const optionalAuth = asynchandler(async (req, res, next) => {
    const token = extractToken(req);
    if (!token) {
        req.user = null;
        return next();
    }

    try {
        const decode = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);
        const user = await User.findById(decode?._id).select("-password -refreshToken");
        req.user = user || null;
    } catch {
        req.user = null;
    }

    return next();
});

export { auth, optionalAuth };