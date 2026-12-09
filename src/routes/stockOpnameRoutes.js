const express = require("express");
const requireRole = require("../middleware/roleMiddleware");

const { getAll, create } = require("../controllers/stockOpnameController");
const sessionController = require("../controllers/stockOpnameSessionController");

const router = express.Router();

router.get("/", getAll);
router.post("/", requireRole("admin"), create);
router.get("/sessions", sessionController.getSessions);
router.get("/sessions/staff-summary", sessionController.getStaffSummary);
router.get("/history", sessionController.getFinalizedHistory);
router.post(
  "/sessions",
  requireRole("admin"),
  sessionController.createSession,
);
router.get("/sessions/:sessionId", sessionController.getSession);
router.get(
  "/sessions/:sessionId/audit",
  requireRole("admin"),
  sessionController.getAuditEvents,
);
router.patch(
  "/sessions/:sessionId",
  requireRole("admin"),
  sessionController.updateSession,
);
router.put(
  "/sessions/:sessionId/assignments",
  requireRole("admin"),
  sessionController.updateAssignments,
);
router.post(
  "/sessions/:sessionId/start",
  requireRole("admin"),
  sessionController.startSession,
);
router.post(
  "/sessions/:sessionId/items/:itemId/count",
  sessionController.saveCount,
);
router.post(
  "/sessions/:sessionId/submit",
  requireRole("admin"),
  sessionController.submitForReview,
);
router.post(
  "/sessions/:sessionId/request-revision",
  requireRole("admin"),
  sessionController.requestRevision,
);
router.post(
  "/sessions/:sessionId/finalize",
  requireRole("admin"),
  sessionController.finalizeSession,
);
router.post(
  "/sessions/:sessionId/cancel",
  requireRole("admin"),
  sessionController.cancelSession,
);

module.exports = router;