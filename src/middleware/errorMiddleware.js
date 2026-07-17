// src/middleware/errorMiddleware.js
export default function errorHandler(err, req, res, next) {
  // eslint-disable-next-line no-console
  console.error(err.stack);
  const status = res.statusCode && res.statusCode !== 200 ? res.statusCode : 500;
  res.status(status).json({
    error: err.message || "Internal Server Error",
    stack: process.env.NODE_ENV === "production" ? undefined : err.stack,
  });
}
