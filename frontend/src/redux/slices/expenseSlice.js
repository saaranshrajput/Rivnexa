import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import expenseService from "../../services/expenseService";

export const fetchExpenses = createAsyncThunk(
  "expense/fetchAll",
  async (householdId, thunkAPI) => {
    try {
      return await expenseService.getAll(householdId);
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data?.error || "Could not load expenses.",
      );
    }
  },
);

export const addExpense = createAsyncThunk(
  "expense/add",
  async ({ householdId, data }, thunkAPI) => {
    try {
      return await expenseService.create(householdId, data);
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data?.error || "Could not save expense.",
      );
    }
  },
);

const expenseSlice = createSlice({
  name: "expense",
  initialState: {
    expenses: [],
    loading: false,
    error: null,
  },
  reducers: {
    clearExpenses: (state) => {
      state.expenses = [];
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchExpenses.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchExpenses.fulfilled, (state, action) => {
        state.loading = false;
        state.expenses = action.payload;
      })
      .addCase(fetchExpenses.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(addExpense.fulfilled, (state, action) => {
        state.expenses.unshift(action.payload);
      });
  },
});

export const { clearExpenses } = expenseSlice.actions;
export default expenseSlice.reducer;
