const { v4: uuidv4 } = require("uuid");
const eventTicketService = require("../services/eventTicketService");

const { CATEGORIES, STATUSES } = eventTicketService;

const DEFAULT_TICKET = {
  eventName: "",
  holderName: "",
  category: "Standard",
  quantity: 1,
  pricePerTicket: 1,
  eventDate: "",
  status: "Upcoming",
  imageUrl: "",
};

function renderTicketForm(res, options) {
  const {
    title,
    mode,
    action,
    ticket,
    errors = {},
    statusCode,
  } = options;

  const renderView = () =>
    res.render("form", {
      title,
      mode,
      action,
      ticket,
      errors,
      categories: CATEGORIES,
      statuses: STATUSES,
    });

  if (statusCode) {
    res.status(statusCode);
  }

  return renderView();
}

async function listTicketsPage(req, res, next) {
  try {
    const selectedStatus = req.query.status || "All";
    const query = (req.query.q || "").trim();
    const tickets = await eventTicketService.listTickets(selectedStatus, query);

    return res.render("index", {
      tickets,
      query,
      selectedStatus,
      statuses: ["All", ...STATUSES],
    });
  } catch (error) {
    return next(error);
  }
}

async function ticketDetailPage(req, res, next) {
  try {
    const ticket = await eventTicketService.getTicketById(req.params.ticketId);

    if (!ticket) {
      return res.status(404).send("Ticket not found");
    }

    return res.render("detail", { ticket });
  } catch (error) {
    return next(error);
  }
}

function newTicketPage(req, res) {
  return renderTicketForm(res, {
    title: "Create Event Ticket",
    mode: "create",
    action: "/",
    ticket: DEFAULT_TICKET,
    errors: {},
  });
}

async function createTicket(req, res, next) {
  try {
    const errors = eventTicketService.validateTicketInput(req.body);
    if (!req.file) {
      errors.image = "Image is required.";
    }

    if (Object.keys(errors).length > 0) {
      return renderTicketForm(res, {
        title: "Create Event Ticket",
        mode: "create",
        action: "/",
        ticket: {
          ...DEFAULT_TICKET,
          ...req.body,
        },
        errors,
        statusCode: 400,
      });
    }

    const uploaded = await eventTicketService.uploadImage(req.file);
    const ticket = eventTicketService.buildTicketPayload(req.body, {
      ticketId: uuidv4(),
      imageUrl: uploaded.imageUrl,
      createdAt: new Date().toISOString(),
    });

    await eventTicketService.createTicket(ticket);
    return res.redirect("/");
  } catch (error) {
    return next(error);
  }
}

async function editTicketPage(req, res, next) {
  try {
    const ticket = await eventTicketService.getTicketById(req.params.ticketId);

    if (!ticket) {
      return res.status(404).send("Ticket not found");
    }

    return renderTicketForm(res, {
      title: "Edit Event Ticket",
      mode: "edit",
      action: `/${ticket.ticketId}/update`,
      ticket,
      errors: {},
    });
  } catch (error) {
    return next(error);
  }
}

async function updateTicket(req, res, next) {
  try {
    const existingTicket = await eventTicketService.getTicketById(req.params.ticketId);

    if (!existingTicket) {
      return res.status(404).send("Ticket not found");
    }

    const errors = eventTicketService.validateTicketInput(req.body);
    if (Object.keys(errors).length > 0) {
      return renderTicketForm(res, {
        title: "Edit Event Ticket",
        mode: "edit",
        action: `/${req.params.ticketId}/update`,
        ticket: {
          ...existingTicket,
          ...req.body,
        },
        errors,
        statusCode: 400,
      });
    }

    let imageUrl = existingTicket.imageUrl;

    if (req.file) {
      const uploaded = await eventTicketService.uploadImage(req.file);
      imageUrl = uploaded.imageUrl;

      if (existingTicket.imageUrl) {
        await eventTicketService.deleteImageByUrl(existingTicket.imageUrl);
      }
    }

    await eventTicketService.updateTicket(
      req.params.ticketId,
      eventTicketService.buildTicketPayload(req.body, {
        ticketId: req.params.ticketId,
        imageUrl,
        createdAt: existingTicket.createdAt || new Date().toISOString(),
      })
    );

    return res.redirect("/");
  } catch (error) {
    return next(error);
  }
}

async function deleteTicket(req, res, next) {
  try {
    const deleted = await eventTicketService.deleteTicket(req.params.ticketId);

    if (deleted && deleted.imageUrl) {
      await eventTicketService.deleteImageByUrl(deleted.imageUrl);
    }

    return res.redirect("/");
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  listTicketsPage,
  ticketDetailPage,
  newTicketPage,
  createTicket,
  editTicketPage,
  updateTicket,
  deleteTicket,
};
