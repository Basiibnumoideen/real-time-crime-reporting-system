import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { API_BASE_URL } from "../../utils/constants";
import { logout } from "../auth/authSlice";

const rawBaseQuery = fetchBaseQuery({
    baseUrl: API_BASE_URL,
    prepareHeaders: (headers, { getState }) => {
        const token = getState().auth?.token;
        if (token) {
            headers.set("authorization", `Bearer ${token}`);
        }
        return headers;
    },
});

const baseQueryWithReauth = async (args, api, extraOptions) => {
    const result = await rawBaseQuery(args, api, extraOptions);
    if (result?.error?.status === 401 && api.getState().auth?.token) {
        api.dispatch(logout());
    }
    return result;
};

const toQueryString = (params = {}) => {
    const search = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== "") search.set(k, String(v));
    });
    const str = search.toString();
    return str ? `?${str}` : "";
};

export const baseApi = createApi({
    reducerPath: "api",
    baseQuery: baseQueryWithReauth,
    tagTypes: [
        "PublicReports",
        "MyReports",
        "AuthorityReports",
        "AdminReports",
        "ReportDetail",
        "Categories",
        "AdminStats",
        "AdminUsers",
        "Notifications",
    ],
    endpoints: (builder) => ({
        // Auth
        login: builder.mutation({
            query: (body) => ({ url: "/auth/login", method: "POST", body }),
        }),
        register: builder.mutation({
            query: (body) => ({ url: "/auth/register", method: "POST", body }),
        }),
        updateProfile: builder.mutation({
            query: (body) => ({ url: "/auth/me", method: "PATCH", body }),
        }),

        // Categories
        getCategories: builder.query({
            query: (params) => `/categories${toQueryString(params)}`,
            providesTags: ["Categories"],
        }),
        createCategory: builder.mutation({
            query: (body) => ({ url: "/categories", method: "POST", body }),
            invalidatesTags: ["Categories"],
        }),
        updateCategory: builder.mutation({
            query: ({ id, ...body }) => ({ url: `/categories/${id}`, method: "PATCH", body }),
            invalidatesTags: ["Categories", "AdminStats"],
        }),

        // Public & Tracking Reports
        getPublicReports: builder.query({
            query: (params) => `/reports/public${toQueryString(params)}`,
            providesTags: ["PublicReports"],
        }),
        getNearbyReports: builder.query({
            query: (params) => `/reports/nearby${toQueryString(params)}`,
            providesTags: ["PublicReports"],
        }),
        trackReport: builder.query({
            query: (trackingId) => `/reports/track/${encodeURIComponent(trackingId)}`,
            providesTags: (res, err, trackingId) => [{ type: "ReportDetail", id: `track-${trackingId}` }],
        }),

        // Create Report (JSON or FormData)
        createReport: builder.mutation({
            query: (body) => ({ url: "/reports", method: "POST", body }),
            invalidatesTags: ["MyReports", "AdminReports", "AdminStats", "Notifications"],
        }),

        // Citizen My Reports & Detail
        getMyReports: builder.query({
            query: (params) => `/reports/my${toQueryString(params)}`,
            providesTags: ["MyReports"],
        }),
        getReportById: builder.query({
            query: (id) => `/reports/${id}`,
            providesTags: (res, err, id) => [{ type: "ReportDetail", id }],
        }),

        // Authority
        getAuthorityReports: builder.query({
            query: (params) => `/reports${toQueryString(params)}`,
            providesTags: ["AuthorityReports"],
        }),
        updateReportStatus: builder.mutation({
            query: ({ id, ...body }) => ({ url: `/reports/${id}/status`, method: "PATCH", body }),
            invalidatesTags: (res, err, { id }) => [
                "AuthorityReports",
                "PublicReports",
                "AdminReports",
                "MyReports",
                "AdminStats",
                { type: "ReportDetail", id },
            ],
        }),

        // Admin
        getAdminReports: builder.query({
            query: (params) => `/admin/reports${toQueryString(params)}`,
            providesTags: ["AdminReports"],
        }),
        reviewAdminReport: builder.mutation({
            query: ({ id, ...body }) => ({ url: `/admin/reports/${id}/review`, method: "PATCH", body }),
            invalidatesTags: (res, err, { id }) => [
                "AdminReports",
                "AuthorityReports",
                "PublicReports",
                "MyReports",
                "AdminStats",
                { type: "ReportDetail", id },
            ],
        }),
        deleteAdminReport: builder.mutation({
            query: (id) => ({ url: `/admin/reports/${id}`, method: "DELETE" }),
            invalidatesTags: ["AdminReports", "AuthorityReports", "PublicReports", "AdminStats"],
        }),
        getAdminStats: builder.query({
            query: () => "/admin/stats",
            providesTags: ["AdminStats"],
        }),
        getAdminUsers: builder.query({
            query: (params) => `/admin/users${toQueryString(params)}`,
            providesTags: ["AdminUsers"],
        }),
        createStaffUser: builder.mutation({
            query: (body) => ({ url: "/admin/users", method: "POST", body }),
            invalidatesTags: ["AdminUsers"],
        }),
        toggleUserActive: builder.mutation({
            query: (id) => ({ url: `/admin/users/${id}/toggle`, method: "PATCH" }),
            invalidatesTags: ["AdminUsers"],
        }),

        // Notifications
        getNotifications: builder.query({
            query: () => "/notifications",
            providesTags: ["Notifications"],
        }),
        markNotificationRead: builder.mutation({
            query: (id) => ({ url: `/notifications/${id}/read`, method: "PATCH" }),
            invalidatesTags: ["Notifications"],
        }),
        markAllNotificationsRead: builder.mutation({
            query: () => ({ url: "/notifications/read-all", method: "PATCH" }),
            invalidatesTags: ["Notifications"],
        }),
    }),
});

export const {
    useLoginMutation,
    useRegisterMutation,
    useUpdateProfileMutation,
    useGetCategoriesQuery,
    useCreateCategoryMutation,
    useUpdateCategoryMutation,
    useGetPublicReportsQuery,
    useGetNearbyReportsQuery,
    useLazyTrackReportQuery,
    useCreateReportMutation,
    useGetMyReportsQuery,
    useGetReportByIdQuery,
    useGetAuthorityReportsQuery,
    useUpdateReportStatusMutation,
    useGetAdminReportsQuery,
    useReviewAdminReportMutation,
    useDeleteAdminReportMutation,
    useGetAdminStatsQuery,
    useGetAdminUsersQuery,
    useCreateStaffUserMutation,
    useToggleUserActiveMutation,
    useGetNotificationsQuery,
    useMarkNotificationReadMutation,
    useMarkAllNotificationsReadMutation,
} = baseApi;
