import { useEffect, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { io } from "socket.io-client";
import { baseApi } from "../features/api/baseApi";
import {
    clearHighlightReport,
    markHighlightReport,
    pushToast,
} from "../features/notifications/notificationsSlice";
import { SOCKET_URL } from "../utils/constants";

let sharedSocket = null;

export const getSharedSocket = () => sharedSocket;

export const useSocket = () => {
    const dispatch = useDispatch();
    const { token, user } = useSelector((state) => state.auth);
    const socketRef = useRef(null);

    useEffect(() => {
        const socket = io(SOCKET_URL, {
            auth: token ? { token } : {},
            transports: ["websocket", "polling"],
        });

        socketRef.current = socket;
        sharedSocket = socket;

        socket.on("report:pending", (data) => {
            dispatch(
                baseApi.util.invalidateTags(["AdminReports", "AdminStats", "Notifications"])
            );
            if (user?.role === "admin") {
                dispatch(
                    pushToast({
                        title: "New report pending review",
                        message: `${data.title} · ${data.area}`,
                        variant: "warning",
                        reportId: data.reportId,
                    })
                );
            }
        });

        socket.on("incident:new", (data) => {
            dispatch(
                baseApi.util.invalidateTags([
                    "AuthorityReports",
                    "PublicReports",
                    "AdminReports",
                    "AdminStats",
                    "Notifications",
                ])
            );
            if (data?._id) {
                dispatch(markHighlightReport(data._id));
                setTimeout(() => dispatch(clearHighlightReport(data._id)), 10000);
            }
            if (user?.role === "authority") {
                dispatch(
                    pushToast({
                        title: `New incident · ${data.category?.name || "Verified"}`,
                        message: `${data.area} · ${data.severity} severity`,
                        variant: "danger",
                        reportId: data._id,
                    })
                );
            }
        });

        socket.on("public:incidentNew", () => {
            dispatch(baseApi.util.invalidateTags(["PublicReports"]));
        });

        socket.on("public:incidentUpdated", () => {
            dispatch(baseApi.util.invalidateTags(["PublicReports"]));
        });

        socket.on("report:statusUpdated", (data) => {
            dispatch(
                baseApi.util.invalidateTags([
                    "MyReports",
                    "AuthorityReports",
                    "AdminReports",
                    "PublicReports",
                    "AdminStats",
                    "Notifications",
                    { type: "ReportDetail", id: data?.reportId },
                ])
            );
        });

        socket.on("notification:new", (notif) => {
            dispatch(baseApi.util.invalidateTags(["Notifications"]));
            if (user?.role === "citizen") {
                dispatch(
                    pushToast({
                        title: notif.title,
                        message: notif.message,
                        variant: notif.type === "report_rejected" ? "danger" : "info",
                        reportId: notif.report,
                    })
                );
            }
        });

        return () => {
            socket.disconnect();
            if (sharedSocket === socket) sharedSocket = null;
        };
    }, [dispatch, token, user?.role]);

    return socketRef;
};
