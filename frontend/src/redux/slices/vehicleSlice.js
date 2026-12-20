import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import vehicleService from "../../services/vehicleService";

export const fetchVehicles = createAsyncThunk(
  "vehicle/fetchAll",
  async (householdId, thunkAPI) => {
    try {
      return await vehicleService.getAll(householdId);
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data?.error || "Could not load vehicles.",
      );
    }
  },
);

export const addVehicle = createAsyncThunk(
  "vehicle/add",
  async ({ householdId, data }, thunkAPI) => {
    try {
      return await vehicleService.create(householdId, data);
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data?.error || "Could not add vehicle.",
      );
    }
  },
);

export const editVehicle = createAsyncThunk(
  "vehicle/edit",
  async ({ householdId, vehicleId, data }, thunkAPI) => {
    try {
      return await vehicleService.update(householdId, vehicleId, data);
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data?.error || "Could not update vehicle.",
      );
    }
  },
);

export const addFuelEntry = createAsyncThunk(
  "vehicle/addFuelEntry",
  async ({ householdId, vehicleId, data }, thunkAPI) => {
    try {
      return await vehicleService.addFuelEntry(householdId, vehicleId, data);
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data?.error || "Could not save fuel entry.",
      );
    }
  },
);

export const addMaintenanceRecord = createAsyncThunk(
  "vehicle/addMaintenanceRecord",
  async ({ householdId, vehicleId, data }, thunkAPI) => {
    try {
      return await vehicleService.addMaintenanceRecord(householdId, vehicleId, data);
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data?.error || "Could not save maintenance record.",
      );
    }
  },
);

export const addVehicleDocument = createAsyncThunk(
  "vehicle/addDocument",
  async ({ householdId, vehicleId, data }, thunkAPI) => {
    try {
      return await vehicleService.addDocument(householdId, vehicleId, data);
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data?.error || "Could not save document reminder.",
      );
    }
  },
);

export const removeVehicle = createAsyncThunk(
  "vehicle/remove",
  async ({ householdId, vehicleId }, thunkAPI) => {
    try {
      await vehicleService.delete(householdId, vehicleId);
      return vehicleId;
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data?.error || "Could not delete vehicle.",
      );
    }
  },
);

const vehicleSlice = createSlice({
  name: "vehicle",

  initialState: {
    vehicles: [],
    loading: false,
    error: null,
  },

  reducers: {
    clearVehicles: (state) => {
      state.vehicles = [];
      state.error = null;
    },
  },

  extraReducers: (builder) => {
    builder
      .addCase(fetchVehicles.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchVehicles.fulfilled, (state, action) => {
        state.loading = false;
        state.vehicles = action.payload;
      })
      .addCase(fetchVehicles.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(addVehicle.fulfilled, (state, action) => {
        state.vehicles.unshift(action.payload);
      })
      .addCase(editVehicle.fulfilled, (state, action) => {
        state.vehicles = state.vehicles.map((vehicle) =>
          vehicle.id === action.payload.id ? action.payload : vehicle,
        );
      })
      .addCase(addFuelEntry.fulfilled, (state, action) => {
        state.vehicles = state.vehicles.map((vehicle) =>
          vehicle.id === action.payload.id ? action.payload : vehicle,
        );
      })
      .addCase(addMaintenanceRecord.fulfilled, (state, action) => {
        state.vehicles = state.vehicles.map((vehicle) =>
          vehicle.id === action.payload.id ? action.payload : vehicle,
        );
      })
      .addCase(addVehicleDocument.fulfilled, (state, action) => {
        state.vehicles = state.vehicles.map((vehicle) =>
          vehicle.id === action.payload.id ? action.payload : vehicle,
        );
      })
      .addCase(removeVehicle.fulfilled, (state, action) => {
        state.vehicles = state.vehicles.filter(
          (vehicle) => vehicle.id !== action.payload,
        );
      });
  },
});

export const { clearVehicles } = vehicleSlice.actions;

export default vehicleSlice.reducer;
