const { dynamoDocClient, s3Client } = require("../config/aws");
const { v4: uuidv4 } = require("uuid");

const TABLE_NAME = process.env.DYNAMODB_TABLE;
const BUCKET_NAME = process.env.AWS_S3_BUCKET;
const CATEGORIES = ["Standard", "VIP", "VVIP"];
const STATUSES = ["Upcoming", "Sold", "Cancelled"];

function validateTicketInput(body) {
  const errors = {};
  const quantity = Number(body.quantity);
  const pricePerTicket = Number(body.pricePerTicket);

  if (!body.eventName?.trim()) errors.eventName = "Event name is required.";
  if (!body.holderName?.trim()) errors.holderName = "Holder name is required.";
  if (!CATEGORIES.includes(body.category)) errors.category = "Invalid category.";
  if (!STATUSES.includes(body.status)) errors.status = "Invalid status.";
  if (!Number.isFinite(quantity) || quantity <= 0) errors.quantity = "Quantity must be > 0.";
  if (!Number.isFinite(pricePerTicket) || pricePerTicket <= 0) {
    errors.pricePerTicket = "Price per ticket must be > 0.";
  }
  return errors;
}

function calculateAmounts(category, quantity, pricePerTicket) {
  const totalAmount = quantity * pricePerTicket;
  let discountRate = 0;

  if (category === "VIP" && quantity >= 4) {
    discountRate = 0.1;
  }

  if (category === "VVIP" && quantity >= 2) {
    discountRate = 0.15;
  }

  const finalAmount = Number((totalAmount * (1 - discountRate)).toFixed(2));

  return {
    totalAmount,
    finalAmount,
    discountLabel: discountRate > 0 ? "Được giảm giá" : "Không giảm giá",
  };
}

function buildTicketPayload(body, meta) {
  const quantity = Number(body.quantity);
  const pricePerTicket = Number(body.pricePerTicket);
  const calc = calculateAmounts(body.category, quantity, pricePerTicket);

  return {
    ticketId: meta.ticketId,
    eventName: body.eventName,
    holderName: body.holderName,
    category: body.category,
    quantity,
    pricePerTicket,
    eventDate: body.eventDate,
    status: body.status,
    imageUrl: meta.imageUrl,
    totalAmount: calc.totalAmount,
    finalAmount: calc.finalAmount,
    discountLabel: calc.discountLabel,
    createdAt: meta.createdAt,
  };
}

function extractS3KeyFromUrl(imageUrl) {
  try {
    const url = new URL(imageUrl);
    let key = decodeURIComponent(url.pathname.replace(/^\/+/, ""));
    const bucketPrefix = `${BUCKET_NAME}/`;
    if (key.startsWith(bucketPrefix)) {
      key = key.substring(bucketPrefix.length);
    }
    return key;
  } catch (error) {
    return "";
  }
}

async function listTickets(status) {
  const result = await dynamoDocClient
    .scan({
      TableName: TABLE_NAME,
    })
    .promise();

  const items = result.Items || [];
  if (!status || status === "All") {
    return items;
  }

  return items.filter((item) => item.status === status);
}

async function getTicketById(ticketId) {
  const result = await dynamoDocClient
    .get({
      TableName: TABLE_NAME,
      Key: { ticketId },
    })
    .promise();
  return result.Item || null;
}

async function createTicket(ticket) {
  await dynamoDocClient
    .put({
      TableName: TABLE_NAME,
      Item: ticket
    })
    .promise();
  return ticket;
}

async function updateTicket(ticketId, updatedTicket) {
  const payload = {
    ...updatedTicket,
    ticketId,
  };
  await dynamoDocClient
    .put({
      TableName: TABLE_NAME,
      Item: payload,
    })
    .promise();
  return payload;
}

async function deleteTicket(ticketId) {
  const result = await dynamoDocClient
    .delete({
      TableName: TABLE_NAME,
      Key: { ticketId },
      ReturnValues: "ALL_OLD",
    })
    .promise();
  return result.Attributes || null;
}

async function uploadImage(file) {
  const key = `event-tickets/${uuidv4()}`;
  const result = await s3Client
    .upload({
      Bucket: BUCKET_NAME,
      Key: key,
      Body: file.buffer,
      ContentType: file.mimetype,
    })
    .promise();
  return {
    imageUrl: result.Location,
    key,
  };
}

async function deleteImageByUrl(imageUrl) {

  const key = extractS3KeyFromUrl(imageUrl);

  if (!key) {
    return;
  }

  await s3Client
    .deleteObject({
      Bucket: BUCKET_NAME,
      Key: key,
    })
    .promise();
}

module.exports = {
  CATEGORIES,
  STATUSES,
  validateTicketInput,
  calculateAmounts,
  buildTicketPayload,
  listTickets,
  getTicketById,
  createTicket,
  updateTicket,
  deleteTicket,
  uploadImage,
  deleteImageByUrl,
};
