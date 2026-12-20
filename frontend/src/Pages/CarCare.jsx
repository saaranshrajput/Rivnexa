import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import VehicleCard from "../components/VehicleCard";

function CarCare() {
  const householdId = useSelector((state) => state.household.selectedHousehold);

  const navigate = useNavigate();

  return (
    <main className="dashboard car-care-page">
      <h1>Car Care 🚗</h1>
      <p>Manage your vehicle in one place.</p>

      <button
        onClick={() => navigate("/vehicle-expense-history")}
        style={{
          background: "#176b45",
          color: "white",
          border: "none",
          borderRadius: "10px",
          padding: "12px 18px",
          cursor: "pointer",
          marginBottom: "20px",
        }}
      >
        View Vehicle Expense History →
      </button>

      <VehicleCard householdId={householdId} />
    </main>
  );
}

export default CarCare;
