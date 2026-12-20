import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";

import {
  fetchVehicles,
  addVehicle,
  editVehicle,
  removeVehicle,
  addFuelEntry,
  addMaintenanceRecord,
  addVehicleDocument,
} from "../redux/slices/vehicleSlice";

import { fetchExpenses } from "../redux/slices/expenseSlice";

const emptyForm = {
  vehicle_name: "",
  make: "",
  model: "",
  variant: "",
  registration_number: "",
  manufacture_year: "",
  fuel_type: "",
  transmission: "",
};

function getDocumentStatus(expiryDate) {
  const daysLeft = Math.ceil(
    (new Date(`${expiryDate}T00:00:00`).getTime() - new Date().setHours(0, 0, 0, 0)) /
      (1000 * 60 * 60 * 24),
  );
  if (daysLeft < 0) return "Expired";
  if (daysLeft <= 30) return `Due in ${daysLeft} days`;
  return "Valid";
}

function VehicleCard({ householdId }) {
  const dispatch = useDispatch();

  const { vehicles, loading, error } = useSelector((state) => state.vehicle);
  const { expenses } = useSelector((state) => state.expense);

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const [fuelForm, setFuelForm] = useState({
    date: new Date().toISOString().slice(0, 10),
    odometer: "",
    litres: "",
    pricePerLitre: "",
    fullTank: true,
    drivingType: "mixed",
  });
  const [maintenanceForm, setMaintenanceForm] = useState({
    category: "Service",
    date: new Date().toISOString().slice(0, 10),
    odometer: "",
    cost: "",
    note: "",
    nextDueDate: "",
    nextDueOdometer: "",
  });
  const [documentForm, setDocumentForm] = useState({
    type: "Insurance",
    expiryDate: "",
  });

  useEffect(() => {
    if (householdId) {
      dispatch(fetchVehicles(householdId));
      dispatch(fetchExpenses(householdId));
    }
  }, [dispatch, householdId]);

  const handleFuelSave = async (event, vehicle) => {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    try {
      await dispatch(
        addFuelEntry({
          householdId,
          vehicleId: vehicle.id,
          data: {
            ...fuelForm,
            odometer: Number(fuelForm.odometer),
            litres: Number(fuelForm.litres),
            pricePerLitre: Number(fuelForm.pricePerLitre),
          },
        }),
      ).unwrap();
      setMessage("Fuel entry saved. Mileage is calculated from full-tank entries.");
      setFuelForm({ ...fuelForm, odometer: "", litres: "", pricePerLitre: "" });
      dispatch(fetchExpenses(householdId));
    } catch (err) {
      setMessage(err || "Could not save fuel entry.");
    } finally {
      setSaving(false);
    }
  };

  const handleMaintenanceSave = async (event, vehicle) => {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    try {
      await dispatch(
        addMaintenanceRecord({
          householdId,
          vehicleId: vehicle.id,
          data: {
            ...maintenanceForm,
            odometer: maintenanceForm.odometer ? Number(maintenanceForm.odometer) : null,
            cost: Number(maintenanceForm.cost || 0),
            nextDueOdometer: maintenanceForm.nextDueOdometer
              ? Number(maintenanceForm.nextDueOdometer)
              : null,
          },
        }),
      ).unwrap();
      setMessage("Maintenance record saved.");
      setMaintenanceForm({ ...maintenanceForm, odometer: "", cost: "", note: "", nextDueDate: "", nextDueOdometer: "" });
      dispatch(fetchExpenses(householdId));
    } catch (err) {
      setMessage(err || "Could not save maintenance record.");
    } finally {
      setSaving(false);
    }
  };

  const handleDocumentSave = async (event, vehicle) => {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    try {
      await dispatch(
        addVehicleDocument({
          householdId,
          vehicleId: vehicle.id,
          data: documentForm,
        }),
      ).unwrap();
      setMessage("Document reminder saved.");
      setDocumentForm({ ...documentForm, expiryDate: "" });
    } catch (err) {
      setMessage(err || "Could not save document reminder.");
    } finally {
      setSaving(false);
    }
  };

  const openAdd = () => {
    setEditingId(null);
    setForm(emptyForm);
    setFormOpen(true);
    setMessage("");
  };

  const openEdit = (vehicle) => {
    setEditingId(vehicle.id);
    setForm({
      vehicle_name: vehicle.vehicle_name || "",
      make: vehicle.make || "",
      model: vehicle.model || "",
      variant: vehicle.variant || "",
      registration_number: vehicle.registration_number || "",
      manufacture_year: vehicle.manufacture_year?.toString() || "",
      fuel_type: vehicle.fuel_type || "",
      transmission: vehicle.transmission || "",
    });
    setFormOpen(true);
    setMessage("");
  };

  const handleSave = async (event) => {
    event.preventDefault();
    setSaving(true);
    setMessage("");

    const data = {
      ...form,
      manufacture_year: form.manufacture_year
        ? Number(form.manufacture_year)
        : null,
      variant: form.variant || null,
      registration_number: form.registration_number || null,
      fuel_type: form.fuel_type || null,
      transmission: form.transmission || null,
    };

    try {
      if (editingId) {
        await dispatch(
          editVehicle({
            householdId,
            vehicleId: editingId,
            data,
          }),
        ).unwrap();

        setMessage("Vehicle updated successfully.");
      } else {
        await dispatch(addVehicle({ householdId, data })).unwrap();
        setMessage("Vehicle added successfully.");
      }

      setFormOpen(false);
      setForm(emptyForm);
      setEditingId(null);
    } catch (err) {
      setMessage(err || "Could not save vehicle.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (vehicle) => {
    if (
      !window.confirm(
        `Delete ${vehicle.vehicle_name}? Vehicles with linked expenses cannot be deleted.`,
      )
    ) {
      return;
    }

    try {
      await dispatch(
        removeVehicle({ householdId, vehicleId: vehicle.id }),
      ).unwrap();

      setMessage("Vehicle deleted successfully.");
    } catch (err) {
      setMessage(err || "Could not delete vehicle.");
    }
  };

  return (
    <section className="vehicle-manager">
      <div className="vehicle-manager-heading">
        <div>
          <p className="vehicle-label">YOUR GARAGE</p>
          <h2>My Vehicles</h2>
          <p>Keep your vehicle details together.</p>
        </div>

        <button className="vehicle-primary-button" onClick={openAdd}>
          + Add vehicle
        </button>
      </div>

      {message && <p className="vehicle-notice">{message}</p>}
      {error && <p className="vehicle-error">{error}</p>}

      {formOpen && (
        <form className="vehicle-form" onSubmit={handleSave}>
          <div className="vehicle-form-heading">
            <h3>{editingId ? "Edit vehicle" : "Add a vehicle"}</h3>
            <button
              className="vehicle-text-button"
              type="button"
              onClick={() => setFormOpen(false)}
            >
              Cancel
            </button>
          </div>

          <div className="vehicle-form-grid">
            <label>
              Vehicle name *
              <input
                placeholder="e.g. Family Car"
                value={form.vehicle_name}
                onChange={(e) =>
                  setForm({ ...form, vehicle_name: e.target.value })
                }
                required
              />
              <small>Example: My Daily Car</small>
            </label>

            <label>
              Make *
              <input
                placeholder="e.g. Hyundai"
                value={form.make}
                onChange={(e) => setForm({ ...form, make: e.target.value })}
                required
              />
              <small>Example: Tata, Honda, Maruti Suzuki</small>
            </label>

            <label>
              Model *
              <input
                placeholder="e.g. Creta"
                value={form.model}
                onChange={(e) => setForm({ ...form, model: e.target.value })}
                required
              />
              <small>Example: Venue, Swift, City</small>
            </label>

            <label>
              Variant
              <input
                placeholder="e.g. SX(O) Petrol"
                value={form.variant}
                onChange={(e) => setForm({ ...form, variant: e.target.value })}
              />
              <small>Example: VXi, ZX, Sportz</small>
            </label>

            <label>
              Registration number
              <input
                placeholder="e.g. DL 8C AB 1234"
                value={form.registration_number}
                onChange={(e) =>
                  setForm({
                    ...form,
                    registration_number: e.target.value.toUpperCase(),
                  })
                }
              />
              <small>Example: DL01AB1234</small>
            </label>

            <label>
              Manufacture year
              <input
                type="number"
                min="1886"
                max={new Date().getFullYear() + 1}
                placeholder="e.g. 2024"
                value={form.manufacture_year}
                onChange={(e) =>
                  setForm({ ...form, manufacture_year: e.target.value })
                }
              />
              <small>Example: 2022, 2023, 2024</small>
            </label>

            <label>
              Fuel type
              <select
                value={form.fuel_type}
                onChange={(e) =>
                  setForm({ ...form, fuel_type: e.target.value })
                }
              >
                <option value="">Select fuel type</option>
                {[
                  "petrol",
                  "diesel",
                  "cng",
                  "lpg",
                  "electric",
                  "hybrid",
                  "other",
                ].map((item) => (
                  <option key={item} value={item}>
                    {item.toUpperCase()}
                  </option>
                ))}
              </select>
              <small>Example: Petrol, Diesel, CNG, Electric</small>
            </label>

            <label>
              Transmission
              <select
                value={form.transmission}
                onChange={(e) =>
                  setForm({ ...form, transmission: e.target.value })
                }
              >
                <option value="">Select transmission</option>
                {["manual", "automatic", "amt", "cvt", "dct", "other"].map(
                  (item) => (
                    <option key={item} value={item}>
                      {item.toUpperCase()}
                    </option>
                  ),
                )}
              </select>
              <small>Example: Manual, Automatic, CVT</small>
            </label>
          </div>

          <button
            className="vehicle-primary-button vehicle-save-button"
            disabled={saving}
          >
            {saving ? "Saving..." : editingId ? "Save changes" : "Save vehicle"}
          </button>
        </form>
      )}

      {loading ? (
        <p className="vehicle-empty-state">Loading your vehicles...</p>
      ) : vehicles.length === 0 ? (
        <div className="vehicle-empty-state">
          <span>🚗</span>
          <strong>No vehicles added yet</strong>
          <p>Add your first vehicle to manage its details and expenses.</p>
          <button className="vehicle-primary-button" onClick={openAdd}>
            Add your first vehicle
          </button>
        </div>
      ) : (
        <div className="vehicle-list">
          {vehicles.map((vehicle) => {
            const vehicleExpenses = expenses.filter(
              (expense) => expense.type === "vehicle" && expense.vehicle_id === vehicle.id,
            );
            const month = new Date().toISOString().slice(0, 7);
            const monthlyExpenses = vehicleExpenses.filter((expense) =>
              expense.date?.startsWith(month),
            );
            const monthlyFuel = monthlyExpenses
              .filter((expense) => expense.category.toLowerCase() === "fuel")
              .reduce((total, expense) => total + Number(expense.amount), 0);
            const monthlyMaintenance = monthlyExpenses
              .filter((expense) => expense.category.toLowerCase() !== "fuel")
              .reduce((total, expense) => total + Number(expense.amount), 0);
            const totalCost = vehicleExpenses.reduce(
              (total, expense) => total + Number(expense.amount),
              0,
            );

            return (
            <article className="vehicle-card" key={vehicle.id}>
              <div className="vehicle-card-header">
                <div>
                  <p className="vehicle-label">MY VEHICLE</p>
                  <h3>{vehicle.vehicle_name}</h3>
                  <p>
                    {[vehicle.make, vehicle.model, vehicle.variant]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
                <span className="vehicle-card-icon">🚗</span>
              </div>

              <div className="vehicle-details">
                <div>
                  <span>Registration</span>
                  <strong>{vehicle.registration_number || "Not added"}</strong>
                </div>
                <div>
                  <span>Year</span>
                  <strong>{vehicle.manufacture_year || "Not added"}</strong>
                </div>
                <div>
                  <span>Fuel</span>
                  <strong>{vehicle.fuel_type || "Not added"}</strong>
                </div>
                <div>
                  <span>Transmission</span>
                  <strong>{vehicle.transmission || "Not added"}</strong>
                </div>
              </div>

              <section className="vehicle-analytics">
                <div className="vehicle-analytics-heading">
                  <div>
                    <p className="vehicle-label">RUNNING COSTS</p>
                    <h4>This month</h4>
                  </div>
                  <strong>₹{(monthlyFuel + monthlyMaintenance).toLocaleString("en-IN")}</strong>
                </div>
                <div className="vehicle-analytics-grid">
                  <div><span>Fuel</span><strong>₹{monthlyFuel.toLocaleString("en-IN")}</strong></div>
                  <div><span>Service & repairs</span><strong>₹{monthlyMaintenance.toLocaleString("en-IN")}</strong></div>
                  <div><span>Total recorded</span><strong>₹{totalCost.toLocaleString("en-IN")}</strong></div>
                  <div><span>Fuel cost / km</span><strong>{vehicle.average_fuel_cost_per_km == null ? "—" : `₹${vehicle.average_fuel_cost_per_km.toFixed(2)}`}</strong></div>
                </div>
                <div className="vehicle-mileage-grid">
                  <div><span>Average mileage</span><strong>{vehicle.average_mileage == null ? "Add two full-tank entries" : `${vehicle.average_mileage.toFixed(1)} km/L`}</strong></div>
                  <div><span>City average</span><strong>{vehicle.city_mileage == null ? "—" : `${vehicle.city_mileage.toFixed(1)} km/L`}</strong></div>
                  <div><span>Highway average</span><strong>{vehicle.highway_mileage == null ? "—" : `${vehicle.highway_mileage.toFixed(1)} km/L`}</strong></div>
                </div>
                <div className="vehicle-mileage-chart">
                  <h4>Monthly distance</h4>
                  {(vehicle.monthly_mileage || []).length === 0 ? (
                    <p>Add more odometer entries to see monthly distance.</p>
                  ) : (
                    <div className="mileage-bars">
                      {vehicle.monthly_mileage.map((item) => {
                        const highest = Math.max(...vehicle.monthly_mileage.map((monthItem) => monthItem.distance));
                        const height = Math.max(12, (item.distance / highest) * 100);
                        return (
                          <div className="mileage-bar-column" key={item.month}>
                            <strong>{item.distance.toLocaleString("en-IN")} km</strong>
                            <div className="mileage-bar-track"><span style={{ height: `${height}%` }} /></div>
                            <small>{item.month}</small>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </section>

              <div className="vehicle-tools">
                <details className="vehicle-tool">
                  <summary>Fuel tracking</summary>
                  <p className="vehicle-form-help">Use the odometer shown on your dashboard. For accurate mileage, mark each fill as full tank and add the next full-tank fill too. Example: 12,450 km, 35 L, ₹95/L.</p>
                  <form className="vehicle-form vehicle-tool-form" onSubmit={(event) => handleFuelSave(event, vehicle)}>
                    <label>Date<input type="date" value={fuelForm.date} onChange={(event) => setFuelForm({ ...fuelForm, date: event.target.value })} required /><small>Choose the day you filled fuel.</small></label>
                    <label>Odometer (km)<input type="number" min="0" placeholder="Example: 12450" value={fuelForm.odometer} onChange={(event) => setFuelForm({ ...fuelForm, odometer: event.target.value })} required /><small>Enter the vehicle's current total km reading.</small></label>
                    <label>Fuel filled (litres)<input type="number" min="0.01" step="0.01" placeholder="Example: 35" value={fuelForm.litres} onChange={(event) => setFuelForm({ ...fuelForm, litres: event.target.value })} required /><small>Use the litres printed on the fuel bill.</small></label>
                    <label>Price per litre (₹)<input type="number" min="0" step="0.01" placeholder="Example: 95.00" value={fuelForm.pricePerLitre} onChange={(event) => setFuelForm({ ...fuelForm, pricePerLitre: event.target.value })} required /><small>Enter the rate per litre, not the total bill.</small></label>
                    <label>Driving type<select value={fuelForm.drivingType} onChange={(event) => setFuelForm({ ...fuelForm, drivingType: event.target.value })}><option value="mixed">Mixed</option><option value="city">City</option><option value="highway">Highway</option></select><small>Used to group mileage averages.</small></label>
                    <label className="vehicle-checkbox"><input type="checkbox" checked={fuelForm.fullTank} onChange={(event) => setFuelForm({ ...fuelForm, fullTank: event.target.checked })} /> Full tank<small>Leave unchecked for a partial fill.</small></label>
                    <button className="vehicle-primary-button" disabled={saving}>{saving ? "Saving..." : "Save fuel entry"}</button>
                  </form>
                  <div className="vehicle-record-list">
                    {(vehicle.fuel_entries || []).slice().reverse().map((entry) => (
                      <div className="vehicle-record-row" key={entry._id || `${entry.date}-${entry.odometer}`}>
                        <span>{entry.date} · {entry.odometer.toLocaleString("en-IN")} km · {entry.litres} L</span>
                        <strong>{entry.mileage ? `${entry.mileage.toFixed(1)} km/L` : `₹${(entry.litres * entry.pricePerLitre).toLocaleString("en-IN")}`}</strong>
                      </div>
                    ))}
                  </div>
                </details>

                <details className="vehicle-tool">
                  <summary>Service & maintenance</summary>
                  <p className="vehicle-form-help">Example: Oil change on 2026-12-20 at 15,000 km; next service at 20,000 km or 2027-06-20.</p>
                  <form className="vehicle-form vehicle-tool-form" onSubmit={(event) => handleMaintenanceSave(event, vehicle)}>
                    <label>Service type<select value={maintenanceForm.category} onChange={(event) => setMaintenanceForm({ ...maintenanceForm, category: event.target.value })}>{["Service", "Oil change", "Tyre replacement", "Repair", "Insurance", "Other"].map((item) => <option key={item}>{item}</option>)}</select><small>Choose what was done.</small></label>
                    <label>Date<input type="date" value={maintenanceForm.date} onChange={(event) => setMaintenanceForm({ ...maintenanceForm, date: event.target.value })} required /><small>Date on the service bill.</small></label>
                    <label>Odometer (km)<input type="number" min="0" placeholder="Example: 15000" value={maintenanceForm.odometer} onChange={(event) => setMaintenanceForm({ ...maintenanceForm, odometer: event.target.value })} /><small>Vehicle reading when service happened.</small></label>
                    <label>Cost (₹)<input type="number" min="0" step="0.01" placeholder="Example: 3200" value={maintenanceForm.cost} onChange={(event) => setMaintenanceForm({ ...maintenanceForm, cost: event.target.value })} /><small>Enter 0 if you only want a reminder.</small></label>
                    <label>Notes<input placeholder="Example: Engine oil and filter changed" value={maintenanceForm.note} onChange={(event) => setMaintenanceForm({ ...maintenanceForm, note: event.target.value })} /></label>
                    <label>Next service date<input type="date" value={maintenanceForm.nextDueDate} onChange={(event) => setMaintenanceForm({ ...maintenanceForm, nextDueDate: event.target.value })} /><small>Optional date from your service advice.</small></label>
                    <label>Next service at (km)<input type="number" min="0" placeholder="Example: 20000" value={maintenanceForm.nextDueOdometer} onChange={(event) => setMaintenanceForm({ ...maintenanceForm, nextDueOdometer: event.target.value })} /><small>Optional odometer reminder.</small></label>
                    <button className="vehicle-primary-button" disabled={saving}>{saving ? "Saving..." : "Save maintenance"}</button>
                  </form>
                  <div className="vehicle-record-list">
                    {(vehicle.maintenance_records || []).slice().reverse().map((record) => <div className="vehicle-record-row" key={record._id}><span>{record.category} · {record.date}{record.odometer != null ? ` · ${record.odometer.toLocaleString("en-IN")} km` : ""}{record.nextDueDate ? ` · Due ${record.nextDueDate}` : ""}{record.nextDueOdometer != null ? ` / ${record.nextDueOdometer.toLocaleString("en-IN")} km` : ""}</span><strong>{record.cost ? `₹${Number(record.cost).toLocaleString("en-IN")}` : "Logged"}</strong></div>)}
                  </div>
                </details>

                <details className="vehicle-tool">
                  <summary>Document expiry reminders</summary>
                  <p className="vehicle-form-help">Example: choose Insurance and enter the expiry date printed on the policy. Add another reminder for PUC when needed.</p>
                  <form className="vehicle-form vehicle-tool-form" onSubmit={(event) => handleDocumentSave(event, vehicle)}>
                    <label>Document<select value={documentForm.type} onChange={(event) => setDocumentForm({ ...documentForm, type: event.target.value })}>{["Insurance", "PUC", "Registration", "Driving licence", "Other"].map((item) => <option key={item}>{item}</option>)}</select><small>Choose the document you want to track.</small></label>
                    <label>Expiry date<input type="date" value={documentForm.expiryDate} onChange={(event) => setDocumentForm({ ...documentForm, expiryDate: event.target.value })} required /><small>Copy the valid-until date from the document.</small></label>
                    <button className="vehicle-primary-button" disabled={saving}>{saving ? "Saving..." : "Add reminder"}</button>
                  </form>
                  <div className="vehicle-record-list">
                    {(vehicle.documents || []).slice().reverse().map((document) => <div className="vehicle-record-row" key={document._id}><span>{document.type} · {document.expiryDate}</span><strong className={getDocumentStatus(document.expiryDate) === "Expired" ? "document-expired" : "document-valid"}>{getDocumentStatus(document.expiryDate)}</strong></div>)}
                  </div>
                </details>
              </div>

              {/* Vehicle Expense History */}
              <div className="vehicle-history">
                <h4>Expense History</h4>

                {vehicleExpenses.length === 0 ? (
                  <p className="vehicle-empty-history">
                    No expenses recorded for this vehicle.
                  </p>
                ) : (
                  vehicleExpenses
                    .sort((a, b) => b.date.localeCompare(a.date))
                    .map((expense) => (
                      <div className="vehicle-history-item" key={expense.id}>
                        <div>
                          <strong>{expense.category}</strong>
                          <small>{expense.date}</small>
                          {expense.note && <small>{expense.note}</small>}
                        </div>

                        <strong>
                          ₹{Number(expense.amount).toLocaleString("en-IN")}
                        </strong>
                      </div>
                    ))
                )}
              </div>

              <div className="vehicle-card-actions">
                <button
                  className="vehicle-text-button"
                  onClick={() => openEdit(vehicle)}
                >
                  Edit
                </button>

                <button
                  className="vehicle-delete-button"
                  onClick={() => handleDelete(vehicle)}
                >
                  Delete
                </button>
              </div>
            </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default VehicleCard;
