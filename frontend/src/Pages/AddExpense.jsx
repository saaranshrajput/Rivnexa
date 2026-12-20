import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";

import { fetchVehicles } from "../redux/slices/vehicleSlice";
import { addExpense } from "../redux/slices/expenseSlice";

function AddExpense() {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const householdId = useSelector((state) => state.household.selectedHousehold);

  const { vehicles, loading: loadingVehicles } = useSelector(
    (state) => state.vehicle,
  );

  const [type, setType] = useState("home");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("");
  const [date, setDate] = useState(new Date().toLocaleDateString("en-CA"));
  const [note, setNote] = useState("");
  const [vehicleId, setVehicleId] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (householdId) dispatch(fetchVehicles(householdId));
  }, [dispatch, householdId]);

  const categories =
    type === "home"
      ? ["Groceries", "Water", "Internet", "Maintenance", "Other"]
      : ["Fuel", "Service", "Repair", "Insurance", "Cleaning", "Other"];

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (type === "vehicle" && !vehicleId) {
      setError("Please select a vehicle.");
      return;
    }

    setSaving(true);

    try {
      await dispatch(
        addExpense({
          householdId,
          data: {
            amount: Number(amount),
            category,
            date,
            note: note.trim() || null,
            type,
            vehicle_id: type === "vehicle" ? vehicleId : null,
          },
        }),
      ).unwrap();

      navigate(type === "home" ? "/home" : "/car-care");
    } catch (err) {
      setError(err || "Could not save expense.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="dashboard add-expense-page">
      <header className="add-expense-header">
        <h1>Add expense</h1>
        <p>Track your household and vehicle spending.</p>
      </header>

      <section className="add-expense-card">
        <div className="add-expense-title">
          <span>{type === "home" ? "🏡" : "🚗"}</span>
          <div>
            <h2>{type === "home" ? "Home expense" : "Vehicle expense"}</h2>
            <p>Record a new expense.</p>
          </div>
        </div>

        <form className="add-expense-form" onSubmit={handleSubmit}>
          <div className="expense-form-group">
            <label>Expense type</label>
            <select
              value={type}
              onChange={(event) => {
                setType(event.target.value);
                setCategory("");
                setVehicleId("");
              }}
            >
              <option value="home">Home Expense</option>
              <option value="vehicle">Vehicle Expense</option>
            </select>
          </div>

          {type === "vehicle" && (
            <div className="expense-form-group">
              <label>Select vehicle</label>
              <select
                value={vehicleId}
                onChange={(event) => setVehicleId(event.target.value)}
                required
              >
                <option value="">
                  {loadingVehicles ? "Loading vehicles..." : "Select vehicle"}
                </option>
                {vehicles.map((vehicle) => (
                  <option key={vehicle.id} value={vehicle.id}>
                    {vehicle.vehicle_name} - {vehicle.make} {vehicle.model}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="expense-form-group">
            <label>Amount (₹)</label>
            <input
              type="number"
              min="0.01"
              step="0.01"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              placeholder="e.g. 500"
              required
            />
          </div>

          <div className="expense-form-group">
            <label>Category</label>
            <select
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              required
            >
              <option value="">Select a category</option>
              {categories.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>

          <div className="expense-form-group">
            <label>Date</label>
            <input
              type="date"
              value={date}
              onChange={(event) => setDate(event.target.value)}
              required
            />
          </div>

          <div className="expense-form-group">
            <label>Description (optional)</label>
            <input
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="What was this expense for?"
            />
          </div>

          {error && <p className="form-error">{error}</p>}

          <button className="save-expense-button" disabled={saving}>
            {saving ? "Saving..." : "Save Expense"}
          </button>
        </form>
      </section>
    </main>
  );
}

export default AddExpense;
