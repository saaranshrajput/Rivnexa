import { useEffect } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";

import { fetchHouseholds } from "./redux/slices/householdSlice";
import { verifySession } from "./redux/slices/authSlice";

import Login from "./pages/Login";
import Register from "./pages/Register";
import HouseholdSetup from "./pages/Householdsetup";
import Home from "./pages/Home";
import CarCare from "./pages/CarCare";
import AddExpense from "./pages/AddExpense";
import Settings from "./pages/Settings";
import "./App.css";
import VehicleExpenseHistory from "./Pages/VehicleExpenseHistory";
import HomeExpenseHistory from "./Pages/HomeExpenseHistory";

import BottomNav from "./components/BottomNav";

import "./App.css";

function LoadingScreen({ text }) {
  return <div className="loading-screen">{text}</div>;
}

function App() {
  const dispatch = useDispatch();

  const { isAuthenticated, token, checkingSession } = useSelector(
    (state) => state.auth,
  );

  const {
    households,
    selectedHousehold,
    loading: householdLoading,
  } = useSelector((state) => state.household);

  useEffect(() => {
    if (isAuthenticated && token) {
      dispatch(fetchHouseholds());
    }
  }, [dispatch, isAuthenticated, token]);

  useEffect(() => {
    if (token) {
      dispatch(verifySession());
    }
  }, [dispatch]);

  useEffect(() => {
    if (
      isAuthenticated &&
      !householdLoading &&
      selectedHousehold &&
      !households.some((item) => item.id === selectedHousehold)
    ) {
      // The saved household is no longer accessible.
      localStorage.removeItem("rivnexa_household");
    }
  }, [isAuthenticated, householdLoading, selectedHousehold, households]);
  if (checkingSession) {
    return <LoadingScreen text="Checking your Rivnexa account..." />;
  }

  if (!isAuthenticated) {
    return (
      <Routes>
        <Route path="/register" element={<Register />} />
        <Route path="*" element={<Login />} />
      </Routes>
    );
  }

  if (householdLoading) {
    return <LoadingScreen text="Loading your household..." />;
  }

  if (households.length === 0 || !selectedHousehold) {
    return <HouseholdSetup />;
  }

  return (
    <>
      <Routes>
        <Route path="/" element={<Navigate to="/home" replace />} />
        <Route path="/home" element={<Home />} />
        <Route
  path="/home-expense-history"
  element={<HomeExpenseHistory />}
/>
        <Route path="/car-care" element={<CarCare />} />
        <Route path="/add-expense" element={<AddExpense />} />
        <Route path="/settings" element={<Settings />} />
        <Route
          path="/vehicle-expense-history"
          element={<VehicleExpenseHistory />}
        />
        <Route path="*" element={<Navigate to="/home" replace />} />
      </Routes>

      <BottomNav />
    </>
  );
}

export default App;
