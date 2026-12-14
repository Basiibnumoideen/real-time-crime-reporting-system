import { Router } from "express";
import { listCategories, createCategory } from "../controllers/categoryController.js";
import { protect, authorize } from "../middleware/auth.js";

const router = Router();

router.get("/", listCategories);
router.post("/", protect, authorize("admin"), createCategory);

export default router;