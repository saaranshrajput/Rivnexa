import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import authService from "../../services/authService";

const savedToken = localStorage.getItem("rivnexa_token");

let savedUser = null;

try {
  savedUser = JSON.parse(localStorage.getItem("rivnexa_user") || "null");
} catch {
  localStorage.removeItem("rivnexa_user");
}

export const verifySession = createAsyncThunk(
  "auth/verifySession",
  async (_, thunkAPI) => {
    try {
      return await authService.getMe();
    } catch {
      return thunkAPI.rejectWithValue("Session expired.");
    }
  }
);

export const loginUser = createAsyncThunk(
  "auth/login",
  async (credentials, thunkAPI) => {
    try {
      return await authService.login(credentials);
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data?.error || "Login failed."
      );
    }
  }
);

export const registerUser = createAsyncThunk(
  "auth/register",
  async (data, thunkAPI) => {
    try {
      return await authService.register(data);
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data?.error || "Registration failed."
      );
    }
  }
);

const authSlice = createSlice({
  name: "auth",

  initialState: {
    user: savedUser,
    token: savedToken,
    isAuthenticated: Boolean(savedToken),
    checkingSession: Boolean(savedToken),
    loading: false,
    error: null,
  },

  reducers: {
    logout: (state) => {
      state.user = null;
      state.token = null;
      state.isAuthenticated = false;
      state.checkingSession = false;

      localStorage.removeItem("rivnexa_token");
      localStorage.removeItem("rivnexa_user");
    },

    clearAuthError: (state) => {
      state.error = null;
    },
  },

  extraReducers: (builder) => {
    builder
      .addCase(verifySession.pending, (state) => {
        state.checkingSession = true;
      })
      .addCase(verifySession.fulfilled, (state, action) => {
        state.checkingSession = false;
        state.user = action.payload.user;
        state.isAuthenticated = true;
      })
      .addCase(verifySession.rejected, (state) => {
        state.checkingSession = false;
        state.user = null;
        state.token = null;
        state.isAuthenticated = false;

        localStorage.removeItem("rivnexa_token");
        localStorage.removeItem("rivnexa_user");
      });

    [loginUser, registerUser].forEach((thunk) => {
      builder
        .addCase(thunk.pending, (state) => {
          state.loading = true;
          state.error = null;
        })
        .addCase(thunk.fulfilled, (state, action) => {
          state.loading = false;
          state.checkingSession = false;
          state.user = action.payload.user;
          state.token = action.payload.token;
          state.isAuthenticated = true;

          localStorage.setItem("rivnexa_token", action.payload.token);
          localStorage.setItem(
            "rivnexa_user",
            JSON.stringify(action.payload.user)
          );
        })
        .addCase(thunk.rejected, (state, action) => {
          state.loading = false;
          state.error = action.payload;
        });
    });
  },
});

export const { logout, clearAuthError } = authSlice.actions;
export default authSlice.reducer;