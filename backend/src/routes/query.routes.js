import { Router } from "express";
import * as queryController from "../controllers/query.controller.js";
import { authenticate } from "../middleware/authenticate.js";
import { queryLimiter } from "../middleware/rateLimiter.js";
import { validate } from "../middleware/validate.js";
import { querySchema } from "../validators/query.validator.js";

const router = Router();

router.use(authenticate);

router.post("/stream", queryLimiter, validate({ body: querySchema }), queryController.streamQuery);
router.post("/", queryLimiter, validate({ body: querySchema }), queryController.createQuery);

export default router;
