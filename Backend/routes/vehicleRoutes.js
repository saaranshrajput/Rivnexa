import express from "express";
import authMiddleware from "../middleware/authMiddleware.js";
import { requireHouseholdMember } from "../controllers/householdController.js";
import {
  getVehicles,
  addVehicle,
  updateVehicle,
  deleteVehicle,
  addFuelEntry,
  addMaintenanceRecord,
  addVehicleDocument,
} from "../controllers/vehicleController.js";

const router = express.Router();

router.use(authMiddleware);

router.get("/:householdId", requireHouseholdMember, getVehicles);
router.post("/:householdId", requireHouseholdMember, addVehicle);
router.post(
  "/:householdId/:vehicleId/fuel",
  requireHouseholdMember,
  addFuelEntry,
);
router.post(
  "/:householdId/:vehicleId/maintenance",
  requireHouseholdMember,
  addMaintenanceRecord,
);
router.post(
  "/:householdId/:vehicleId/documents",
  requireHouseholdMember,
  addVehicleDocument,
);
router.put("/:householdId/:vehicleId", requireHouseholdMember, updateVehicle);
router.delete(
  "/:householdId/:vehicleId",
  requireHouseholdMember,
  deleteVehicle,
);

export default router;
