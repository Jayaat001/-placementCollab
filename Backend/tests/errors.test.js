const ErrorMiddleware = require("../src/middleware/ErrorMiddleware");

const run = (err) => {
  const res = { status: vi.fn().mockReturnThis(), json: vi.fn().mockReturnThis() };
  ErrorMiddleware(err, {}, res, () => {});
  return { status: res.status.mock.calls[0][0], body: res.json.mock.calls[0][0] };
};

describe("ErrorMiddleware — database unreachable", () => {
  const tlsText = "4C370000:error:0A000438:SSL routines:ssl3_read_bytes:tlsv1 alert internal error";

  it.each(["MongoServerSelectionError", "MongooseServerSelectionError", "MongoNetworkError", "MongoNotConnectedError"])(
    "%s → 503 with a friendly message and no driver/OpenSSL text",
    (name) => {
      const err = Object.assign(new Error(tlsText), { name });
      const { status, body } = run(err);
      expect(status).toBe(503);
      expect(body).toEqual({ success: false, message: "Database is temporarily unreachable. Please try again in a moment." });
      expect(JSON.stringify(body)).not.toMatch(/SSL|tlsv1|0A000438/);
    }
  );

  it("detects a wrapped network error via err.cause", () => {
    const err = Object.assign(new Error("wrapped"), { name: "Error", cause: Object.assign(new Error(tlsText), { name: "MongoNetworkError" }) });
    expect(run(err).status).toBe(503);
  });

  it("Mongoose 'buffering timed out' (DB never connected) → 503", () => {
    const err = Object.assign(new Error("Operation `users.findOne()` buffering timed out after 10000ms"), { name: "MongooseError" });
    expect(run(err).status).toBe(503);
  });

  it("other errors keep their existing mapping", () => {
    expect(run(Object.assign(new Error("x"), { name: "CastError", path: "id" })).status).toBe(400);
    expect(run(new Error("boom")).status).toBe(500);
  });
});
