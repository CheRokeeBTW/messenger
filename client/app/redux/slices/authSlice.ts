import { createSlice } from "@reduxjs/toolkit";
import { User } from "lucide-react";

type User = {
  id: string
};

type AuthState = {
  user: User | null
};

const initialState: AuthState = {
  user: null
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    setUser: (state, action) => {
      state.user = action.payload;
    },
    // setToken: (state, action) => {
    //   state.token = action.payload;
    // },
    logout: (state) => {
      state.user = null;
    //   state.token = null;
    },
  },
});

export const { setUser, logout } = authSlice.actions;
export default authSlice.reducer;