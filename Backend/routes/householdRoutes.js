import express from "express";

import {
  getHouseholds,
  requireHouseholdMember,
  requireHouseholdAdmin,
  generateHouseholdInvitation,
  requestToJoinHousehold,
  getJoinRequests,
  reviewJoinRequest,
  requireHouseholdOwner,
  promoteMemberToAdmin,
  demoteAdminToMember,
  removeHouseholdMember,
  requestOwnershipTransfer,
  acceptOwnershipTransfer,
  cancelOwnershipTransfer,
  leaveHousehold,
  getHouseholds,
  createHousehold,
  deleteHousehold,
} from "../controllers/householdController.js";

import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(authMiddleware);

// Household
router.get("/", getHouseholds);
router.post("/", createHousehold);

// DELETE HOUSEHOLD — OWNER ONLY

router.delete("/:householdId", requireHouseholdOwner, deleteHousehold);

// QR invitation
router.post(
  "/:householdId/invitation",
  requireHouseholdOwner,
  generateHouseholdInvitation,
);

// Join using QR
router.post("/:householdId/join", requestToJoinHousehold);

// Join requests
router.get(
  "/:householdId/join-requests",
  requireHouseholdAdmin,
  getJoinRequests,
);

router.patch(
  "/:householdId/join-requests/:requestId",
  requireHouseholdAdmin,
  reviewJoinRequest,
);

// MEMBER MANAGEMENT

// Promote Member to Admin — Owner only
router.patch(
  "/:householdId/members/:userId/promote",
  requireHouseholdOwner,
  promoteMemberToAdmin,
);

// Demote Admin to Member — Owner only
router.patch(
  "/:householdId/members/:userId/demote",
  requireHouseholdOwner,
  demoteAdminToMember,
);

// Remove Member — Owner or Admin
router.delete(
  "/:householdId/members/:userId",
  requireHouseholdAdmin,
  removeHouseholdMember,
);

// OWNERSHIP TRANSFER

router.post(
  "/:householdId/ownership-transfer",
  requireHouseholdOwner,
  requestOwnershipTransfer,
);

router.post(
  "/:householdId/ownership-transfer/accept",
  requireHouseholdMember,
  acceptOwnershipTransfer,
);

router.delete(
  "/:householdId/ownership-transfer",
  requireHouseholdOwner,
  cancelOwnershipTransfer,
);

router.delete("/:householdId/leave", requireHouseholdMember, leaveHousehold);

export default router;
