import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";

import {
  createHousehold,
  setSelectedHousehold,
} from "../redux/slices/householdSlice";

function HouseholdSetup() {
  const dispatch = useDispatch();

  const { households, loading, error } = useSelector(
    (state) => state.household,
  );

  const [name, setName] = useState("");
  const [creating, setCreating] = useState(false);

  const handleCreate = async (event) => {
    event.preventDefault();
    if (name.trim().length < 2) return;

    setCreating(true);

    try {
      await dispatch(createHousehold({ name: name.trim() })).unwrap();
    } catch {
      // Redux stores the error.
    } finally {
      setCreating(false);
    }
  };

  return (
    <main className="dashboard household-page">
      <h1>My Household 🏡</h1>
      <p>Select an existing household or create a new one.</p>

      {loading && <p>Loading households...</p>}

      {households.map((household) => (
        <button
          className="household-option"
          key={household.id}
          onClick={() => dispatch(setSelectedHousehold(household.id))}
        >
          🏡 {household.name}
          <span>Select household →</span>
        </button>
      ))}

      <section className="add-expense-card">
        <h2>Create New Household</h2>

        <form className="add-expense-form" onSubmit={handleCreate}>
          <div className="expense-form-group">
            <label htmlFor="household-name">Household name</label>
            <input
              id="household-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="e.g. Rajput Family"
              minLength={2}
              maxLength={80}
              required
            />
          </div>

          {error && <p className="form-error">{error}</p>}

          <button className="save-expense-button" disabled={creating}>
            {creating ? "Creating..." : "Create Household"}
          </button>
        </form>
      </section>
    </main>
  );
}

export default HouseholdSetup;
