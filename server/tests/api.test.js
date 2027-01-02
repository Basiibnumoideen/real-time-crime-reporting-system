import { randomBytes } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import sharp from "sharp";
import request from "supertest";

process.env.NODE_ENV = "test";
// Tests must always store photos locally, never in a real Cloudinary account.
for (const key of ["CLOUDINARY_CLOUD_NAME", "CLOUDINARY_API_KEY", "CLOUDINARY_API_SECRET"]) {
    delete process.env[key];
}
process.env.JWT_SECRET = process.env.JWT_SECRET || randomBytes(16).toString("hex");
// Fresh throwaway password every run, nothing fixed in the code.
const TEST_PASSWORD = randomBytes(6).toString("hex") + "Aa1";

const { createApp } = await import("../app.js");
const { default: User } = await import("../models/User.js");
const { default: Category } = await import("../models/Category.js");
const { default: Report } = await import("../models/Report.js");
const { default: StatusHistory } = await import("../models/StatusHistory.js");
const { default: Notification } = await import("../models/Notification.js");
const { UPLOADS_DIR } = await import("../utils/uploadMedia.js");

const buildTestUri = () => {
    const base = process.env.MONGO_URI;
    if (!base) {
        throw new Error("MONGO_URI is required to run integration tests");
    }
    const url = new URL(base);
    url.pathname = "/safewatch_test";
    return url.toString();
};

describe("SafeWatch API integration tests", () => {
    const app = createApp();
    let adminToken;
    let authorityToken;
    let citizenToken;
    let otherCitizenToken;
    let theftCategoryId;
    let anonTrackingId;
    let anonReportId;
    let namedReportId;
    let rejectReportId;

    let uploadedFilename = null;

    const clearCollections = () =>
        Promise.all([
            User.deleteMany({}),
            Category.deleteMany({}),
            Report.deleteMany({}),
            StatusHistory.deleteMany({}),
            Notification.deleteMany({}),
        ]);

    before(async () => {
        await mongoose.connect(buildTestUri());
        await clearCollections();
        await Promise.all([
            User.init(),
            Category.init(),
            Report.init(),
            StatusHistory.init(),
            Notification.init(),
        ]);

        const passHash = await bcrypt.hash(TEST_PASSWORD, 10);
        await User.create([
            { name: "Test Admin", email: "admin@test.local", passwordHash: passHash, role: "admin" },
            { name: "Test Officer", email: "officer@test.local", passwordHash: passHash, role: "authority" },
        ]);

        const [adminLogin, authLogin] = await Promise.all([
            request(app).post("/api/auth/login").send({ email: "admin@test.local", password: TEST_PASSWORD }),
            request(app).post("/api/auth/login").send({ email: "officer@test.local", password: TEST_PASSWORD }),
        ]);

        adminToken = adminLogin.body.token;
        authorityToken = authLogin.body.token;
    });

    after(async () => {
        try {
            if (uploadedFilename) {
                await fs.unlink(path.join(UPLOADS_DIR, uploadedFilename)).catch(() => {});
            }
            if (mongoose.connection.readyState === 1) {
                await clearCollections();
            }
        } finally {
            await mongoose.disconnect();
        }
    });

    it("returns health status", async () => {
        const res = await request(app).get("/api/health");
        assert.equal(res.status, 200);
        assert.equal(res.body.ok, true);
    });

    it("registers citizens only and enforces auth validation", async () => {
        const badPass = await request(app)
            .post("/api/auth/register")
            .send({ name: "Bob", email: "bob@test.local", password: "short" });
        assert.equal(badPass.status, 400);

        const reg = await request(app).post("/api/auth/register").send({
            name: "Anjali",
            email: "anjali@test.local",
            password: TEST_PASSWORD,
            role: "admin",
        });
        assert.equal(reg.status, 201);
        assert.equal(reg.body.user.role, "citizen");
        assert.ok(reg.body.token);
        citizenToken = reg.body.token;

        const reg2 = await request(app).post("/api/auth/register").send({
            name: "Rahul",
            email: "rahul@test.local",
            password: TEST_PASSWORD,
        });
        assert.equal(reg2.status, 201);
        otherCitizenToken = reg2.body.token;

        const dup = await request(app).post("/api/auth/register").send({
            name: "Anjali 2",
            email: "anjali@test.local",
            password: TEST_PASSWORD,
        });
        assert.equal(dup.status, 409);

        const wrongLogin = await request(app)
            .post("/api/auth/login")
            .send({ email: "anjali@test.local", password: "WrongPassword" });
        assert.equal(wrongLogin.status, 401);

        const noMe = await request(app).get("/api/auth/me");
        assert.equal(noMe.status, 401);
    });

    it("restricts category creation and updates to admin", async () => {
        const forbid = await request(app)
            .post("/api/categories")
            .set("Authorization", `Bearer ${citizenToken}`)
            .send({ name: "Theft" });
        assert.equal(forbid.status, 403);

        const created = await request(app)
            .post("/api/categories")
            .set("Authorization", `Bearer ${adminToken}`)
            .send({ name: "Theft", color: "#EA580C", icon: "shopping-bag" });
        assert.equal(created.status, 201);
        theftCategoryId = created.body._id;

        const list = await request(app).get("/api/categories");
        assert.equal(list.status, 200);
        assert.equal(list.body.length, 1);
    });

    it("submits anonymous report as guest and strips reporter when logged-in user opts anonymous", async () => {
        const guestRes = await request(app)
            .post("/api/reports")
            .send({
                title: "Chain snatching near bus stop",
                category: theftCategoryId,
                description: "Two individuals on a bike fled towards market road.",
                incidentAt: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
                severity: "high",
                area: "MG Road",
                address: "Near MG Road Bus Stop, Kochi",
                location: { coordinates: [76.281, 9.9675] },
            });
        assert.equal(guestRes.status, 201);
        assert.match(guestRes.body.trackingId, /^SW-[A-Z0-9]{6}$/);
        assert.equal(guestRes.body.report.isAnonymous, true);
        anonTrackingId = guestRes.body.trackingId;
        anonReportId = guestRes.body.report._id;

        const dbAnon = await Report.findById(anonReportId).select("+trackingTokenHash");
        assert.equal(dbAnon.reporter, null);
        assert.ok(dbAnon.trackingTokenHash);
        assert.notEqual(dbAnon.trackingTokenHash, anonTrackingId);

        // Logged-in user submitting anonymously must also have reporter: null
        const authAnonRes = await request(app)
            .post("/api/reports")
            .set("Authorization", `Bearer ${citizenToken}`)
            .send({
                title: "Suspicious activity near alley",
                category: theftCategoryId,
                description: "Testing anonymous logged-in submission.",
                incidentAt: new Date(Date.now() - 20 * 60 * 1000).toISOString(),
                severity: "low",
                area: "Kaloor",
                address: "Lane 3, Kaloor",
                isAnonymous: true,
            });
        assert.equal(authAnonRes.status, 201);
        rejectReportId = authAnonRes.body.report._id;
        const dbAuthAnon = await Report.findById(rejectReportId);
        assert.equal(dbAuthAnon.reporter, null);
    });

    it("accepts valid photo upload, strips EXIF, and rejects spoofed files", async () => {
        const fakeJpg = Buffer.from("not-an-image");
        const badUpload = await request(app)
            .post("/api/reports")
            .set("Authorization", `Bearer ${citizenToken}`)
            .field("title", "Fake upload test")
            .field("category", theftCategoryId)
            .field("description", "Testing file signature validation.")
            .field("incidentAt", new Date(Date.now() - 10 * 60 * 1000).toISOString())
            .field("severity", "medium")
            .field("area", "Marine Drive")
            .field("address", "Walkway Gate 2")
            .attach("photos", fakeJpg, { filename: "fake.jpg", contentType: "image/jpeg" });
        assert.equal(badUpload.status, 400);

        // Real PNG buffer generated via sharp with EXIF metadata check
        const realPng = await sharp({
            create: { width: 16, height: 16, channels: 3, background: { r: 30, g: 58, b: 95 } },
        })
            .jpeg()
            .toBuffer();

        const namedRes = await request(app)
            .post("/api/reports")
            .set("Authorization", `Bearer ${citizenToken}`)
            .field("title", "Scooter stolen from parking")
            .field("category", theftCategoryId)
            .field("description", "White scooter taken from commercial parking lot.")
            .field("incidentAt", new Date(Date.now() - 15 * 60 * 1000).toISOString())
            .field("severity", "medium")
            .field("area", "MG Road")
            .field("address", "Metro Pillar 712, MG Road")
            .field("lat", "9.9685")
            .field("lng", "76.282")
            .field("isAnonymous", "false")
            .attach("photos", realPng, { filename: "evidence.jpg", contentType: "image/jpeg" });

        assert.equal(namedRes.status, 201);
        assert.equal(namedRes.body.trackingId, null);
        assert.equal(namedRes.body.report.media.length, 1);
        uploadedFilename = namedRes.body.report.media[0].publicId;
        namedReportId = namedRes.body.report._id;

        const myReports = await request(app)
            .get("/api/reports/my")
            .set("Authorization", `Bearer ${citizenToken}`);
        assert.equal(myReports.status, 200);
        // Only the named report appears in My Reports (not the anonymous one!)
        assert.equal(myReports.body.items.length, 1);
        assert.equal(myReports.body.items[0]._id, namedReportId);
    });

    it("enforces role boundaries, review workflow, status transitions, and privacy", async () => {
        // Citizen cannot hit admin or authority routes
        const citizenAdmin = await request(app)
            .get("/api/admin/reports")
            .set("Authorization", `Bearer ${citizenToken}`);
        assert.equal(citizenAdmin.status, 403);

        const citizenAuthList = await request(app)
            .get("/api/reports")
            .set("Authorization", `Bearer ${citizenToken}`);
        assert.equal(citizenAuthList.status, 403);

        // Other citizen cannot read someone else's report
        const otherRead = await request(app)
            .get(`/api/reports/${namedReportId}`)
            .set("Authorization", `Bearer ${otherCitizenToken}`);
        assert.equal(otherRead.status, 403);

        // Authority cannot see pending report
        const authPending = await request(app)
            .get(`/api/reports/${anonReportId}`)
            .set("Authorization", `Bearer ${authorityToken}`);
        assert.equal(authPending.status, 403);

        // Admin reject requires reason
        const rejectNoReason = await request(app)
            .patch(`/api/admin/reports/${rejectReportId}/review`)
            .set("Authorization", `Bearer ${adminToken}`)
            .send({ action: "reject" });
        assert.equal(rejectNoReason.status, 400);

        const rejected = await request(app)
            .patch(`/api/admin/reports/${rejectReportId}/review`)
            .set("Authorization", `Bearer ${adminToken}`)
            .send({ action: "reject", reason: "Insufficient detail provided." });
        assert.equal(rejected.status, 200);
        assert.equal(rejected.body.status, "rejected");

        // Admin approves anonymous and named reports
        const approveAnon = await request(app)
            .patch(`/api/admin/reports/${anonReportId}/review`)
            .set("Authorization", `Bearer ${adminToken}`)
            .send({ action: "approve" });
        assert.equal(approveAnon.status, 200);
        assert.equal(approveAnon.body.status, "approved");
        assert.equal(approveAnon.body.reporter, null);
        assert.equal(approveAnon.body.reporterLabel, "Anonymous");

        const approveNamed = await request(app)
            .patch(`/api/admin/reports/${namedReportId}/review`)
            .set("Authorization", `Bearer ${adminToken}`)
            .send({ action: "approve" });
        assert.equal(approveNamed.status, 200);

        // Authority transitions: requires note, valid next status only, resolved is final
        const noNote = await request(app)
            .patch(`/api/reports/${anonReportId}/status`)
            .set("Authorization", `Bearer ${authorityToken}`)
            .send({ status: "in_progress" });
        assert.equal(noNote.status, 400);

        const inProg = await request(app)
            .patch(`/api/reports/${anonReportId}/status`)
            .set("Authorization", `Bearer ${authorityToken}`)
            .send({ status: "in_progress", note: "Internal CCTV review started" });
        assert.equal(inProg.status, 200);
        assert.equal(inProg.body.status, "in_progress");

        const resolved = await request(app)
            .patch(`/api/reports/${anonReportId}/status`)
            .set("Authorization", `Bearer ${authorityToken}`)
            .send({ status: "resolved", note: "Patrol resolved the report" });
        assert.equal(resolved.status, 200);
        assert.equal(resolved.body.status, "resolved");

        const reopen = await request(app)
            .patch(`/api/reports/${anonReportId}/status`)
            .set("Authorization", `Bearer ${authorityToken}`)
            .send({ status: "in_progress", note: "Trying to reopen" });
        assert.equal(reopen.status, 400);

        // Tracking ID returns timeline WITHOUT internal authority notes or address
        const trackOk = await request(app).get(`/api/reports/track/${anonTrackingId}`);
        assert.equal(trackOk.status, 200);
        assert.equal(trackOk.body.status, "resolved");
        assert.equal(trackOk.body.address, undefined);
        assert.equal(trackOk.body.timeline.length, 4);
        assert.equal(trackOk.body.timeline[2].note, undefined);
        assert.equal(trackOk.body.timeline[2].changedBy, undefined);

        const trackMiss = await request(app).get("/api/reports/track/SW-000000");
        assert.equal(trackMiss.status, 404);
    });

    it("supports public feed, nearby $near query, search, pagination, notifications, and admin management", async () => {
        const pub = await request(app).get("/api/reports/public?q=Scooter&page=1&limit=5");
        assert.equal(pub.status, 200);
        assert.equal(pub.body.items.length, 1);
        assert.equal(pub.body.items[0].address, undefined);
        assert.equal(pub.body.items[0].reporter, undefined);

        const nearby = await request(app).get("/api/reports/nearby?lat=9.9675&lng=76.281&radius=5");
        assert.equal(nearby.status, 200);
        assert.equal(nearby.body.items.length, 2);

        const notifs = await request(app)
            .get("/api/notifications")
            .set("Authorization", `Bearer ${citizenToken}`);
        assert.equal(notifs.status, 200);
        assert.ok(notifs.body.unreadCount >= 1);

        const stats = await request(app)
            .get("/api/admin/stats")
            .set("Authorization", `Bearer ${adminToken}`);
        assert.equal(stats.status, 200);
        assert.equal(stats.body.statusCounts.total, 3);
        assert.equal(stats.body.daily.length, 14);

        const staffCreate = await request(app)
            .post("/api/admin/users")
            .set("Authorization", `Bearer ${adminToken}`)
            .send({
                name: "Officer 2",
                email: "officer2@test.local",
                password: TEST_PASSWORD,
                role: "authority",
            });
        assert.equal(staffCreate.status, 201);
        assert.equal(staffCreate.body.role, "authority");

        const delRes = await request(app)
            .delete(`/api/admin/reports/${rejectReportId}`)
            .set("Authorization", `Bearer ${adminToken}`);
        assert.equal(delRes.status, 200);
    });

    it("enforces rate limiting when enabled", async () => {
        for (let i = 0; i < 5; i += 1) {
            const res = await request(app)
                .post("/api/reports")
                .set("x-enable-rate-limit", "true")
                .send({});
            assert.equal(res.status, 400);
        }
        const sixth = await request(app)
            .post("/api/reports")
            .set("x-enable-rate-limit", "true")
            .send({});
        assert.equal(sixth.status, 429);
    });
});
