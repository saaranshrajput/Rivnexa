import { configureStore } from "@reduxjs/toolkit";

import authReducer from "./slices/authSlice";
import householdReducer from "./slices/householdSlice";
import vehicleReducer from "./slices/vehicleSlice";
import expenseReducer from "./slices/expenseSlice";

export const store = configureStore({
  reducer: {
    auth: authReducer,
    household: householdReducer,
    vehicle: vehicleReducer,
    expense: expenseReducer,
  },
});
