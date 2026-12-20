
import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { fetchExpenses } from "../redux/slices/expenseSlice";

const money = (value) =>
  `₹${Number(value || 0).toLocaleString("en-IN")}`;

function HomeExpenseHistory() {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const householdId = useSelector(
    (state) => state.household.selectedHousehold
  );

  const { expenses, loading, error } = useSelector(
    (state) => state.expense
  );

  const [selectedMonth, setSelectedMonth] = useState("all");

  useEffect(() => {
    if (householdId) {
      dispatch(fetchExpenses(householdId));
    }
  }, [dispatch, householdId]);

  // Only home expenses
  const homeExpenses = useMemo(() => {
    return (expenses || [])
      .filter((expense) => expense.type === "home")
      .sort((a, b) => new Date(b.date) - new Date(a.date));
  }, [expenses]);

  // Available months
  const months = useMemo(() => {
    return [...new Set(
      homeExpenses
        .map((expense) => expense.date?.slice(0, 7))
        .filter(Boolean)
    )].sort().reverse();
  }, [homeExpenses]);

  // Apply month filter
  const filteredExpenses = useMemo(() => {
    if (selectedMonth === "all") return homeExpenses;

    return homeExpenses.filter(
      (expense) => expense.date?.startsWith(selectedMonth)
    );
  }, [homeExpenses, selectedMonth]);

  const total = filteredExpenses.reduce(
    (sum, expense) => sum + Number(expense.amount || 0),
    0
  );

  const formatMonth = (month) => {
    if (!month) return "";
    return new Date(`${month}-01T00:00:00`).toLocaleDateString(
      "en-IN",
      { month: "long", year: "numeric" }
    );
  };

  return (
    <main className="dashboard home-page">
      <button
        className="home-history-button"
        onClick={() => navigate("/home")}
      >
        ← Back to My Home
      </button>

      <h1>Home Expense History 🏡</h1>
      <p>View and manage your household spending.</p>

      <section className="home-expense-summary">
        <p className="summary-label">
          {selectedMonth === "all"
            ? "TOTAL HOME EXPENSES"
            : formatMonth(selectedMonth).toUpperCase()}
        </p>

        <h2>{loading ? "Loading..." : money(total)}</h2>

        <p>{filteredExpenses.length} expenses recorded</p>
      </section>

      <section className="home-expense-categories">
        <h2>Filter Expenses</h2>

        <select
          value={selectedMonth}
          onChange={(e) => setSelectedMonth(e.target.value)}
          className="home-history-filter"
        >
          <option value="all">All Months</option>

          {months.map((month) => (
            <option key={month} value={month}>
              {formatMonth(month)}
            </option>
          ))}
        </select>
      </section>

      <section className="home-expense-categories">
        <h2>All Home Expenses</h2>

        {error && <p className="form-error">{error}</p>}

        {loading ? (
          <p>Loading expenses...</p>
        ) : filteredExpenses.length === 0 ? (
          <p className="vehicle-empty-state">
            No home expenses found.
          </p>
        ) : (
          filteredExpenses.map((expense) => (
            <div className="home-category-card" key={expense.id}>
              <span>
                <strong>{expense.category}</strong>

                <small className="expense-date">
                  {expense.date}
                </small>

                {expense.description && (
                  <small className="expense-date">
                    {expense.description}
                  </small>
                )}
              </span>

              <strong>{money(expense.amount)}</strong>
            </div>
          ))
        )}
      </section>
    </main>
  );
}

export default HomeExpenseHistory;
