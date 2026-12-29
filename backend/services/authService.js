
import User from "../models/userModel.js";
import bcrypt from "bcryptjs";

export const registerUser = async (userData) => {
    const { name, username, email, password } = userData;

    if (!name || !username || !email || !password) {
        throw new Error("All fields are required");
    }

    const normalizedUsername = username.trim();
    const normalizedEmail = email.trim().toLowerCase();

    if (password.length < 8) {
        throw new Error("Password must contain at least 8 characters");
    }

    const existingUser = await User.findOne({
        $or: [
            { username: normalizedUsername },
            { email: normalizedEmail }
        ]
    });

    if (existingUser) {
        if (existingUser.username === normalizedUsername) {
            throw new Error("Username already exists");
        }

        throw new Error("Email already exists");
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
        name,
        username: normalizedUsername,
        email: normalizedEmail,
        password: hashedPassword
    });

    return User.findById(user._id);
};


export const loginUser = async (email, password) => {
    if (!email || !password) {
        throw new Error("Email and password are required");
    }

    const user = await User.findOne({
        email: email.trim().toLowerCase()
    }).select("+password");

    if (!user) {
        throw new Error("Invalid email or password");
    }

    if (!user.isActive) {
        throw new Error("Your account is inactive");
    }

    const isPasswordValid = await bcrypt.compare(
        password,
        user.password
    );

    if (!isPasswordValid) {
        throw new Error("Invalid email or password");
    }

    user.lastSeen = new Date();
    await user.save();

    return User.findById(user._id);
};


export const getUserById = async (userId) => {
    return User.findById(userId);
};

export const updateUserLastSeen = async (userId) => {
    return User.findByIdAndUpdate(userId, {
        lastSeen: new Date()
    });
};
