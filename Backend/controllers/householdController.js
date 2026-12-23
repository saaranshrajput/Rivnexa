import crypto from "crypto";
import mongoose from "mongoose";
import Household from "../models/Household.js";
import Expense from "../models/Expense.js";
import Vehicle from "../models/Vehicle.js";

const MAX_HOUSEHOLDS = 3;
const MAX_MEMBERS_PER_HOUSEHOLD = 10;
const INVITATION_DURATION = 24 * 60 * 60 * 1000;

// Helpers

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

const getUserId = (req) => req.user?._id?.toString();

const getUserHouseholdCount = async (userId) => {
  return Household.countDocuments({
    "members.user": userId,
  });
};

const isOwnerOrAdmin = (household, userId) => {
  const member = household.members.find(
    (item) => item.user.toString() === userId.toString(),
  );

  return member && ["owner", "admin"].includes(member.role);
};

const serializeHousehold = (household) => ({
  _id: household._id,
  name: household.name,
  owner: household.owner,
  members: household.members,
  invitation: {
    expiresAt: household.invitation?.expiresAt || null,
    createdAt: household.invitation?.createdAt || null,
  },
  ownershipTransfer: household.ownershipTransfer,
  createdAt: household.createdAt,
  updatedAt: household.updatedAt,
});

// GET ALL HOUSEHOLDS OF LOGGED-IN USER

export const getHouseholds = async (req, res) => {
  try {
    const userId = getUserId(req);

    const households = await Household.find({
      "members.user": userId,
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      households: households.map(serializeHousehold),
    });
  } catch (error) {
    console.error("Get households error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch households.",
    });
  }
};

// CREATE HOUSEHOLD

export const createHousehold = async (req, res) => {
  try {
    const userId = getUserId(req);
    const { name } = req.body;

    if (!name || typeof name !== "string" || name.trim().length < 2) {
      return res.status(400).json({
        success: false,
        message: "Household name must contain at least 2 characters.",
      });
    }

    if (name.trim().length > 80) {
      return res.status(400).json({
        success: false,
        message: "Household name cannot exceed 80 characters.",
      });
    }

    const count = await getUserHouseholdCount(userId);

    if (count >= MAX_HOUSEHOLDS) {
      return res.status(400).json({
        success: false,
        message: "You can belong to a maximum of 3 households.",
      });
    }

    const household = await Household.create({
      name: name.trim(),
      owner: userId,
      members: [
        {
          user: userId,
          role: "owner",
        },
      ],
    });

    return res.status(201).json({
      success: true,
      message: "Household created successfully.",
      household: serializeHousehold(household),
    });
  } catch (error) {
    console.error("Create household error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to create household.",
    });
  }
};

export const deleteHousehold = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    const { householdId } = req.params;
    const userId = getUserId(req);

    if (!isValidId(householdId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid household ID.",
      });
    }

    let deletedHousehold;

    await session.withTransaction(async () => {
      const household = await Household.findById(householdId).session(session);

      if (!household) {
        const error = new Error("Household not found.");
        error.status = 404;
        throw error;
      }

      // Only the owner can permanently delete a household.
      if (household.owner.toString() !== userId) {
        const error = new Error(
          "Only the household owner can delete this household.",
        );
        error.status = 403;
        throw error;
      }

      // Delete all household expenses.
      await Expense.deleteMany({ household: household._id }, { session });

      // Delete all household vehicles.
      await Vehicle.deleteMany({ household: household._id }, { session });

      // Delete the household and its membership,
      // invitation, requests and transfer information.
      await Household.deleteOne({ _id: household._id }, { session });

      deletedHousehold = household._id.toString();
    });

    return res.status(200).json({
      success: true,
      message: "Household and all associated records deleted successfully.",
      householdId: deletedHousehold,
    });
  } catch (error) {
    console.error("Delete household error:", error);

    return res.status(error.status || 500).json({
      success: false,
      message: error.message || "Failed to delete household.",
    });
  } finally {
    await session.endSession();
  }
};

// GENERATE / REGENERATE HOUSEHOLD QR INVITATION
// Only Owner can generate or regenerate it.

export const generateHouseholdInvitation = async (req, res) => {
  try {
    const household = req.household;
    const userId = getUserId(req);

    if (household.owner.toString() !== userId) {
      return res.status(403).json({
        success: false,
        message: "Only the household owner can generate an invitation.",
      });
    }

    const token = crypto.randomBytes(32).toString("hex");
    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");

    const expiresAt = new Date(Date.now() + INVITATION_DURATION);

    household.invitation = {
      tokenHash,
      expiresAt,
      createdAt: new Date(),
    };

    await household.save();

    return res.status(200).json({
      success: true,
      message: "Invitation generated successfully.",
      invitation: {
        token,
        expiresAt,
      },
    });
  } catch (error) {
    console.error("Generate invitation error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to generate invitation.",
    });
  }
};

// REQUEST TO JOIN USING QR TOKEN
// Scanning the QR only creates a request. It does not grant access.

export const requestToJoinHousehold = async (req, res) => {
  try {
    const userId = getUserId(req);
    const { householdId } = req.params;
    const { token } = req.body;

    if (!isValidId(householdId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid household ID.",
      });
    }

    if (!token || typeof token !== "string") {
      return res.status(400).json({
        success: false,
        message: "Invitation token is required.",
      });
    }

    const household = await Household.findById(householdId);

    if (!household) {
      return res.status(404).json({
        success: false,
        message: "Household not found.",
      });
    }

    const alreadyMember = household.members.some(
      (member) => member.user.toString() === userId,
    );

    if (alreadyMember) {
      return res.status(400).json({
        success: false,
        message: "You are already a member of this household.",
      });
    }

    // Check household capacity.
    if (household.members.length >= MAX_MEMBERS_PER_HOUSEHOLD) {
      return res.status(400).json({
        success: false,
        message: "This household has reached its maximum of 10 members.",
      });
    }

    // Validate invitation.
    const invitation = household.invitation;

    if (
      !invitation?.tokenHash ||
      !invitation?.expiresAt ||
      invitation.expiresAt <= new Date()
    ) {
      return res.status(400).json({
        success: false,
        message: "Invitation is invalid or expired.",
      });
    }

    const submittedHash = crypto
      .createHash("sha256")
      .update(token)
      .digest("hex");

    const storedHash = invitation.tokenHash;

    const hashesMatch =
      /^[a-f0-9]{64}$/i.test(storedHash) &&
      crypto.timingSafeEqual(
        Buffer.from(submittedHash, "hex"),
        Buffer.from(storedHash, "hex"),
      );

    if (!hashesMatch) {
      return res.status(400).json({
        success: false,
        message: "Invalid invitation token.",
      });
    }

    // Prevent duplicate pending requests.
    const existingRequest = household.joinRequests.find(
      (request) =>
        request.user.toString() === userId && request.status === "pending",
    );

    if (existingRequest) {
      return res.status(400).json({
        success: false,
        message: "Your join request is already pending.",
      });
    }

    // IMPORTANT:
    // Do not check the user's 3-household limit here.
    // The request is not membership.

    household.joinRequests.push({
      user: userId,
      status: "pending",
      requestedAt: new Date(),
    });

    await household.save();

    return res.status(201).json({
      success: true,
      message: "Join request submitted. Waiting for approval.",
    });
  } catch (error) {
    console.error("Join request error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to submit join request.",
    });
  }
};

export const getJoinRequests = async (req, res) => {
  try {
    const household = await req.household.populate({
      path: "joinRequests.user",
      select: "name email",
    });

    const pendingRequests = household.joinRequests.filter(
      (request) => request.status === "pending",
    );

    return res.status(200).json({
      success: true,
      requests: pendingRequests,
    });
  } catch (error) {
    console.error("Get join requests error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch join requests.",
    });
  }
};

export const reviewJoinRequest = async (req, res) => {
  try {
    const { householdId, requestId } = req.params;
    const { status } = req.body;
    const reviewerId = getUserId(req);

    if (!isValidId(householdId) || !isValidId(requestId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid household or join request ID.",
      });
    }

    if (!["approved", "rejected"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Status must be approved or rejected.",
      });
    }

    const household = await Household.findById(householdId);

    if (!household) {
      return res.status(404).json({
        success: false,
        message: "Household not found.",
      });
    }

    const request = household.joinRequests.id(requestId);

    if (!request || request.status !== "pending") {
      return res.status(404).json({
        success: false,
        message: "Pending join request not found.",
      });
    }

    const requestedUserId = request.user.toString();

    if (status === "approved") {
      // Check if already a member.
      const alreadyMember = household.members.some(
        (member) => member.user.toString() === requestedUserId,
      );

      if (alreadyMember) {
        return res.status(400).json({
          success: false,
          message: "This user is already a household member.",
        });
      }

      // Check household maximum of 10 members.
      if (household.members.length >= MAX_MEMBERS_PER_HOUSEHOLD) {
        return res.status(400).json({
          success: false,
          message: "This household already has the maximum of 10 members.",
        });
      }

      // Check user's maximum of 3 households.
      const count = await getUserHouseholdCount(requestedUserId);

      if (count >= MAX_HOUSEHOLDS) {
        return res.status(400).json({
          success: false,
          message: "This user has already reached the maximum of 3 households.",
        });
      }

      // Add approved member.
      household.members.push({
        user: request.user,
        role: "member",
        joinedAt: new Date(),
      });
    }

    request.status = status;
    request.reviewedAt = new Date();
    request.reviewedBy = reviewerId;

    await household.save();

    return res.status(200).json({
      success: true,
      message:
        status === "approved"
          ? "Join request approved."
          : "Join request rejected.",
    });
  } catch (error) {
    console.error("Review join request error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to review join request.",
    });
  }
};

// MIDDLEWARE: HOUSEHOLD MEMBER

export const requireHouseholdMember = async (req, res, next) => {
  try {
    const { householdId } = req.params;
    const userId = getUserId(req);

    if (!isValidId(householdId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid household ID.",
      });
    }

    const household = await Household.findById(householdId);

    if (!household) {
      return res.status(404).json({
        success: false,
        message: "Household not found.",
      });
    }

    const isMember = household.members.some(
      (member) => member.user.toString() === userId,
    );

    if (!isMember) {
      return res.status(403).json({
        success: false,
        message: "You are not a member of this household.",
      });
    }

    req.household = household;
    next();
  } catch (error) {
    console.error("Member middleware error:", error);
    return res.status(500).json({
      success: false,
      message: "Household access check failed.",
    });
  }
};

// MIDDLEWARE: HOUSEHOLD OWNER OR ADMIN

export const requireHouseholdAdmin = async (req, res, next) => {
  try {
    const { householdId } = req.params;
    const userId = getUserId(req);

    if (!isValidId(householdId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid household ID.",
      });
    }

    const household = await Household.findById(householdId);

    if (!household) {
      return res.status(404).json({
        success: false,
        message: "Household not found.",
      });
    }

    if (!isOwnerOrAdmin(household, userId)) {
      return res.status(403).json({
        success: false,
        message: "Only Owner or Admin can perform this action.",
      });
    }

    req.household = household;
    next();
  } catch (error) {
    console.error("Admin middleware error:", error);
    return res.status(500).json({
      success: false,
      message: "Household permission check failed.",
    });
  }
};

// MIDDLEWARE: HOUSEHOLD OWNER ONLY

export const requireHouseholdOwner = async (req, res, next) => {
  try {
    const { householdId } = req.params;
    const userId = getUserId(req);

    if (!isValidId(householdId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid household ID.",
      });
    }

    const household = await Household.findById(householdId);

    if (!household) {
      return res.status(404).json({
        success: false,
        message: "Household not found.",
      });
    }

    if (household.owner.toString() !== userId) {
      return res.status(403).json({
        success: false,
        message: "Only the household owner can perform this action.",
      });
    }

    req.household = household;
    next();
  } catch (error) {
    console.error("Owner middleware error:", error);
    return res.status(500).json({
      success: false,
      message: "Household permission check failed.",
    });
  }
};

// PROMOTE MEMBER TO ADMIN — OWNER ONLY

export const promoteMemberToAdmin = async (req, res) => {
  try {
    const { userId } = req.params;
    const household = req.household;

    if (!isValidId(userId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID.",
      });
    }

    const member = household.members.find(
      (item) => item.user.toString() === userId,
    );

    if (!member) {
      return res.status(404).json({
        success: false,
        message: "Household member not found.",
      });
    }

    if (member.role !== "member") {
      return res.status(400).json({
        success: false,
        message: "Only regular members can be promoted.",
      });
    }

    member.role = "admin";
    await household.save();

    return res.status(200).json({
      success: true,
      message: "Member promoted to Admin successfully.",
    });
  } catch (error) {
    console.error("Promote member error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to promote member.",
    });
  }
};

// DEMOTE ADMIN TO MEMBER — OWNER ONLY

export const demoteAdminToMember = async (req, res) => {
  try {
    const { userId } = req.params;
    const household = req.household;

    if (!isValidId(userId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID.",
      });
    }

    const member = household.members.find(
      (item) => item.user.toString() === userId,
    );

    if (!member) {
      return res.status(404).json({
        success: false,
        message: "Household member not found.",
      });
    }

    if (member.role !== "admin") {
      return res.status(400).json({
        success: false,
        message: "This user is not an Admin.",
      });
    }

    member.role = "member";
    await household.save();

    return res.status(200).json({
      success: true,
      message: "Admin demoted to Member successfully.",
    });
  } catch (error) {
    console.error("Demote admin error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to demote Admin.",
    });
  }
};

// REMOVE MEMBER
// Owner can remove Admin or Member.
// Admin can remove regular Members only.

export const removeHouseholdMember = async (req, res) => {
  try {
    const { userId } = req.params;
    const actorId = getUserId(req);
    const household = req.household;

    if (!isValidId(userId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID.",
      });
    }

    if (userId === actorId) {
      return res.status(400).json({
        success: false,
        message: "Use the leave household option to leave.",
      });
    }

    const member = household.members.find(
      (item) => item.user.toString() === userId,
    );

    if (!member) {
      return res.status(404).json({
        success: false,
        message: "Household member not found.",
      });
    }

    if (member.role === "owner") {
      return res.status(403).json({
        success: false,
        message: "The household Owner cannot be removed.",
      });
    }

    const actorIsOwner = household.owner.toString() === actorId;

    if (!actorIsOwner && member.role !== "member") {
      return res.status(403).json({
        success: false,
        message: "Admins can only remove regular Members.",
      });
    }

    household.members = household.members.filter(
      (item) => item.user.toString() !== userId,
    );

    // Cancel transfer if its recipient is removed.
    if (
      household.ownershipTransfer?.status === "pending" &&
      household.ownershipTransfer.requestedTo?.toString() === userId
    ) {
      household.ownershipTransfer.status = "cancelled";
    }

    await household.save();

    return res.status(200).json({
      success: true,
      message: "Member removed successfully.",
    });
  } catch (error) {
    console.error("Remove member error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to remove member.",
    });
  }
};

// REQUEST OWNERSHIP TRANSFER — OWNER ONLY

export const requestOwnershipTransfer = async (req, res) => {
  try {
    const household = req.household;
    const ownerId = getUserId(req);
    const { userId } = req.body;

    if (household.owner.toString() !== ownerId) {
      return res.status(403).json({
        success: false,
        message: "Only the current Owner can transfer ownership.",
      });
    }

    if (!isValidId(userId)) {
      return res.status(400).json({
        success: false,
        message: "Valid recipient user ID is required.",
      });
    }

    if (userId === ownerId) {
      return res.status(400).json({
        success: false,
        message: "You are already the household Owner.",
      });
    }

    const targetMember = household.members.find(
      (member) => member.user.toString() === userId,
    );

    if (!targetMember) {
      return res.status(404).json({
        success: false,
        message: "The selected user is not a household member.",
      });
    }

    if (household.ownershipTransfer?.status === "pending") {
      return res.status(400).json({
        success: false,
        message: "An ownership transfer request is already pending.",
      });
    }

    household.ownershipTransfer = {
      requestedBy: ownerId,
      requestedTo: userId,
      status: "pending",
      requestedAt: new Date(),
    };

    await household.save();

    return res.status(200).json({
      success: true,
      message: "Ownership transfer request sent.",
    });
  } catch (error) {
    console.error("Request ownership transfer error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to request ownership transfer.",
    });
  }
};

// ACCEPT OWNERSHIP TRANSFER

export const acceptOwnershipTransfer = async (req, res) => {
  try {
    const household = req.household;
    const userId = getUserId(req);
    const transfer = household.ownershipTransfer;

    if (
      !transfer ||
      transfer.status !== "pending" ||
      transfer.requestedTo?.toString() !== userId
    ) {
      return res.status(400).json({
        success: false,
        message: "No pending ownership transfer request for you.",
      });
    }

    // Ensure the person who requested it is still the current Owner.
    if (transfer.requestedBy?.toString() !== household.owner.toString()) {
      return res.status(400).json({
        success: false,
        message: "This ownership transfer request is no longer valid.",
      });
    }

    const oldOwner = household.members.find(
      (member) => member.user.toString() === household.owner.toString(),
    );

    const newOwner = household.members.find(
      (member) => member.user.toString() === userId,
    );

    if (!oldOwner || !newOwner) {
      return res.status(400).json({
        success: false,
        message: "Owner or recipient is no longer a household member.",
      });
    }

    oldOwner.role = "member";
    newOwner.role = "owner";
    household.owner = userId;

    transfer.status = "accepted";

    await household.save();

    return res.status(200).json({
      success: true,
      message: "Household ownership transferred successfully.",
    });
  } catch (error) {
    console.error("Accept ownership transfer error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to accept ownership transfer.",
    });
  }
};

// CANCEL OWNERSHIP TRANSFER — CURRENT OWNER ONLY

export const cancelOwnershipTransfer = async (req, res) => {
  try {
    const household = req.household;
    const ownerId = getUserId(req);

    if (household.owner.toString() !== ownerId) {
      return res.status(403).json({
        success: false,
        message: "Only the current Owner can cancel the transfer.",
      });
    }

    if (household.ownershipTransfer?.status !== "pending") {
      return res.status(400).json({
        success: false,
        message: "There is no pending ownership transfer.",
      });
    }

    household.ownershipTransfer.status = "cancelled";
    await household.save();

    return res.status(200).json({
      success: true,
      message: "Ownership transfer cancelled.",
    });
  } catch (error) {
    console.error("Cancel ownership transfer error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to cancel ownership transfer.",
    });
  }
};

// LEAVE HOUSEHOLD — ADMIN / MEMBER
// Owner must transfer ownership before leaving.

export const leaveHousehold = async (req, res) => {
  try {
    const household = req.household;
    const userId = getUserId(req);

    if (household.owner.toString() === userId) {
      return res.status(403).json({
        success: false,
        message: "Owner must transfer ownership before leaving.",
      });
    }

    household.members = household.members.filter(
      (member) => member.user.toString() !== userId,
    );

    // Remove this user's pending join requests from this household.
    household.joinRequests = household.joinRequests.filter(
      (request) => request.user.toString() !== userId,
    );

    // Cancel transfer if this user was its recipient.
    if (
      household.ownershipTransfer?.status === "pending" &&
      household.ownershipTransfer.requestedTo?.toString() === userId
    ) {
      household.ownershipTransfer.status = "cancelled";
    }

    await household.save();

    return res.status(200).json({
      success: true,
      message: "You have left the household successfully.",
    });
  } catch (error) {
    console.error("Leave household error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to leave household.",
    });
  }
};
