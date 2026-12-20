import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { fetchExpenses } from "../redux/slices/expenseSlice";

const money = (value) => `₹${Number(value || 0).toLocaleString("en-IN")}`;

function Home() {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const householdId = useSelector((state) => state.household.selectedHousehold);

  const { expenses, loading, error } = useSelector((state) => state.expense);

  useEffect(() => {
    if (householdId) dispatch(fetchExpenses(householdId));
  }, [dispatch, householdId]);

  const month = new Date().toLocaleDateString("en-CA").slice(0, 7);

  const homeExpenses = expenses.filter(
    (expense) => expense.type === "home" && expense.date?.startsWith(month),
  );

  const total = homeExpenses.reduce(
    (sum, expense) => sum + Number(expense.amount),
    0,
  );

  const categories = [
    { name: "Groceries", icon: "🛒" },
    { name: "Water", icon: "💧" },
    { name: "Internet", icon: "📶" },
    { name: "Maintenance", icon: "🧰" },
  ];

  return (
    <main className="dashboard home-page">
      <h1>My Home 🏡</h1>
      <p>Manage your home in one place.</p>

      <section className="home-expense-summary">
        <p className="summary-label">HOME EXPENSES - THIS MONTH</p>
        <h2>{loading ? "Loading..." : money(total)}</h2>
        <p>Your household spending will appear here.</p>
      </section>

      <section className="home-quick-actions">
        <h2>Quick Actions</h2>

        <div className="home-actions-grid">
          <button
            className="home-action-card"
            onClick={() => navigate("/add-expense")}
          >
            <span>💸</span>
            <strong>Add Expense</strong>
          </button>
          <button
            className="home-action-card"
            onClick={() => navigate("/home-expense-history")}
          >
            <span>📊</span>
            <strong>Expense History</strong>
          </button>
        </div>
      </section>

      <section className="home-expense-categories">
        <h2>Expense Categories</h2>

        {error && <p className="form-error">{error}</p>}

        {categories.map((category) => {
          const categoryTotal = homeExpenses
            .filter((expense) => expense.category === category.name)
            .reduce((sum, expense) => sum + Number(expense.amount), 0);

          return (
            <div className="home-category-card" key={category.name}>
              <span>
                {category.icon} {category.name}
              </span>
              <strong>{money(categoryTotal)}</strong>
            </div>
          );
        })}
      </section>
    </main>
  );
}

export default Home;
