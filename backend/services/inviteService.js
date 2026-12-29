
import crypto from "crypto";

import Invite from "../models/Invite.js";
import Server from "../models/serverModel.js";
import ServerMember from "../models/serverMemberModel.js";
import { requireServerPermission } from "./serverPermissionService.js";


// 1. Generate invitation
export const createInvite = async (serverId, userId, data) => {

    await requireServerPermission(serverId, userId, "createInvites");

    const expiresInHours = data.expiresInHours ?? 168;
    const maxUses = data.maxUses ?? 0;

    if (
        !Number.isFinite(expiresInHours) ||
        expiresInHours <= 0
    ) {
        throw new Error("Expiration hours must be greater than zero");
    }

    if (
        !Number.isInteger(maxUses) ||
        maxUses < 0
    ) {
        throw new Error("Maximum uses must be zero or a positive integer");
    }

    // Generate a random invitation code
    const code = crypto.randomBytes(6).toString("hex");

    const expiresAt = new Date(
        Date.now() + expiresInHours * 60 * 60 * 1000
    );

    const invite = await Invite.create({
        server: serverId,
        code,
        createdBy: userId,
        expiresAt,
        maxUses
    });

    return invite;
};


// 2. Join server using invitation code
export const joinServerWithInvite = async (code, userId) => {

    const invite = await Invite.findOne({
        code
    });

    if (!invite) {
        throw new Error("Invalid invitation code");
    }

    if (invite.isRevoked) {
        throw new Error("This invitation has been revoked");
    }

    if (invite.expiresAt <= new Date()) {
        throw new Error("This invitation has expired");
    }

    if (
        invite.maxUses > 0 &&
        invite.uses >= invite.maxUses
    ) {
        throw new Error("Invitation usage limit reached");
    }

    const server = await Server.findById(invite.server);

    if (!server) {
        throw new Error("Server not found");
    }

    // Check whether user is already a member
    const existingMember = await ServerMember.findOne({
        server: invite.server,
        user: userId
    });

    if (existingMember) {
        throw new Error("You are already a member of this server");
    }

    // Create membership
    const membership = await ServerMember.create({
        server: invite.server,
        user: userId,
        role: "member"
    });

    // Increase invitation usage count
    invite.uses += 1;
    await invite.save();

    return {
        server: {
            _id: server._id,
            name: server.name,
            description: server.description
        },
        membership
    };
};


// 3. Get all invitations of a server
export const getServerInvites = async (serverId, userId) => {

    await requireServerPermission(serverId, userId, "createInvites");

    const invites = await Invite.find({
        server: serverId
    }).sort({ createdAt: -1 });

    return invites;
};


// 4. Revoke invitation
export const revokeInvite = async (inviteId, userId) => {

    const invite = await Invite.findById(inviteId);

    if (!invite) {
        throw new Error("Invitation not found");
    }

    await requireServerPermission(invite.server, userId, "createInvites");

    if (invite.isRevoked) {
        throw new Error("Invitation is already revoked");
    }

    invite.isRevoked = true;

    await invite.save();

    return invite;
};


export const validateInvite = async (token) => {

    const invite = await Invite.findOne({
        code: token
    });

    if (!invite) {
        throw new Error("Invalid invitation");
    }

    if (invite.isRevoked) {
        throw new Error("This invitation has been revoked");
    }

    if (invite.expiresAt <= new Date()) {
        throw new Error("This invitation has expired");
    }

    if (
        invite.maxUses > 0 &&
        invite.uses >= invite.maxUses
    ) {
        throw new Error("Invitation usage limit reached");
    }

    const server = await Server.findById(invite.server);

    if (!server) {
        throw new Error("Server not found");
    }

    return {
        invite: {
            code: invite.code,
            expiresAt: invite.expiresAt,
            maxUses: invite.maxUses,
            uses: invite.uses
        },
        server: {
            _id: server._id,
            name: server.name,
            description: server.description
        }
    };
};

