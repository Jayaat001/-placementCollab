const multer = require("multer");

// Driver errors meaning "the database can't be reached" (Atlas IP allow-list, network drop, TLS reset, etc.)
const DB_UNAVAILABLE = new Set([
  "MongoServerSelectionError",
  "MongooseServerSelectionError",
  "MongoNetworkError",
  "MongoNetworkTimeoutError",
  "MongoNotConnectedError",
  "MongoTopologyClosedError",
]);
const mongoose = require("mongoose");
const isDbUnavailable = (err) =>
  DB_UNAVAILABLE.has(err?.name) ||
  DB_UNAVAILABLE.has(err?.cause?.name) ||
  // While disconnected, Mongoose buffers queries and then throws "buffering timed out"
  (err?.name === "MongooseError" && /buffering timed out/i.test(err.message || "")) ||
  (process.env.NODE_ENV !== "test" && mongoose.connection.readyState !== 1 && !(err?.statusCode || err?.status));

// Maps known error kinds onto the contract error envelope
// eslint-disable-next-line no-unused-vars
const ErrorMiddleware = (err, req, res, next) => {
  let status = err.statusCode || err.status || 500;
  let message = err.message || "Internal Server Error";
  let errors = err.errors && !err.name?.includes("ValidationError") ? err.errors : undefined;

  if (isDbUnavailable(err)) {
    // Never leak raw driver/OpenSSL text to the UI; log one line instead of the whole topology dump
    if (process.env.NODE_ENV !== "test") console.error(`Database unreachable (${err.name}): ${err.cause?.message || err.message}`);
    return res.status(503).json({ success: false, message: "Database is temporarily unreachable. Please try again in a moment." });
  }

  if (err.name === "ValidationError" && err.errors) {
    status = 400;
    message = "Validation failed";
    errors = {};
    for (const [field, e] of Object.entries(err.errors)) errors[field] = e.message;
  } else if (err.name === "CastError") {
    status = 400;
    message = `Invalid value for ${err.path}`;
    errors = { [err.path]: message };
  } else if (err.code === 11000) {
    status = 409;
    const field = Object.keys(err.keyPattern || err.keyValue || {})[0] || "field";
    message = `Duplicate value for ${field}`;
    errors = { [field]: "Already exists" };
  } else if (err instanceof multer.MulterError) {
    status = 400;
    message = err.code === "LIMIT_FILE_SIZE" ? "File too large (max 5 MB)" : err.message;
  } else if (err.type === "entity.parse.failed") {
    status = 400;
    message = "Malformed JSON body";
  }

  if (status >= 500 && process.env.NODE_ENV !== "test") console.error("Backend Error:", err);

  const body = { success: false, message: status >= 500 && process.env.NODE_ENV === "production" ? "Internal Server Error" : message };
  if (errors && typeof errors === "object" && Object.keys(errors).length) body.errors = errors;
  res.status(status).json(body);
};

module.exports = ErrorMiddleware;
