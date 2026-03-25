const express = require("express");
const ticketController = require("../controllers/ticketController");
const upload = require("../middleware/uploadMiddleware");

const router = express.Router();

router.get("/", ticketController.listTicketsPage);
router.get("/new", ticketController.newTicketPage);
router.post("/", upload.single("image"), ticketController.createTicket);
router.get("/:ticketId", ticketController.ticketDetailPage);
router.get("/:ticketId/edit", ticketController.editTicketPage);
router.post(
  "/:ticketId/update",
  upload.single("image"),
  ticketController.updateTicket
);
router.post("/:ticketId/delete", ticketController.deleteTicket);

module.exports = router;
