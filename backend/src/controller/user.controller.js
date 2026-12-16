import { ApiError } from "../utils/apierror.js";
import { apiresponse } from "../utils/apiresponse.js";
import { asynchandler } from "../utils/asynchandler.js";
import { User } from "../model/user.model.js";
import { Post } from "../model/post.model.js";
import { Follow } from "../model/follow.model.js";
import { assertValidObjectId } from "../utils/validation.js";
import { enrichPostsWithUserState } from "../utils/postEnrichment.js";
import { uploadToMinio, deleteFromMinio } from "../utils/minio.js";
import { cleanupTempFiles } from "../middleware/multer.js";

// const registeruser = asynchandler(async (req,res)=> {

    /*
    step 1

    fornt se uska data lena hoaga ya postman se uske liye destructing ka use karege
    

    if (!req.body) {
        throw new ApiError(400, "Request body is missing. Ensure you are sending JSON data.");
    }

    const { username, email, password, name, fullname } = req.body;
    const finalName = name || fullname;
    const normalizedUsername = username?.toLowerCase().trim();
    const normalizedEmail = email?.toLowerCase().trim();

    

    step 2

    checking ki user ne kuch choda to nahi inmese kyuki ye important hai

    
    
    if (
        [normalizedUsername, normalizedEmail, finalName, password].some((field) => !field || field?.trim() === "")
    ) {
        throw new ApiError(400, "all fields are required");
    }


    // step 3 checking if user is already is there in database or not

    const existuser = await User.findOne(
        {
            $or: [{ username: normalizedUsername }, { email: normalizedEmail }]
        }
    );
    
    if (existuser) {
        throw new ApiError(409, "User with this username or email already exists");
    }

    const createuser = await User.create({
        username: normalizedUsername,
        email: normalizedEmail,
        password,
        name: finalName,
    });

    const userfind = await User.findById(createuser._id).select("-password -refreshToken");

    if (!userfind) {
        throw new ApiError(500, "Something went wrong while registering the user");
    }

    return res.status(200).json(
        new apiresponse(
            200,userfind,"user is sucessfully register"
        )
    )    



})



    */

export const getCookieOptions = (req) => {
    const isHttps =
        process.env.NODE_ENV === "production" ||
        req?.secure ||
        req?.headers?.["x-forwarded-proto"] === "https";

    return {
        httpOnly: true,
        secure: Boolean(isHttps),
        sameSite: isHttps ? "none" : "lax",
    };
};

const generateAccessAndRefreshToken = async (userId) => {
    try {
        const user = await User.findById(userId);
        const accessToken = user.generateAccessToken();
        const refreshToken = user.generateRefreshToken();

        user.refreshToken = refreshToken;
        await user.save({ validateBeforeSave: false });

        return { accessToken, refreshToken };
    } catch (error) {
        throw new ApiError(500, "Something went wrong while generating tokens");
    }
};


const register = asynchandler(async(req,res)=>{
    /*

    step one phele sara kuch leta hu 

    or object ke andar same hone chaiye frontend or backend pe 
    */

    const {username,name,email,password} = req.body

    if(!(username && name && email && password)){
        throw new ApiError(400,"all field are required")
    }

    if(!email.includes("@")){
        throw new ApiError(400,"invalid email ")
    }

  if (password.length < 7 || !/[^a-zA-Z0-9]/.test(password)) {
    throw new ApiError(
        400,
        "Password must be at least 7 characters and contain a special character"
    );
}

    // find - return array not use 
    // findone use in dono ka diff dekhuga 


    const user = await User.findOne({email});

    if(user){
        throw new ApiError(400,"user is already exist")
    }

    const createuser = await User.create({
        username:username.trim(),
        name:name.trim(),
        email:email.trim(),
        password:password
    })

    return res.status(200).json(
        new apiresponse(
            200,
            createuser,
            "user is register"
        )
    )


    /*


1. register Controller mein kya ho raha hai:

Look at register in user.controller.js:

User ka data (name, email, password, avatar) MongoDB mein save ho jata hai.
Tokens generate nahi hote aur na hi koi cookie set hoti hai.
Sirf user ka data return hota hai: "user registered successfully".
Iska matlab: Register karne ke baad user ke paas na acesstoken hai na refreshtoken. 
Isliye koi bhi protected page (dashboard, profile, videos) access nahi hoga 
jab tak wo Login na kare.



    */
})

const loginuser = asynchandler(async(req,res)=>{

    const { email, username, password } = req.body;
    const identifier = email || username;

    if (!identifier || !password) {
        throw new ApiError(400, "Email or Username and password are required");
    }

    const user = await User.findOne({
        $or: [
            { email: identifier.trim() },
            { username: identifier.trim().toLowerCase() }
        ]
    });

    if (!user) {
        throw new ApiError(404, "User does not exist");
    }

    const passwordcorrect = await user.isPasswordCorrect(password);

    if (!passwordcorrect) {
        throw new ApiError(401, "Invalid user password");
    }

    const { accessToken, refreshToken } = await generateAccessAndRefreshToken(user._id);

    const loggedInUser = await User.findById(user._id).select("-password -refreshToken");

    const options = getCookieOptions(req);

    return res
        .status(200)
        .cookie("accessToken", accessToken, options)
        .cookie("refreshToken", refreshToken, options)
        .json(
            new apiresponse(
                200,
                {
                    user: loggedInUser,
                    accessToken,
                    refreshToken,
                },
                "User logged in successfully"
            )
        );
});

const changepassword = asynchandler(async (req, res) => {
    const oldpassword = req.body?.oldpassword ?? req.body?.oldPassword;
    const newpassword = req.body?.newpassword ?? req.body?.newPassword;

    if (!oldpassword || !newpassword) {
        throw new ApiError(400, "Old password and new password are required");
    }

    if (newpassword.length < 7 || !/[^a-zA-Z0-9]/.test(newpassword)) {
        throw new ApiError(
            400,
            "New password must be at least 7 characters and contain a special character"
        );
    }

    if (oldpassword === newpassword) {
        throw new ApiError(400, "New password must be different from your current password");
    }

    const user = await User.findById(req.user?._id);

    if (!user) {
        throw new ApiError(404, "User does not exist");
    }

    const old = await user.isPasswordCorrect(oldpassword);

    if (!old) {
        throw new ApiError(400, "Old password is wrong");
    }

    user.password = newpassword;
    await user.save({ validateBeforeSave: false });

    return res.status(200).json(
        new apiresponse(
            200,
            {},
            "Password changed successfully"
        )
    );
});

const getCurrentUser = asynchandler(async (req, res) => {
    return res.status(200).json(
        new apiresponse(200, { user: req.user }, "Current user fetched successfully")
    );
});

const updateProfile = asynchandler(async (req, res) => {
    try {
        const userId = req.user?._id;
        const user = await User.findById(userId);

        if (!user) {
            throw new ApiError(404, "User not found");
        }

        const { name, username, bio, avatarUrl } = req.body || {};

        if (name !== undefined) {
            const trimmedName = typeof name === "string" ? name.trim() : "";
            if (!trimmedName) {
                throw new ApiError(400, "Name cannot be empty");
            }
            user.name = trimmedName;
        }

        if (username !== undefined) {
            const normalizedUsername =
                typeof username === "string" ? username.trim().toLowerCase() : "";
            if (!normalizedUsername || !/^[a-z0-9_]{2,30}$/.test(normalizedUsername)) {
                throw new ApiError(
                    400,
                    "Username must be 2-30 characters and use only letters, numbers, or underscores"
                );
            }

            if (normalizedUsername !== user.username) {
                const existingUser = await User.findOne({
                    username: normalizedUsername,
                }).select("_id");
                if (existingUser && existingUser._id.toString() !== user._id.toString()) {
                    throw new ApiError(409, "Username is already taken");
                }
                user.username = normalizedUsername;
            }
        }

        if (bio !== undefined) {
            const trimmedBio = typeof bio === "string" ? bio.trim() : "";
            if (trimmedBio.length > 160) {
                throw new ApiError(400, "Bio cannot exceed 160 characters");
            }
            user.bio = trimmedBio;
        }

        const previousAvatarUrl = user.avatarUrl;
        if (req.file?.path) {
            let uploaded;
            try {
                uploaded = await uploadToMinio(req.file.path, {
                    mimetype: req.file.mimetype,
                    originalName: req.file.originalname,
                    folder: "avatars",
                });
            } catch (err) {
                throw new ApiError(
                    500,
                    err?.message || "Failed to upload avatar image to object storage"
                );
            }
            const uploadedUrl = uploaded?.url;
            if (!uploadedUrl) {
                throw new ApiError(500, "Failed to upload avatar image to object storage");
            }
            user.avatarUrl = uploadedUrl;
        } else if (typeof avatarUrl === "string") {
            user.avatarUrl = avatarUrl.trim();
        }

        await user.save({ validateBeforeSave: false });

        if (
            req.file?.path &&
            previousAvatarUrl &&
            previousAvatarUrl !== user.avatarUrl
        ) {
            await deleteFromMinio(previousAvatarUrl);
        }

        const updatedUser = await User.findById(user._id).select("-password -refreshToken");

        return res.status(200).json(
            new apiresponse(
                200,
                { user: updatedUser },
                "Profile updated successfully"
            )
        );
    } finally {
        cleanupTempFiles(req.file);
    }
});

// const usernameprofilenamechange=asynchandler(async(req,res)=>{
   
//     // const  {username,name,email} = req.body

//     // const user = await User.find({
//     //     $and:[{email},{username},{name}]
//     // })

//     // if(!user){
//     //     throw new ApiError(400,"invalid information")
//     // }

//     // const profilechange = req.files?.avatar

//     /*



//     */



// })

// const getuserprofile=asynchandler(async(req,res)=>{

//     const {username} = req.body
    
//     if(!username){
//         throw ApiError(400,"user is not exist")
//     }
//     return res.status(200).json(
//         200,
//         username,
//         "user id"
//     )
// })


const userprofile = asynchandler(async (req, res) => {
    const userid = req.params.id;
    assertValidObjectId(userid, "user ID");

    const user = await User.findById(userid).select("-password -refreshToken");

    if (!user) {
        throw new ApiError(404, "User not found");
    }

    const [posts, followExists] = await Promise.all([
        Post.find({ authorId: userid })
            .sort({ createdAt: -1 })
            .populate("authorId", "name username avatarUrl"),
        req.user?._id && req.user._id.toString() !== userid.toString()
            ? Follow.exists({ followerId: req.user._id, followeeId: userid })
            : Promise.resolve(null),
    ]);

    const enrichedPosts = await enrichPostsWithUserState(posts, req.user?._id);

    return res.status(200).json(
        new apiresponse(
            200,
            {
                user,
                posts: enrichedPosts,
                isFollowing: Boolean(followExists),
            },
            "User profile fetched successfully"
        )
    );
});

const logout = asynchandler(async(req,res)=>{

    /*

    to vo obvi login hoga hi to acess token se id find user bhi find 

    jab vo logout kare to uska acess token remove kar dege or usko naya acesss token dege 


    */
    
    await User.findByIdAndUpdate(
        req.user._id,
        {
            $unset:{
                refreshToken:1
            }
        },
        {
            returnDocument: 'after'
        }
    )

    const options = getCookieOptions(req);

    return res
        .status(200)
        .clearCookie("accessToken", options)
        .clearCookie("refreshToken", options)
        .json(
            new apiresponse(
                200,
                {},
                "user is logout"
            )
        );


})



export {
    register,
    loginuser,
    changepassword,
    getCurrentUser,
    updateProfile,
    userprofile,
    logout,

};


/*


use this to make acress and refresh token 

node -e "const crypto = require('crypto'); console.log('ACCESS_TOKEN_SECRET=' + crypto.randomBytes(64).toString('hex')); console.log('REFRESH_TOKEN_SECRET=' + crypto.randomBytes(64).toString('hex'));"

*/