import { createSlice } from "@reduxjs/toolkit";

const STORAGE_KEY = "safewatch_auth";

const loadSavedAuth = () => {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return { user: null, token: null };
        const parsed = JSON.parse(raw);
        if (parsed?.token && parsed?.user) return parsed;
    } catch {
        // ignore storage errors
    }
    return { user: null, token: null };
};

const saveAuth = (state) => {
    try {
        if (state.token && state.user) {
            localStorage.setItem(STORAGE_KEY, JSON.stringify({ user: state.user, token: state.token }));
        } else {
            localStorage.removeItem(STORAGE_KEY);
        }
    } catch {
        // ignore storage errors
    }
};

const initialState = loadSavedAuth();

const authSlice = createSlice({
    name: "auth",
    initialState,
    reducers: {
        setCredentials: (state, action) => {
            state.user = action.payload.user;
            state.token = action.payload.token;
            saveAuth(state);
        },
        updateUser: (state, action) => {
            state.user = { ...state.user, ...action.payload };
            saveAuth(state);
        },
        logout: (state) => {
            state.user = null;
            state.token = null;
            saveAuth(state);
        },
    },
});

export const { setCredentials, updateUser, logout } = authSlice.actions;
export default authSlice.reducer;
