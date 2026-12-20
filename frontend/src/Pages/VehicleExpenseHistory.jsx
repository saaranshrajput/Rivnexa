import { useMemo } from "react";
import { useSelector } from "react-redux";

function formatDate(date) {
  return new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export default function VehicleExpenseHistory() {
  const { expenses = [] } = useSelector((state) => state.expense);
  const { vehicles = [] } = useSelector((state) => state.vehicle);

  const vehicleExpenses = useMemo(
    () => expenses.filter((expense) => expense.type === "vehicle"),
    [expenses],
  );

  const groupedExpenses = useMemo(() => {
    const groups = {};

    vehicleExpenses.forEach((expense) => {
      const date = expense.date;
      if (!groups[date]) groups[date] = [];
      groups[date].push(expense);
    });

    return Object.entries(groups).sort(([a], [b]) => b.localeCompare(a));
  }, [vehicleExpenses]);

  const total = vehicleExpenses.reduce(
    (sum, expense) => sum + Number(expense.amount || 0),
    0,
  );

  const getVehicleName = (vehicleId) => {
    const vehicle = vehicles.find((item) => item.id === vehicleId);
    return vehicle?.vehicle_name || "Vehicle";
  };

  return (
    <main style={styles.page}>
      <button style={styles.back} onClick={() => window.history.back()}>
        ← Back
      </button>

      <h1 style={styles.heading}>Vehicle Expense History</h1>
      <p style={styles.subtitle}>Your complete vehicle expense record</p>

      <section style={styles.totalCard}>
        <p style={styles.totalLabel}>Total Vehicle Expenses</p>
        <h2 style={styles.total}>₹{total.toLocaleString("en-IN")}</h2>
        <p style={styles.count}>{vehicleExpenses.length} expenses recorded</p>
      </section>

      {groupedExpenses.length === 0 ? (
        <section style={styles.empty}>
          No vehicle expenses recorded yet.
        </section>
      ) : (
        groupedExpenses.map(([date, items]) => (
          <section key={date} style={styles.daySection}>
            <div style={styles.dayHeader}>
              <h3>{formatDate(date)}</h3>
              <strong>
                ₹
                {items
                  .reduce((sum, item) => sum + Number(item.amount || 0), 0)
                  .toLocaleString("en-IN")}
              </strong>
            </div>

            {items.map((expense) => (
              <article key={expense.id} style={styles.expense}>
                <div>
                  <strong>{expense.category}</strong>
                  <p style={styles.detail}>
                    {getVehicleName(expense.vehicle_id)}
                    {expense.note ? ` • ${expense.note}` : ""}
                  </p>
                </div>
                <strong>
                  ₹{Number(expense.amount).toLocaleString("en-IN")}
                </strong>
              </article>
            ))}
          </section>
        ))
      )}
    </main>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    background: "#f5f7f2",
    padding: "24px",
    color: "#183b2b",
    boxSizing: "border-box",
  },
  back: {
    border: "none",
    background: "transparent",
    color: "#176b45",
    fontSize: "15px",
    cursor: "pointer",
    padding: "8px 0",
  },
  heading: { marginBottom: "6px" },
  subtitle: { color: "#68766d", marginTop: 0 },
  totalCard: {
    background: "#183b2b",
    color: "white",
    padding: "22px",
    borderRadius: "18px",
    margin: "24px 0",
  },
  totalLabel: { margin: 0, opacity: 0.85 },
  total: { fontSize: "30px", margin: "10px 0" },
  count: { margin: 0, opacity: 0.8 },
  empty: {
    background: "white",
    padding: "28px",
    borderRadius: "16px",
    textAlign: "center",
  },
  daySection: {
    background: "white",
    padding: "16px",
    borderRadius: "16px",
    marginBottom: "16px",
  },
  dayHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "10px",
    borderBottom: "1px solid #e8ede7",
    paddingBottom: "12px",
  },
  expense: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "12px",
    padding: "14px 0",
    borderBottom: "1px solid #eef1ed",
  },
  detail: { color: "#68766d", fontSize: "13px", margin: "5px 0 0" },
};
