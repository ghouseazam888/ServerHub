
import User from "../models/userModel.js";
import mongoose from "mongoose";
import ServerMember from "../models/serverMemberModel.js";
import { isSystemAdminEmail } from "../utils/systemAdmin.js";
// ======================================
// 1. SEARCH REGISTERED USERS
// GET /api/users/search?query=ghouse
// ======================================



export const searchUsers = async (req, res) => {
    try {
        const { query } = req.query;

        console.log("Search query:", query);
        console.log("Logged-in user ID:", req.user.userId);

        // Get all registered users temporarily
        const allUsers = await User.find({})
            .select("name username email isActive");

        console.log("All registered users:", allUsers);

        // Search without excluding the logged-in user
        const users = await User.find({
            $or: [
                { name: { $regex: query || "", $options: "i" } },
                { username: { $regex: query || "", $options: "i" } },
                { email: { $regex: query || "", $options: "i" } }
            ]
        }).select("name username email isActive");

        return res.status(200).json({
            success: true,
            totalRegisteredUsers: allUsers.length,
            loggedInUserId: req.user.userId,
            matchingUsers: users.length,
            users
        });

    } catch (error) {
        console.log("Search error:", error);

        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// ======================================
// 2. GET USER INFORMATION
// GET /api/users/:id
// ======================================

export const getUserById = async (req, res) => {
    try {
        const { id } = req.params;

        const user = await User.findOne({
            _id: id,
            isActive: true
        }).select("name username email profileImage status lastSeen createdAt");

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        return res.status(200).json({
            success: true,
            user
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Failed to retrieve user",
            error: error.message
        });
    }
};


// ======================================
// 3. UPDATE USER PROFILE
// PUT /api/users/profile
// ======================================

export const updateUserProfile = async (req, res) => {
    try {
        const userId = req.user.userId;

        const {
            name,
            username,
            email,
            profileImage,
            status,
            showOnlineStatus
        } = req.body;

        const updateData = {};

        if (name !== undefined) {
            if (!name.trim()) {
                return res.status(400).json({
                    success: false,
                    message: "Name cannot be empty"
                });
            }

            updateData.name = name.trim();
        }

        if (username !== undefined) {
            if (!username.trim()) {
                return res.status(400).json({
                    success: false,
                    message: "Username cannot be empty"
                });
            }

            const existingUser = await User.findOne({
                username: username.trim(),
                _id: { $ne: userId }
            });

            if (existingUser) {
                return res.status(409).json({
                    success: false,
                    message: "Username already exists"
                });
            }

            updateData.username = username.trim();
        }

        if (email !== undefined) {
            if (
                typeof email !== "string" ||
                !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Please provide a valid email address"
                });
            }

            const normalizedEmail = email.trim().toLowerCase();
            if (isSystemAdminEmail(normalizedEmail)) {
                const currentUser = await User.findById(userId).select("email");
                if (!isSystemAdminEmail(currentUser?.email)) {
                    return res.status(403).json({
                        success: false,
                        message: "This email address is reserved for the system administrator"
                    });
                }
            }

            const existingUser = await User.findOne({
                email: normalizedEmail,
                _id: { $ne: userId }
            });

            if (existingUser) {
                return res.status(409).json({
                    success: false,
                    message: "Email already exists"
                });
            }

            updateData.email = normalizedEmail;
        }

        if (profileImage !== undefined) {
            updateData.profileImage = profileImage;
        }

        if (status !== undefined) {
            updateData.status = status;
        }

        if (showOnlineStatus !== undefined) {
            if (typeof showOnlineStatus !== "boolean") {
                return res.status(400).json({
                    success: false,
                    message: "Online status visibility must be true or false"
                });
            }

            updateData.showOnlineStatus = showOnlineStatus;
        }

        if (Object.keys(updateData).length === 0) {
            return res.status(400).json({
                success: false,
                message: "No profile information provided"
            });
        }

        const updatedUser = await User.findByIdAndUpdate(
            userId,
            { $set: updateData },
            {
                new: true,
                runValidators: true
            }
        ).select("name username email profileImage status showOnlineStatus");

        if (!updatedUser) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        if (showOnlineStatus !== undefined) {
            const io = req.app.get("io");
            if (io) {
                try {
                    const userSockets = await io
                        .in(`user:${userId}`)
                        .fetchSockets();
                    if (userSockets.length > 0) {
                        userSockets.forEach((socket) => {
                            socket.data.showOnlineStatus =
                                updatedUser.showOnlineStatus;
                        });
                        io.emit(
                            updatedUser.showOnlineStatus
                                ? "user_online"
                                : "user_offline",
                            { userId }
                        );
                    }
                } catch (presenceError) {
                    console.error(
                        "Could not broadcast online status preference:",
                        presenceError.message
                    );
                }
            }
        }

        return res.status(200).json({
            success: true,
            message: "Profile updated successfully",
            user: {
                ...updatedUser.toObject(),
                isSystemAdmin: isSystemAdminEmail(updatedUser.email)
            }
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Failed to update profile",
            error: error.message
        });
    }
};



// ======================================
// 4. GET USER'S JOINED SERVERS
// GET /api/users/:id/servers
// ======================================

export const getUserServers = async (req, res) => {
    try {
        const { id } = req.params;

        // 1. Validate MongoDB user ID
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid user ID"
            });
        }

        // 2. Check whether user exists
        const user = await User.findOne({
            _id: id,
            isActive: true
        }).select("_id name username");

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        // 3. Find all server memberships of this user
        const memberships = await ServerMember.find({
            user: id
        })
            .populate({
                path: "server",
                select: "name description icon owner createdAt"
            })
            .sort({ joinedAt: -1 });

        // 4. Remove memberships whose server no longer exists
        const servers = memberships
            .filter((membership) => membership.server !== null)
            .map((membership) => ({
                membershipId: membership._id,
                role: membership.role,
                joinedAt: membership.joinedAt,
                server: membership.server
            }));

        // 5. Send response
        return res.status(200).json({
            success: true,
            user: {
                _id: user._id,
                name: user.name,
                username: user.username
            },
            count: servers.length,
            servers
        });

    } catch (error) {
        console.log("Get user servers error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to retrieve user's servers"
        });
    }
};
