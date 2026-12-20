import Vehicle from "../models/Vehicle.js";
import Expense from "../models/Expense.js";
import { requireHouseholdMember } from "./householdController.js";

const serializeVehicle = (vehicle) => ({
  id: vehicle._id.toString(),
  household_id: vehicle.household.toString(),
  created_by: vehicle.createdBy.toString(),
  vehicle_name: vehicle.vehicle_name,
  make: vehicle.make,
  model: vehicle.model,
  variant: vehicle.variant,
  registration_number: vehicle.registration_number,
  manufacture_year: vehicle.manufacture_year,
  fuel_type: vehicle.fuel_type,
  transmission: vehicle.transmission,
  photo_path: vehicle.photo_path,
  fuel_entries: vehicle.fuelEntries || [],
  maintenance_records: vehicle.maintenanceRecords || [],
  documents: vehicle.documents || [],
  average_mileage: average(
    (vehicle.fuelEntries || []).map((entry) => entry.mileage),
  ),
  average_fuel_cost_per_km: average(
    (vehicle.fuelEntries || []).map((entry) => entry.costPerKm),
  ),
  city_mileage: average(
    (vehicle.fuelEntries || [])
      .filter((entry) => entry.drivingType === "city")
      .map((entry) => entry.mileage),
  ),
  highway_mileage: average(
    (vehicle.fuelEntries || [])
      .filter((entry) => entry.drivingType === "highway")
      .map((entry) => entry.mileage),
  ),
  monthly_mileage: getMonthlyMileage(vehicle.fuelEntries || []),
});

function average(values) {
  const numbers = values.filter((value) => Number.isFinite(value));
  if (numbers.length === 0) return null;
  return numbers.reduce((total, value) => total + value, 0) / numbers.length;
}

function getMonthlyMileage(entries) {
  const totals = {};
  for (let index = 1; index < entries.length; index += 1) {
    const current = entries[index];
    const previous = entries[index - 1];
    const month = current.date?.slice(0, 7);
    const distance = current.odometer - previous.odometer;
    if (month && distance > 0) totals[month] = (totals[month] || 0) + distance;
  }

  return Object.entries(totals)
    .sort(([first], [second]) => first.localeCompare(second))
    .slice(-6)
    .map(([month, distance]) => ({ month, distance }));
}

export const getVehicles = async (req, res) => {
  const vehicles = await Vehicle.find({
    household: req.params.householdId,
  }).sort({ createdAt: -1 });

  res.json(vehicles.map(serializeVehicle));
};

export const addVehicle = async (req, res) => {
  const {
    vehicle_name,
    make,
    model,
    variant,
    registration_number,
    manufacture_year,
    fuel_type,
    transmission,
  } = req.body;

  if (!vehicle_name?.trim() || !make?.trim() || !model?.trim()) {
    return res.status(400).json({
      error: "Vehicle name, make and model are required.",
    });
  }

  const year = manufacture_year ? Number(manufacture_year) : null;

  if (
    year !== null &&
    (!Number.isInteger(year) ||
      year < 1886 ||
      year > new Date().getFullYear() + 1)
  ) {
    return res.status(400).json({ error: "Invalid manufacture year." });
  }

  const vehicle = await Vehicle.create({
    household: req.params.householdId,
    createdBy: req.user._id,
    vehicle_name: vehicle_name.trim(),
    make: make.trim(),
    model: model.trim(),
    variant: variant || null,
    registration_number: registration_number || null,
    manufacture_year: year,
    fuel_type: fuel_type || null,
    transmission: transmission || null,
  });

  res.status(201).json(serializeVehicle(vehicle));
};

export const updateVehicle = async (req, res) => {
  const vehicle = await Vehicle.findOne({
    _id: req.params.vehicleId,
    household: req.params.householdId,
  });

  if (!vehicle) {
    return res.status(404).json({ error: "Vehicle not found." });
  }

  const allowed = [
    "vehicle_name",
    "make",
    "model",
    "variant",
    "registration_number",
    "manufacture_year",
    "fuel_type",
    "transmission",
  ];

  for (const key of allowed) {
    if (Object.hasOwn(req.body, key)) {
      vehicle[key] = req.body[key] === "" ? null : req.body[key];
    }
  }

  await vehicle.save();
  res.json(serializeVehicle(vehicle));
};

export const addFuelEntry = async (req, res) => {
  const { date, odometer, litres, pricePerLitre, fullTank, drivingType } = req.body;
  const reading = Number(odometer);
  const quantity = Number(litres);
  const price = Number(pricePerLitre);

  if (!date || !Number.isFinite(reading) || reading < 0 ||
      !Number.isFinite(quantity) || quantity <= 0 ||
      !Number.isFinite(price) || price < 0) {
    return res.status(400).json({ error: "Enter valid fuel details." });
  }

  const vehicle = await Vehicle.findOne({
    _id: req.params.vehicleId,
    household: req.params.householdId,
  });
  if (!vehicle) return res.status(404).json({ error: "Vehicle not found." });

  const entries = vehicle.fuelEntries;
  const latest = entries[entries.length - 1];
  if (latest && reading < latest.odometer) {
    return res.status(400).json({ error: "Odometer must not go backwards." });
  }

  const entry = {
    date,
    odometer: reading,
    litres: quantity,
    pricePerLitre: price,
    fullTank: Boolean(fullTank),
    drivingType: ["city", "highway", "mixed"].includes(drivingType)
      ? drivingType
      : "mixed",
  };
  entries.push(entry);
  const savedEntry = entries[entries.length - 1];

  if (entry.fullTank) {
    let previousFullTankIndex = -1;
    for (let index = entries.length - 2; index >= 0; index -= 1) {
      if (entries[index].fullTank) {
        previousFullTankIndex = index;
        break;
      }
    }

    if (previousFullTankIndex >= 0) {
      const previousFullTank = entries[previousFullTankIndex];
      const distance = reading - previousFullTank.odometer;
      const fuelUsed = entries
        .slice(previousFullTankIndex + 1)
        .reduce((total, item) => total + item.litres, 0);
      if (distance > 0 && fuelUsed > 0) {
        savedEntry.mileage = distance / fuelUsed;
        savedEntry.costPerKm = entries
          .slice(previousFullTankIndex + 1)
          .reduce((total, item) => total + item.litres * item.pricePerLitre, 0) / distance;
      }
    }
  }

  await vehicle.save();
  await Expense.create({
    household: vehicle.household,
    createdBy: req.user._id,
    vehicle: vehicle._id,
    amount: quantity * price,
    category: "Fuel",
    date,
    note: `${quantity} L at ₹${price}/L${entry.fullTank ? " (full tank)" : ""}`,
    type: "vehicle",
  });

  res.status(201).json(serializeVehicle(vehicle));
};

export const addMaintenanceRecord = async (req, res) => {
  const { category, date, odometer, cost, note, nextDueDate, nextDueOdometer } = req.body;
  const amount = Number(cost || 0);
  const reading = odometer === "" || odometer == null ? null : Number(odometer);
  const nextReading = nextDueOdometer === "" || nextDueOdometer == null
    ? null
    : Number(nextDueOdometer);

  if (!category?.trim() || !date || !Number.isFinite(amount) || amount < 0 ||
      (reading !== null && (!Number.isFinite(reading) || reading < 0)) ||
      (nextReading !== null && (!Number.isFinite(nextReading) || nextReading < 0))) {
    return res.status(400).json({ error: "Enter valid maintenance details." });
  }

  const vehicle = await Vehicle.findOne({
    _id: req.params.vehicleId,
    household: req.params.householdId,
  });
  if (!vehicle) return res.status(404).json({ error: "Vehicle not found." });

  vehicle.maintenanceRecords.push({
    category: category.trim(),
    date,
    odometer: reading,
    cost: amount,
    note: note?.trim() || "",
    nextDueDate: nextDueDate || "",
    nextDueOdometer: nextReading,
  });
  await vehicle.save();

  if (amount > 0) {
    await Expense.create({
      household: vehicle.household,
      createdBy: req.user._id,
      vehicle: vehicle._id,
      amount,
      category: category.trim(),
      date,
      note: note?.trim() || null,
      type: "vehicle",
    });
  }

  res.status(201).json(serializeVehicle(vehicle));
};

export const addVehicleDocument = async (req, res) => {
  const { type, expiryDate } = req.body;
  if (!type?.trim() || !expiryDate) {
    return res.status(400).json({ error: "Document type and expiry date are required." });
  }

  const vehicle = await Vehicle.findOne({
    _id: req.params.vehicleId,
    household: req.params.householdId,
  });
  if (!vehicle) return res.status(404).json({ error: "Vehicle not found." });

  vehicle.documents.push({ type: type.trim(), expiryDate });
  await vehicle.save();
  res.status(201).json(serializeVehicle(vehicle));
};

export const deleteVehicle = async (req, res) => {
  const vehicle = await Vehicle.findOne({
    _id: req.params.vehicleId,
    household: req.params.householdId,
  });

  if (!vehicle) {
    return res.status(404).json({ error: "Vehicle not found." });
  }

  const linkedExpenses = await Expense.exists({ vehicle: vehicle._id });

  if (linkedExpenses) {
    return res.status(409).json({
      error: "This vehicle has linked expenses and cannot be deleted.",
    });
  }

  await vehicle.deleteOne();
  res.status(204).end();
};
