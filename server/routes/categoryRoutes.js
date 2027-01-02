import { Router } from "express";
import {
    createCategory,
    listCategories,
    updateCategory,
} from "../controllers/categoryController.js";
import { authorize, protect } from "../middleware/auth.js";

const router = Router();

router.get("/", listCategories);
router.post("/", protect, authorize("admin"), createCategory);
router.patch("/:id", protect, authorize("admin"), updateCategory);

export default router;
