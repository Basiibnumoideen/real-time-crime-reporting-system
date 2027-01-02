import { Router } from "express";
import {
    createReport,
    getReportById,
    listAuthorityReports,
    listMyReports,
    listNearbyReports,
    listPublicReports,
    trackReport,
    updateReportStatus,
} from "../controllers/reportController.js";
import { authorize, optionalAuth, protect } from "../middleware/auth.js";
import { reportSubmitLimiter, trackLookupLimiter } from "../middleware/rateLimiter.js";
import { reportMediaUpload } from "../utils/uploadMedia.js";

const router = Router();

router.get("/public", listPublicReports);
router.get("/nearby", listNearbyReports);
router.get("/track/:trackingId", trackLookupLimiter, trackReport);
router.get("/my", protect, listMyReports);

router.post("/", reportSubmitLimiter, optionalAuth, reportMediaUpload, createReport);
router.get("/", protect, authorize("authority"), listAuthorityReports);
router.get("/:id", protect, getReportById);
router.patch("/:id/status", protect, authorize("authority"), updateReportStatus);

export default router;
