import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import Notification from "../models/Notification.js";
import Report, { STATUSES } from "../models/Report.js";
import StatusHistory from "../models/StatusHistory.js";
import User from "../models/User.js";
import { notifyOnApproval, notifyOnStatusChange } from "../utils/notify.js";
import {
    buildReportFilter,
    escapeRegex,
    getPagination,
    toPublicReport,
    toStaffReport,
} from "../utils/reportHelpers.js";

const badRequest = (message) => {
    const err = new Error(message);
    err.status = 400;
    return err;
};

export const listAdminReports = async (req, res) => {
    const filter = buildReportFilter(req.query, STATUSES);
    const { page, limit, skip } = getPagination(req.query);

    const [items, total, countsAgg] = await Promise.all([
        Report.find(filter)
            .populate("category", "name icon color")
            .populate("reporter", "name email")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit),
        Report.countDocuments(filter),
        Report.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
    ]);

    const counts = { total: 0, pending: 0, approved: 0, in_progress: 0, resolved: 0, rejected: 0 };
    for (const row of countsAgg) {
        counts[row._id] = row.count;
        counts.total += row.count;
    }

    res.json({
        items: items.map((doc) => toStaffReport(doc, null, { includeReporterEmail: true })),
        counts,
        pagination: {
            page,
            limit,
            total,
            pages: Math.max(1, Math.ceil(total / limit)),
        },
    });
};

export const reviewAdminReport = async (req, res) => {
    const { action, reason, note } = req.body ?? {};
    if (!["approve", "reject", "spam"].includes(action)) {
        throw badRequest("Action must be approve, reject, or spam");
    }

    const report = await Report.findById(req.params.id)
        .select("+trackingTokenHash")
        .populate("category", "name icon color")
        .populate("reporter", "name email");

    if (!report) {
        return res.status(404).json({ message: "Report not found" });
    }

    if (report.status !== "pending") {
        throw badRequest(`Only pending reports can be reviewed (current status: ${report.status})`);
    }

    const trimmedReason = typeof reason === "string" ? reason.trim() : "";
    const trimmedNote = typeof note === "string" ? note.trim() : "";

    if (action === "reject" && !trimmedReason) {
        throw badRequest("A rejection reason is required");
    }

    const prevStatus = report.status;
    report.reviewedBy = req.user._id;
    report.reviewedAt = new Date();

    if (action === "approve") {
        report.status = "approved";
        report.isSpam = false;
        report.rejectionReason = undefined;
    } else if (action === "reject") {
        report.status = "rejected";
        report.isSpam = false;
        report.rejectionReason = trimmedReason;
    } else {
        report.status = "rejected";
        report.isSpam = true;
        report.rejectionReason = trimmedReason || "Flagged as spam by moderator";
    }

    await report.save();

    const historyNote =
        action === "approve"
            ? trimmedNote || "Approved by administrator"
            : report.rejectionReason;

    await StatusHistory.create({
        report: report._id,
        fromStatus: prevStatus,
        toStatus: report.status,
        changedBy: req.user._id,
        note: historyNote,
    });

    if (action === "approve") {
        await notifyOnApproval(report, toPublicReport(report), toStaffReport(report));
    } else {
        await notifyOnStatusChange(report, { isRejection: true });
    }

    const history = await StatusHistory.find({ report: report._id })
        .populate("changedBy", "name role")
        .sort({ createdAt: 1 });

    return res.json(toStaffReport(report, history, { includeReporterEmail: true }));
};

export const deleteAdminReport = async (req, res) => {
    const report = await Report.findById(req.params.id);
    if (!report) {
        return res.status(404).json({ message: "Report not found" });
    }

    await Promise.all([
        StatusHistory.deleteMany({ report: report._id }),
        Notification.deleteMany({ report: report._id }),
        report.deleteOne(),
    ]);

    return res.json({ message: "Report deleted", id: req.params.id });
};

export const getAdminStats = async (req, res) => {
    const fourteenDaysAgo = new Date();
    fourteenDaysAgo.setDate(fourteenDaysAgo.getDate() - 13);
    fourteenDaysAgo.setHours(0, 0, 0, 0);

    const [byStatusAgg, byCategoryAgg, bySeverityAgg, dailyAgg, anonAgg] = await Promise.all([
        Report.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
        Report.aggregate([
            { $group: { _id: "$category", count: { $sum: 1 } } },
            {
                $lookup: {
                    from: "categories",
                    localField: "_id",
                    foreignField: "_id",
                    as: "cat",
                },
            },
            { $unwind: { path: "$cat", preserveNullAndEmptyArrays: true } },
            {
                $project: {
                    _id: 1,
                    name: { $ifNull: ["$cat.name", "Unknown"] },
                    color: { $ifNull: ["$cat.color", "#475569"] },
                    count: 1,
                },
            },
            { $sort: { count: -1 } },
        ]),
        Report.aggregate([{ $group: { _id: "$severity", count: { $sum: 1 } } }]),
        Report.aggregate([
            { $match: { createdAt: { $gte: fourteenDaysAgo } } },
            {
                $group: {
                    _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
                    count: { $sum: 1 },
                },
            },
            { $sort: { _id: 1 } },
        ]),
        Report.aggregate([{ $group: { _id: "$isAnonymous", count: { $sum: 1 } } }]),
    ]);

    const statusCounts = { total: 0, pending: 0, approved: 0, in_progress: 0, resolved: 0, rejected: 0 };
    for (const row of byStatusAgg) {
        statusCounts[row._id] = row.count;
        statusCounts.total += row.count;
    }

    const severityCounts = { low: 0, medium: 0, high: 0 };
    for (const row of bySeverityAgg) severityCounts[row._id] = row.count;

    let anonymousCount = 0;
    let namedCount = 0;
    for (const row of anonAgg) {
        if (row._id) anonymousCount = row.count;
        else namedCount = row.count;
    }

    const dailyMap = new Map(dailyAgg.map((d) => [d._id, d.count]));
    const daily = [];
    for (let i = 0; i < 14; i += 1) {
        const d = new Date(fourteenDaysAgo);
        d.setDate(fourteenDaysAgo.getDate() + i);
        const key = d.toISOString().slice(0, 10);
        daily.push({ date: key, count: dailyMap.get(key) ?? 0 });
    }

    res.json({
        statusCounts,
        byCategory: byCategoryAgg,
        bySeverity: severityCounts,
        anonymity: { anonymous: anonymousCount, named: namedCount },
        daily,
    });
};

export const listAdminUsers = async (req, res) => {
    const filter = {};
    if (req.query.role && ["citizen", "authority", "admin"].includes(req.query.role)) {
        filter.role = req.query.role;
    }
    if (req.query.q && String(req.query.q).trim()) {
        const regex = new RegExp(escapeRegex(String(req.query.q).trim()), "i");
        filter.$or = [{ name: regex }, { email: regex }];
    }

    const users = await User.find(filter).sort({ createdAt: -1 });
    res.json(users);
};

export const createStaffUser = async (req, res) => {
    const { name, email, phone, password, role } = req.body ?? {};
    const targetRole = ["authority", "admin", "citizen"].includes(role) ? role : "authority";

    if (typeof password !== "string" || password.length < 8) {
        throw badRequest("Password needs at least 8 characters");
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({
        name,
        email,
        phone,
        passwordHash,
        role: targetRole,
    });

    res.status(201).json({
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        isActive: user.isActive,
        createdAt: user.createdAt,
    });
};

export const toggleUserActive = async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
        throw badRequest("Invalid user ID");
    }
    if (req.params.id === req.user._id.toString()) {
        throw badRequest("You cannot deactivate your own account");
    }

    const user = await User.findById(req.params.id);
    if (!user) {
        return res.status(404).json({ message: "User not found" });
    }

    user.isActive = !user.isActive;
    await user.save();
    res.json(user);
};
