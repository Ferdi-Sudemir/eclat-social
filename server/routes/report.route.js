import { Router } from "express";
import { createReport, getAllReports, getReportById, updateReport, deleteReport } from "../controllers/report.controller.js";

const router = Router();

router.post("/new", createReport);
router.get("/all", getAllReports);
router.get("/:id", getReportById);
router.put("/:id", updateReport);
router.delete("/:id", deleteReport);

export default router;
