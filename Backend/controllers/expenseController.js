import Expense from "../models/Expense.js";
import Vehicle from "../models/Vehicle.js";

const serializeExpense = (expense) => ({
  id: expense._id.toString(),
  household_id: expense.household.toString(),
  created_by: expense.createdBy.toString(),
  vehicle_id: expense.vehicle ? expense.vehicle.toString() : null,
  amount: expense.amount,
  category: expense.category,
  date: expense.date,
  note: expense.note,
  type: expense.type,
});

export const getExpenses = async (req, res) => {
  const filter = { household: req.params.householdId };

  if (req.query.type) filter.type = req.query.type;

  const expenses = await Expense.find(filter).sort({
    date: -1,
    createdAt: -1,
  });

  res.json(expenses.map(serializeExpense));
};

export const addExpense = async (req, res) => {
  const { amount, category, date, note, type, vehicle_id } = req.body;

  const numericAmount = Number(amount);

  if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
    return res.status(400).json({ error: "Enter a valid expense amount." });
  }

  if (!category?.trim() || !date || !["home", "vehicle"].includes(type)) {
    return res.status(400).json({ error: "Invalid expense details." });
  }

  let vehicle = null;

  if (type === "vehicle") {
    if (!vehicle_id) {
      return res.status(400).json({ error: "Select a vehicle." });
    }

    vehicle = await Vehicle.findOne({
      _id: vehicle_id,
      household: req.params.householdId,
    });

    if (!vehicle) {
      return res.status(404).json({ error: "Vehicle not found." });
    }
  }

  const expense = await Expense.create({
    household: req.params.householdId,
    createdBy: req.user._id,
    vehicle: vehicle?._id || null,
    amount: numericAmount,
    category: category.trim(),
    date,
    note: note?.trim() || null,
    type,
  });

  res.status(201).json(serializeExpense(expense));
};
