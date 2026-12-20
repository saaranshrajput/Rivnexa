import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import householdService from "../../services/householdService";

export const fetchHouseholds = createAsyncThunk(
  "household/fetchAll",
  async (_, thunkAPI) => {
    try {
      return await householdService.getAll();
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data?.error || "Could not load households.",
      );
    }
  },
);

export const createHousehold = createAsyncThunk(
  "household/create",
  async (data, thunkAPI) => {
    try {
      return await householdService.create(data);
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data?.error || "Could not create household.",
      );
    }
  },
);

const householdSlice = createSlice({
  name: "household",
  initialState: {
    households: [],
    selectedHousehold: localStorage.getItem("rivnexa_household") || null,
    loading: false,
    error: null,
  },
  reducers: {
    setSelectedHousehold: (state, action) => {
      state.selectedHousehold = action.payload;
      localStorage.setItem("rivnexa_household", action.payload);
    },
    clearHouseholds: (state) => {
      state.households = [];
      state.selectedHousehold = null;
      localStorage.removeItem("rivnexa_household");
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchHouseholds.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchHouseholds.fulfilled, (state, action) => {
        state.loading = false;
        state.households = action.payload;

        const saved = state.selectedHousehold;
        const exists = action.payload.some((item) => item.id === saved);

        if (!exists) {
          state.selectedHousehold = null;
          localStorage.removeItem("rivnexa_household");
        }
      })
      .addCase(fetchHouseholds.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(createHousehold.fulfilled, (state, action) => {
        state.households.unshift(action.payload);
        state.selectedHousehold = action.payload.id;
        localStorage.setItem("rivnexa_household", action.payload.id);
      });
  },
});

export const { setSelectedHousehold, clearHouseholds } = householdSlice.actions;

export default householdSlice.reducer;
