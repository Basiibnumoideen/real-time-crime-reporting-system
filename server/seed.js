import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import Category from "./models/Category.js";
import Report from "./models/Report.js";
import StatusHistory from "./models/StatusHistory.js";
import User from "./models/User.js";
import { generateTrackingId, hashTrackingId } from "./utils/trackingId.js";

const DEFAULT_CATEGORIES = [
    { name: "Theft", icon: "shopping-bag", color: "#EA580C" },
    { name: "Assault", icon: "shield-alert", color: "#991B1B" },
    { name: "Vandalism", icon: "hammer", color: "#7C3AED" },
    { name: "Harassment", icon: "user-x", color: "#DB2777" },
    { name: "Traffic", icon: "car", color: "#0D9488" },
    { name: "Suspicious Activity", icon: "eye", color: "#CA8A04" },
    { name: "Other", icon: "alert-circle", color: "#475569" },
];

const KOCHI_SPOTS = [
    { area: "MG Road", address: "Near MG Road Bus Stop, Ernakulam", coords: [76.281, 9.9675] },
    { area: "North Bridge", address: "North Railway Overbridge, Ward 12", coords: [76.2865, 9.9889] },
    { area: "Market Road", address: "Broadway Market Junction, Ernakulam", coords: [76.2768, 9.9784] },
    { area: "Marine Drive", address: "Marine Drive Walkway, Shanmugham Rd", coords: [76.2752, 9.9798] },
    { area: "Kaloor", address: "Kaloor Bus Stand Junction", coords: [76.2921, 9.9947] },
    { area: "Edappally", address: "Edappally Toll Junction, NH 66", coords: [76.3084, 10.0261] },
    { area: "Kadavanthra", address: "Kadavanthra Metro Crossing", coords: [76.2983, 9.9665] },
    { area: "Vyttila", address: "Vyttila Mobility Hub Approach Rd", coords: [76.3185, 9.9678] },
    { area: "Fort Kochi", address: "Princess Street, Fort Kochi", coords: [76.2428, 9.9658] },
    { area: "Panampilly Nagar", address: "Central Avenue Park, Panampilly Nagar", coords: [76.2941, 9.9589] },
    { area: "Palarivattom", address: "Palarivattom Bypass Signal", coords: [76.3055, 10.0014] },
    { area: "Kakkanad", address: "Infopark Expressway Gate", coords: [76.3461, 10.0112] },
];

const TEMPLATES = [
    {
        cat: "Theft",
        severity: "medium",
        title: "Chain snatching near bus stop",
        description: "Two individuals on a dark motorcycle snatched a commuter's bag near the main shelter and sped off.",
    },
    {
        cat: "Theft",
        severity: "high",
        title: "Locked scooter stolen from parking bay",
        description: "White two-wheeler parked outside the commercial complex disappeared between 6 PM and 8 PM.",
    },
    {
        cat: "Assault",
        severity: "high",
        title: "Late-evening altercation near bridge",
        description: "Three individuals were involved in a physical fight near the pedestrian steps. One person appeared injured.",
    },
    {
        cat: "Vandalism",
        severity: "low",
        title: "Shop shutter and signboard damaged",
        description: "Front rolling shutter and street lamp cover were smashed overnight by unidentified miscreants.",
    },
    {
        cat: "Harassment",
        severity: "high",
        title: "Commuters followed near college road",
        description: "Group on two-wheelers repeatedly obstructed pedestrians walking back from evening coaching classes.",
    },
    {
        cat: "Traffic",
        severity: "medium",
        title: "Signal malfunction causing near-miss",
        description: "Main four-way traffic signal is stuck on amber, causing dangerous cross-traffic congestion.",
    },
    {
        cat: "Suspicious Activity",
        severity: "low",
        title: "Unattended vehicle parked overnight",
        description: "Unregistered van parked near the residential lane entrance for over 18 hours with covered plates.",
    },
    {
        cat: "Other",
        severity: "low",
        title: "Broken streetlight creating blind spot",
        description: "Multiple streetlights along the pedestrian alley have been out for three days.",
    },
];

const jitterCoord = (val, range = 0.0045) =>
    Number((val + (Math.random() - 0.5) * range).toFixed(5));

await mongoose.connect(process.env.MONGO_URI);

const categoryMap = new Map();
for (const cat of DEFAULT_CATEGORIES) {
    const doc = await Category.findOneAndUpdate(
        { name: cat.name },
        { $set: { icon: cat.icon, color: cat.color }, $setOnInsert: { name: cat.name, isActive: true } },
        { upsert: true, returnDocument: "after" }
    );
    categoryMap.set(cat.name, doc._id);
}
console.log("Categories synced");

const staff = [
    ["admin", "Arun (Admin)", process.env.SEED_ADMIN_EMAIL, process.env.SEED_ADMIN_PASSWORD],
    ["authority", "SI Meera K.", process.env.SEED_AUTHORITY_EMAIL, process.env.SEED_AUTHORITY_PASSWORD],
];

const seededUsers = {};
for (const [role, name, email, password] of staff) {
    if (!email || !password || password.length < 8) {
        throw new Error(`Add the ${role} email and an 8+ character password to .env`);
    }
    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.findOneAndUpdate(
        { email },
        { $set: { passwordHash }, $setOnInsert: { name, role, isActive: true } },
        { upsert: true, returnDocument: "after" }
    );
    seededUsers[role] = user;
}

const demoCitizenPassword = process.env.SEED_CITIZEN_PASSWORD;
if (!demoCitizenPassword || demoCitizenPassword.length < 8) {
    throw new Error("Add SEED_CITIZEN_PASSWORD (8+ characters) to .env");
}
const citizenHash = await bcrypt.hash(demoCitizenPassword, 10);
const demoCitizen = await User.findOneAndUpdate(
    { email: "citizen@safewatch.test" },
    {
        $setOnInsert: {
            name: "Anjali Nair",
            email: "citizen@safewatch.test",
            phone: "9876543210",
            passwordHash: citizenHash,
            role: "citizen",
            isActive: true,
        },
    },
    { upsert: true, returnDocument: "after" }
);
console.log("Staff and demo citizen accounts ready");

const shouldReset = process.argv.includes("--reset");
if (shouldReset && process.env.NODE_ENV === "production") {
    throw new Error("--reset is blocked when NODE_ENV=production");
}
if (shouldReset) {
    await StatusHistory.deleteMany({});
    await Report.deleteMany({});
    console.log("Existing reports cleared");
}

const existingCount = await Report.countDocuments();
if (existingCount === 0) {
    const statuses = [
        ...Array(10).fill("pending"),
        ...Array(16).fill("approved"),
        ...Array(10).fill("in_progress"),
        ...Array(10).fill("resolved"),
        ...Array(4).fill("rejected"),
    ];

    const demoTrackId = "SW-7K2P9Q";

    for (let i = 0; i < statuses.length; i += 1) {
        const status = statuses[i];
        const tpl = TEMPLATES[i % TEMPLATES.length];
        const spot = KOCHI_SPOTS[i % KOCHI_SPOTS.length];
        const isAnonymous = i === 0 || i % 2 === 1;
        const createdAt = new Date(Date.now() - (i * 5 + 1) * 60 * 60 * 1000);
        const incidentAt = new Date(createdAt.getTime() - 45 * 60 * 1000);

        const rawId = i === 0 ? demoTrackId : isAnonymous ? generateTrackingId() : null;
        const reportPayload = {
            title: i === 0 ? "Chain snatching at MG Road bus stop" : `${tpl.title} (#${i + 1})`,
            category: categoryMap.get(tpl.cat),
            description: tpl.description,
            incidentAt,
            severity: tpl.severity,
            area: spot.area,
            address: spot.address,
            location: {
                type: "Point",
                coordinates: [jitterCoord(spot.coords[0]), jitterCoord(spot.coords[1])],
            },
            reporter: isAnonymous ? null : demoCitizen._id,
            isAnonymous,
            status: i === 0 ? "in_progress" : status,
            createdAt,
            updatedAt: createdAt,
        };

        if (rawId) {
            reportPayload.trackingTokenHash = hashTrackingId(rawId);
        }
        if (reportPayload.status === "rejected") {
            reportPayload.rejectionReason = "Duplicate submission for an already logged incident.";
        }
        if (reportPayload.status !== "pending") {
            reportPayload.reviewedBy = seededUsers.admin._id;
            reportPayload.reviewedAt = new Date(createdAt.getTime() + 15 * 60 * 1000);
        }

        const report = await Report.create(reportPayload);
        const finalStatus = report.status;

        const historyEntries = [
            {
                report: report._id,
                fromStatus: null,
                toStatus: "pending",
                changedBy: isAnonymous ? null : demoCitizen._id,
                note: "Report submitted",
                createdAt,
            },
        ];

        if (finalStatus === "rejected") {
            historyEntries.push({
                report: report._id,
                fromStatus: "pending",
                toStatus: "rejected",
                changedBy: seededUsers.admin._id,
                note: report.rejectionReason,
                createdAt: new Date(createdAt.getTime() + 15 * 60 * 1000),
            });
        } else if (finalStatus !== "pending") {
            historyEntries.push({
                report: report._id,
                fromStatus: "pending",
                toStatus: "approved",
                changedBy: seededUsers.admin._id,
                note: "Verified by moderator and routed to local authority.",
                createdAt: new Date(createdAt.getTime() + 15 * 60 * 1000),
            });
        }

        if (finalStatus === "in_progress" || finalStatus === "resolved") {
            historyEntries.push({
                report: report._id,
                fromStatus: "approved",
                toStatus: "in_progress",
                changedBy: seededUsers.authority._id,
                note: "Patrol unit dispatched to inspect nearby CCTV cameras.",
                createdAt: new Date(createdAt.getTime() + 40 * 60 * 1000),
            });
        }

        if (finalStatus === "resolved") {
            historyEntries.push({
                report: report._id,
                fromStatus: "in_progress",
                toStatus: "resolved",
                changedBy: seededUsers.authority._id,
                note: "Area secured and incident statement recorded.",
                createdAt: new Date(createdAt.getTime() + 120 * 60 * 1000),
            });
        }

        await StatusHistory.insertMany(historyEntries);
    }

    console.log(`Seeded 50 Kochi sample reports (Demo anonymous tracking ID: ${demoTrackId})`);
} else {
    console.log(`Skipped report seeding (${existingCount} reports already exist; pass --reset to reseed)`);
}

await mongoose.disconnect();
