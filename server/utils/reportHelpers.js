import mongoose from "mongoose";
import { PUBLIC_STATUSES } from "../models/Report.js";

const { isValidObjectId } = mongoose;

export const escapeRegex = (str) => String(str).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const roundCoord = (n) => Math.round(Number(n) * 100) / 100;

export const parseCoordinates = (rawLocation) => {
    if (!rawLocation) return undefined;

    let parsed = rawLocation;
    if (typeof rawLocation === "string") {
        try {
            parsed = JSON.parse(rawLocation);
        } catch {
            const err = new Error("Invalid location format");
            err.status = 400;
            throw err;
        }
    }

    const coords = Array.isArray(parsed) ? parsed : parsed?.coordinates;
    if (!coords || (Array.isArray(coords) && coords.length === 0)) {
        return undefined;
    }

    if (!Array.isArray(coords) || coords.length !== 2) {
        const err = new Error("Location coordinates must be [longitude, latitude]");
        err.status = 400;
        throw err;
    }

    const lng = Number(coords[0]);
    const lat = Number(coords[1]);
    if (
        !Number.isFinite(lng) ||
        !Number.isFinite(lat) ||
        lng < -180 ||
        lng > 180 ||
        lat < -90 ||
        lat > 90
    ) {
        const err = new Error("Coordinates out of range");
        err.status = 400;
        throw err;
    }

    return { type: "Point", coordinates: [lng, lat] };
};

export const toPublicReport = (doc) => {
    const coords = doc.location?.coordinates;
    return {
        _id: doc._id,
        title: doc.title,
        description: doc.description,
        category: doc.category,
        severity: doc.severity,
        area: doc.area,
        status: doc.status,
        incidentAt: doc.incidentAt,
        createdAt: doc.createdAt,
        mediaCount: Array.isArray(doc.media) ? doc.media.length : 0,
        approxLocation:
            Array.isArray(coords) && coords.length === 2
                ? { type: "Point", coordinates: [roundCoord(coords[0]), roundCoord(coords[1])] }
                : null,
    };
};

export const toSanitizedTimeline = (history = []) =>
    history.map((item) => ({
        _id: item._id,
        fromStatus: item.fromStatus,
        toStatus: item.toStatus,
        createdAt: item.createdAt,
    }));

export const toTrackReport = (doc, history = []) => ({
    _id: doc._id,
    title: doc.title,
    category: doc.category,
    severity: doc.severity,
    area: doc.area,
    incidentAt: doc.incidentAt,
    status: doc.status,
    isAnonymous: doc.isAnonymous,
    mediaCount: Array.isArray(doc.media) ? doc.media.length : 0,
    rejectionReason: doc.status === "rejected" ? doc.rejectionReason : undefined,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
    timeline: toSanitizedTimeline(history),
});

export const toCitizenReportDetail = (doc, history = []) => ({
    _id: doc._id,
    title: doc.title,
    description: doc.description,
    category: doc.category,
    severity: doc.severity,
    area: doc.area,
    address: doc.address,
    location: doc.location?.coordinates?.length === 2 ? doc.location : null,
    media: doc.media ?? [],
    incidentAt: doc.incidentAt,
    status: doc.status,
    isAnonymous: doc.isAnonymous,
    rejectionReason: doc.status === "rejected" ? doc.rejectionReason : undefined,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
    timeline: toSanitizedTimeline(history),
});

export const toStaffReport = (doc, history = null, { includeReporterEmail = false } = {}) => {
    const isAnon = Boolean(doc.isAnonymous);
    const reporterObj =
        !isAnon && doc.reporter && typeof doc.reporter === "object"
            ? includeReporterEmail
                ? { _id: doc.reporter._id, name: doc.reporter.name, email: doc.reporter.email }
                : { _id: doc.reporter._id, name: doc.reporter.name }
            : null;

    const payload = {
        _id: doc._id,
        title: doc.title,
        description: doc.description,
        category: doc.category,
        severity: doc.severity,
        area: doc.area,
        address: doc.address,
        location: doc.location?.coordinates?.length === 2 ? doc.location : null,
        media: doc.media ?? [],
        incidentAt: doc.incidentAt,
        status: doc.status,
        isAnonymous: isAnon,
        reporter: reporterObj,
        reporterLabel: isAnon ? "Anonymous" : reporterObj?.name || "Registered Citizen",
        isSpam: Boolean(doc.isSpam),
        reviewedAt: doc.reviewedAt ?? null,
        rejectionReason: doc.status === "rejected" ? doc.rejectionReason : undefined,
        createdAt: doc.createdAt,
        updatedAt: doc.updatedAt,
    };

    if (history !== null) {
        payload.history = history.map((item) => ({
            _id: item._id,
            fromStatus: item.fromStatus,
            toStatus: item.toStatus,
            note: item.note ?? "",
            changedBy: item.changedBy
                ? {
                      _id: item.changedBy._id,
                      name: item.changedBy.name,
                      role: item.changedBy.role,
                  }
                : null,
            createdAt: item.createdAt,
        }));
    }

    return payload;
};

export const buildReportFilter = (query, allowedStatuses = PUBLIC_STATUSES) => {
    const filter = {};

    if (query.status && allowedStatuses.includes(query.status)) {
        filter.status = query.status;
    } else {
        filter.status = { $in: allowedStatuses };
    }

    if (query.category) {
        if (!isValidObjectId(query.category)) {
            const err = new Error("Invalid category ID");
            err.status = 400;
            throw err;
        }
        filter.category = query.category;
    }

    if (query.severity && ["low", "medium", "high"].includes(query.severity)) {
        filter.severity = query.severity;
    }

    if (query.anonymous === "true") filter.isAnonymous = true;
    if (query.anonymous === "false") filter.isAnonymous = false;
    if (query.hasMedia === "true") filter["media.0"] = { $exists: true };

    if (query.days) {
        const daysNum = Number(query.days);
        if (Number.isFinite(daysNum) && daysNum > 0) {
            filter.createdAt = { $gte: new Date(Date.now() - daysNum * 24 * 60 * 60 * 1000) };
        }
    } else if (query.from || query.to) {
        const range = {};
        if (query.from) {
            const fromDate = new Date(query.from);
            if (!Number.isNaN(fromDate.getTime())) range.$gte = fromDate;
        }
        if (query.to) {
            const toDate = new Date(query.to);
            if (!Number.isNaN(toDate.getTime())) {
                toDate.setHours(23, 59, 59, 999);
                range.$lte = toDate;
            }
        }
        if (Object.keys(range).length > 0) filter.createdAt = range;
    }

    if (query.q && String(query.q).trim()) {
        const regex = new RegExp(escapeRegex(String(query.q).trim()), "i");
        filter.$or = [{ title: regex }, { description: regex }, { area: regex }];
    }

    return filter;
};

export const getPagination = (query) => {
    const page = Math.max(1, Number.parseInt(query.page ?? "1", 10) || 1);
    const limit = Math.min(50, Math.max(1, Number.parseInt(query.limit ?? "10", 10) || 10));
    const skip = (page - 1) * limit;
    return { page, limit, skip };
};
