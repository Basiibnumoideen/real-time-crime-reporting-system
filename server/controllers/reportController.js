import mongoose from "mongoose";
import Category from "../models/Category.js";
import Report, { PUBLIC_STATUSES } from "../models/Report.js";
import StatusHistory from "../models/StatusHistory.js";
import { generateTrackingId, hashTrackingId, normalizeTrackingId } from "../utils/trackingId.js";
import { processAndStoreMedia } from "../utils/uploadMedia.js";
import { notifyAdminsOfPendingReport, notifyOnStatusChange } from "../utils/notify.js";
import {
    buildReportFilter,
    getPagination,
    parseCoordinates,
    toCitizenReportDetail,
    toPublicReport,
    toStaffReport,
    toTrackReport,
} from "../utils/reportHelpers.js";

const AUTHORITY_ALLOWED_TRANSITIONS = {
    approved: ["in_progress", "resolved"],
    in_progress: ["resolved"],
};

const badRequest = (message) => {
    const err = new Error(message);
    err.status = 400;
    return err;
};

const parseBoolean = (val) => val === true || val === "true" || val === "1";

export const createReport = async (req, res) => {
    const {
        title,
        category,
        description,
        incidentAt,
        severity,
        area,
        address,
        location: rawLocation,
        lat,
        lng,
        isAnonymous: rawAnonymous,
    } = req.body ?? {};

    if (!category || !mongoose.isValidObjectId(category)) {
        throw badRequest("Please select a valid category");
    }

    const catDoc = await Category.findOne({ _id: category, isActive: true });
    if (!catDoc) {
        throw badRequest("Selected category is not available");
    }

    const incidentDate = new Date(incidentAt);
    if (!incidentAt || Number.isNaN(incidentDate.getTime())) {
        throw badRequest("Please provide a valid incident date and time");
    }
    if (incidentDate.getTime() > Date.now() + 5 * 60 * 1000) {
        throw badRequest("Incident time cannot be in the future");
    }

    let geoLocation = parseCoordinates(rawLocation);
    if (!geoLocation && lat !== undefined && lng !== undefined && lat !== "" && lng !== "") {
        geoLocation = parseCoordinates([lng, lat]);
    }

    // Anonymous is forced if caller is unauthenticated
    const isAnonymous = req.user ? parseBoolean(rawAnonymous) : true;
    const media = await processAndStoreMedia(req.files);

    let trackingId = null;
    let trackingTokenHash = undefined;

    if (isAnonymous) {
        trackingId = generateTrackingId();
        trackingTokenHash = hashTrackingId(trackingId);
    }

    const reportData = {
        title,
        category: catDoc._id,
        description,
        incidentAt: incidentDate,
        severity,
        area,
        address,
        media,
        isAnonymous,
        reporter: isAnonymous ? null : req.user._id,
        status: "pending",
    };

    if (geoLocation) reportData.location = geoLocation;
    if (trackingTokenHash) reportData.trackingTokenHash = trackingTokenHash;

    const report = await Report.create(reportData);
    await StatusHistory.create({
        report: report._id,
        fromStatus: null,
        toStatus: "pending",
        changedBy: isAnonymous ? null : req.user._id,
        note: "Report submitted",
    });

    await notifyAdminsOfPendingReport(report);

    const populated = await Report.findById(report._id).populate("category", "name icon color");

    return res.status(201).json({
        report: toCitizenReportDetail(populated),
        trackingId,
    });
};

export const listPublicReports = async (req, res) => {
    const filter = buildReportFilter(req.query, PUBLIC_STATUSES);
    const { page, limit, skip } = getPagination(req.query);

    const [items, total] = await Promise.all([
        Report.find(filter)
            .populate("category", "name icon color")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit),
        Report.countDocuments(filter),
    ]);

    res.json({
        items: items.map(toPublicReport),
        pagination: {
            page,
            limit,
            total,
            pages: Math.max(1, Math.ceil(total / limit)),
        },
    });
};

export const listNearbyReports = async (req, res) => {
    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);
    const radiusKm = Number(req.query.radius ?? 5);

    if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
        throw badRequest("Valid lat and lng query parameters are required");
    }

    const allowedRadii = [1, 5, 10];
    const effectiveRadius = allowedRadii.includes(radiusKm) ? radiusKm : 5;

    const filter = {
        status: { $in: PUBLIC_STATUSES },
        location: {
            $near: {
                $geometry: { type: "Point", coordinates: [lng, lat] },
                $maxDistance: effectiveRadius * 1000,
            },
        },
    };

    if (req.query.category && mongoose.isValidObjectId(req.query.category)) {
        filter.category = req.query.category;
    }

    const items = await Report.find(filter)
        .populate("category", "name icon color")
        .limit(50);

    res.json({
        radiusKm: effectiveRadius,
        items: items.map(toPublicReport),
    });
};

export const trackReport = async (req, res) => {
    const normalized = normalizeTrackingId(req.params.trackingId);
    if (!/^SW-[A-Z0-9]{6}$/.test(normalized)) {
        return res.status(404).json({ message: "No report found for this ID." });
    }

    const hash = hashTrackingId(normalized);
    const report = await Report.findOne({ trackingTokenHash: hash }).populate("category", "name icon color");
    if (!report) {
        return res.status(404).json({ message: "No report found for this ID." });
    }

    const history = await StatusHistory.find({ report: report._id }).sort({ createdAt: 1 });
    return res.json(toTrackReport(report, history));
};

export const listMyReports = async (req, res) => {
    const { page, limit, skip } = getPagination(req.query);
    const filter = { reporter: req.user._id };

    if (req.query.status && ["pending", "approved", "in_progress", "resolved", "rejected"].includes(req.query.status)) {
        filter.status = req.query.status;
    }

    const [items, total, countsAgg] = await Promise.all([
        Report.find(filter)
            .populate("category", "name icon color")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit),
        Report.countDocuments(filter),
        Report.aggregate([
            { $match: { reporter: req.user._id } },
            { $group: { _id: "$status", count: { $sum: 1 } } },
        ]),
    ]);

    const counts = { total: 0, pending: 0, approved: 0, in_progress: 0, resolved: 0, rejected: 0 };
    for (const row of countsAgg) {
        counts[row._id] = row.count;
        counts.total += row.count;
    }

    res.json({
        items: items.map((doc) => toCitizenReportDetail(doc)),
        counts,
        pagination: {
            page,
            limit,
            total,
            pages: Math.max(1, Math.ceil(total / limit)),
        },
    });
};

export const listAuthorityReports = async (req, res) => {
    const filter = buildReportFilter(req.query, PUBLIC_STATUSES);
    const { page, limit, skip } = getPagination(req.query);

    let items;
    let total;

    if (req.query.sort === "severity") {
        const severityWeight = {
            $switch: {
                branches: [
                    { case: { $eq: ["$severity", "high"] }, then: 3 },
                    { case: { $eq: ["$severity", "medium"] }, then: 2 },
                    { case: { $eq: ["$severity", "low"] }, then: 1 },
                ],
                default: 0,
            },
        };
        const matchFilter = { ...filter };
        if (typeof matchFilter.category === "string") {
            matchFilter.category = new mongoose.Types.ObjectId(matchFilter.category);
        }

        const [aggIds, countTotal] = await Promise.all([
            Report.aggregate([
                { $match: matchFilter },
                { $addFields: { severityRank: severityWeight } },
                { $sort: { severityRank: -1, createdAt: -1 } },
                { $skip: skip },
                { $limit: limit },
                { $project: { _id: 1 } },
            ]),
            Report.countDocuments(filter),
        ]);
        total = countTotal;
        const idOrder = aggIds.map((d) => d._id);
        const docs = await Report.find({ _id: { $in: idOrder } })
            .populate("category", "name icon color")
            .populate("reporter", "name");
        const docMap = new Map(docs.map((d) => [d._id.toString(), d]));
        items = idOrder.map((id) => docMap.get(id.toString())).filter(Boolean);
    } else {
        const [docs, countTotal] = await Promise.all([
            Report.find(filter)
                .populate("category", "name icon color")
                .populate("reporter", "name")
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit),
            Report.countDocuments(filter),
        ]);
        items = docs;
        total = countTotal;
    }

    const countsAgg = await Report.aggregate([
        { $match: { status: { $in: PUBLIC_STATUSES } } },
        { $group: { _id: "$status", count: { $sum: 1 } } },
    ]);

    const counts = { approved: 0, in_progress: 0, resolved: 0, total: 0 };
    for (const row of countsAgg) {
        counts[row._id] = row.count;
        counts.total += row.count;
    }

    res.json({
        items: items.map((doc) => toStaffReport(doc)),
        counts,
        pagination: {
            page,
            limit,
            total,
            pages: Math.max(1, Math.ceil(total / limit)),
        },
    });
};

export const getReportById = async (req, res) => {
    const report = await Report.findById(req.params.id)
        .populate("category", "name icon color")
        .populate("reporter", "name email");

    if (!report) {
        return res.status(404).json({ message: "Report not found" });
    }

    const history = await StatusHistory.find({ report: report._id })
        .populate("changedBy", "name role")
        .sort({ createdAt: 1 });

    if (req.user.role === "admin") {
        return res.json(toStaffReport(report, history, { includeReporterEmail: true }));
    }

    if (req.user.role === "authority") {
        if (!PUBLIC_STATUSES.includes(report.status)) {
            return res.status(403).json({ message: "Not allowed to view unapproved reports" });
        }
        return res.json(toStaffReport(report, history, { includeReporterEmail: false }));
    }

    // Citizen can view only their own named report
    const isOwner = report.reporter && report.reporter._id.equals(req.user._id);
    if (!isOwner) {
        return res.status(403).json({ message: "Not allowed" });
    }

    return res.json(toCitizenReportDetail(report, history));
};

export const updateReportStatus = async (req, res) => {
    const { status: nextStatus, note } = req.body ?? {};
    const trimmedNote = typeof note === "string" ? note.trim() : "";

    if (!trimmedNote) {
        throw badRequest("A response note is required when updating status");
    }

    const report = await Report.findById(req.params.id)
        .select("+trackingTokenHash")
        .populate("category", "name icon color")
        .populate("reporter", "name");

    if (!report) {
        return res.status(404).json({ message: "Report not found" });
    }

    const allowedNext = AUTHORITY_ALLOWED_TRANSITIONS[report.status] ?? [];
    if (!allowedNext.includes(nextStatus)) {
        throw badRequest(`Cannot change status from ${report.status} to ${nextStatus}`);
    }

    const prevStatus = report.status;
    report.status = nextStatus;
    await report.save();

    await StatusHistory.create({
        report: report._id,
        fromStatus: prevStatus,
        toStatus: nextStatus,
        changedBy: req.user._id,
        note: trimmedNote,
    });

    await notifyOnStatusChange(report);

    const history = await StatusHistory.find({ report: report._id })
        .populate("changedBy", "name role")
        .sort({ createdAt: 1 });

    return res.json(toStaffReport(report, history));
};
