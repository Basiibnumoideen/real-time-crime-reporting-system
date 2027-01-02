import { Router } from "express";
import {
    createStaffUser,
    deleteAdminReport,
    getAdminStats,
    listAdminReports,
    listAdminUsers,
    reviewAdminReport,
    toggleUserActive,
} from "../controllers/adminController.js";
import { authorize, protect } from "../middleware/auth.js";

const router = Router();

router.use(protect, authorize("admin"));

router.get("/reports", listAdminReports);
router.patch("/reports/:id/review", reviewAdminReport);
router.delete("/reports/:id", deleteAdminReport);

router.get("/stats", getAdminStats);

router.get("/users", listAdminUsers);
router.post("/users", createStaffUser);
router.patch("/users/:id/toggle", toggleUserActive);

export default router;
