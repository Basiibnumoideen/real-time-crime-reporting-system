import { createSlice } from "@reduxjs/toolkit";

const notificationsSlice = createSlice({
    name: "notifications",
    initialState: {
        toasts: [],
        liveHighlightIds: [],
    },
    reducers: {
        pushToast: (state, action) => {
            const id = action.payload.id || `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
            state.toasts.unshift({
                id,
                title: action.payload.title || "Notification",
                message: action.payload.message || "",
                variant: action.payload.variant || "info",
                reportId: action.payload.reportId || null,
            });
            if (state.toasts.length > 5) state.toasts.pop();
        },
        dismissToast: (state, action) => {
            state.toasts = state.toasts.filter((t) => t.id !== action.payload);
        },
        markHighlightReport: (state, action) => {
            if (!state.liveHighlightIds.includes(action.payload)) {
                state.liveHighlightIds.push(action.payload);
            }
        },
        clearHighlightReport: (state, action) => {
            state.liveHighlightIds = state.liveHighlightIds.filter((id) => id !== action.payload);
        },
    },
});

export const { pushToast, dismissToast, markHighlightReport, clearHighlightReport } =
    notificationsSlice.actions;
export default notificationsSlice.reducer;
