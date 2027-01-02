import Notification from "../models/Notification.js";
import User from "../models/User.js";
import { getIO } from "./socket.js";

export const createNotificationsForUsers = async (recipientIds, payload) => {
    if (!recipientIds.length) return [];
    const docs = recipientIds.map((recipient) => ({
        recipient,
        report: payload.report,
        type: payload.type,
        title: payload.title,
        message: payload.message,
    }));
    return Notification.insertMany(docs);
};

export const notifyAdminsOfPendingReport = async (report) => {
    const admins = await User.find({ role: "admin", isActive: true }).select("_id");
    const adminIds = admins.map((a) => a._id);
    const saved = await createNotificationsForUsers(adminIds, {
        report: report._id,
        type: "report_pending",
        title: "New report pending review",
        message: `${report.title} (${report.area})`,
    });

    const io = getIO();
    if (io) {
        io.to("admins").emit("report:pending", {
            reportId: report._id,
            title: report.title,
            area: report.area,
            severity: report.severity,
            isAnonymous: report.isAnonymous,
            createdAt: report.createdAt,
        });
        saved.forEach((n) => {
            io.to(`user:${n.recipient.toString()}`).emit("notification:new", n);
        });
    }
};

export const notifyOnApproval = async (report, publicPayload, authorityPayload) => {
    const authorities = await User.find({ role: "authority", isActive: true }).select("_id");
    const authorityIds = authorities.map((u) => u._id);

    const authNotifications = await createNotificationsForUsers(authorityIds, {
        report: report._id,
        type: "report_approved",
        title: "New verified incident",
        message: `${report.title} · ${report.area}`,
    });

    let reporterNotification = null;
    if (report.reporter) {
        const [doc] = await createNotificationsForUsers([report.reporter], {
            report: report._id,
            type: "report_approved",
            title: "Report approved",
            message: `Your report "${report.title}" has been verified and shared with authorities.`,
        });
        reporterNotification = doc;
    }

    const io = getIO();
    if (!io) return;

    io.to("authorities").emit("incident:new", authorityPayload);
    io.to("authorities").emit("report:approved", authorityPayload);
    io.to("public").emit("public:incidentNew", publicPayload);

    authNotifications.forEach((n) => {
        io.to(`user:${n.recipient.toString()}`).emit("notification:new", n);
    });

    const statusPayload = {
        reportId: report._id.toString(),
        status: report.status,
        updatedAt: report.updatedAt,
    };

    if (report.reporter) {
        io.to(`user:${report.reporter.toString()}`).emit("report:statusUpdated", statusPayload);
        if (reporterNotification) {
            io.to(`user:${report.reporter.toString()}`).emit("notification:new", reporterNotification);
        }
    }
    if (report.trackingTokenHash) {
        io.to(`track:${report.trackingTokenHash}`).emit("report:statusUpdated", statusPayload);
    }
};

export const notifyOnStatusChange = async (report, { isRejection = false } = {}) => {
    let reporterNotification = null;
    if (report.reporter) {
        const [doc] = await createNotificationsForUsers([report.reporter], {
            report: report._id,
            type: isRejection ? "report_rejected" : "status_updated",
            title: isRejection ? "Report rejected" : "Report status updated",
            message: isRejection
                ? `Your report "${report.title}" was rejected: ${report.rejectionReason}`
                : `Your report "${report.title}" is now ${report.status.replace("_", " ")}.`,
        });
        reporterNotification = doc;
    }

    const io = getIO();
    if (!io) return;

    const statusPayload = {
        reportId: report._id.toString(),
        status: report.status,
        rejectionReason: isRejection ? report.rejectionReason : undefined,
        updatedAt: report.updatedAt,
    };

    io.to("authorities").emit("report:statusUpdated", statusPayload);
    io.to("admins").emit("report:statusUpdated", statusPayload);
    io.to("public").emit("public:incidentUpdated", {
        reportId: report._id.toString(),
        status: report.status,
    });

    if (report.reporter) {
        io.to(`user:${report.reporter.toString()}`).emit("report:statusUpdated", statusPayload);
        if (reporterNotification) {
            io.to(`user:${report.reporter.toString()}`).emit("notification:new", reporterNotification);
        }
    }
    if (report.trackingTokenHash) {
        io.to(`track:${report.trackingTokenHash}`).emit("report:statusUpdated", statusPayload);
    }
};
