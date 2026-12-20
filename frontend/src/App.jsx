import { useEffect } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";

import { fetchHouseholds } from "./redux/slices/householdSlice";
import { verifySession } from "./redux/slices/authSlice";

import Login from "./Pages/Login";
import Register from "./Pages/Register";
import JoinHousehold from "./Pages/JoinHousehold";
import HouseholdSetup from "./Pages/Householdsetup";
import Home from "./Pages/Home";
import CarCare from "./Pages/CarCare";
import AddExpense from "./Pages/AddExpense";
import Settings from "./Pages/Settings";
import VehicleExpenseHistory from "./Pages/VehicleExpenseHistory";
import HomeExpenseHistory from "./Pages/HomeExpenseHistory";

import BottomNav from "./components/BottomNav";

import "./App.css";

function LoadingScreen({ text }) {
  return <div className="loading-screen">{text}</div>;
}

function App() {
  const dispatch = useDispatch();
  const location = useLocation();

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
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/join-household" element={<JoinHousehold />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }

  if (householdLoading && location.pathname !== "/join-household") {
    return <LoadingScreen text="Loading your household..." />;
  }

  if (
    (households.length === 0 || !selectedHousehold) &&
    location.pathname !== "/join-household"
  ) {
    return <HouseholdSetup />;
  }

  return (
    <>
      <Routes>
        <Route path="/" element={<Navigate to="/home" replace />} />
        <Route path="/join-household" element={<JoinHousehold />} />
        <Route path="/home" element={<Home />} />
        <Route path="/home-expense-history" element={<HomeExpenseHistory />} />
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
