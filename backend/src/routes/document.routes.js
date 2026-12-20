import { Router } from "express";
import * as documentController from "../controllers/document.controller.js";
import { authenticate } from "../middleware/authenticate.js";
import { uploadSingleFile } from "../middleware/upload.js";
import { validate } from "../middleware/validate.js";
import { documentIdSchema } from "../validators/document.validator.js";

const router = Router();

router.use(authenticate);

router.get("/", documentController.listDocuments);
router.post("/upload", uploadSingleFile, documentController.uploadDocument);
router.delete("/:id", validate({ params: documentIdSchema }), documentController.deleteDocument);

export default router;
