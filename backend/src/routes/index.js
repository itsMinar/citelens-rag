import { Router } from "express";
import authRoutes from "./auth.routes.js";
import documentRoutes from "./document.routes.js";
import healthRoutes from "./health.routes.js";
import queryRoutes from "./query.routes.js";

const router = Router();

router.use("/auth", authRoutes);
router.use("/documents", documentRoutes);
router.use("/queries", queryRoutes);
router.use("/health", healthRoutes);

export default router;
