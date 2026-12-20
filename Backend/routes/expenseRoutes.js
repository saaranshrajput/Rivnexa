import express from "express";
import authMiddleware from "../middleware/authMiddleware.js";
import { requireHouseholdMember } from "../controllers/householdController.js";
import { getExpenses, addExpense } from "../controllers/expenseController.js";

const router = express.Router();

router.use(authMiddleware);

router.get("/:householdId", requireHouseholdMember, getExpenses);
router.post("/:householdId", requireHouseholdMember, addExpense);

export default router;
