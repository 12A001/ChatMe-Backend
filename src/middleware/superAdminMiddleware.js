// src/middleware/superAdminMiddleware.js
export const superAdminMiddleware = (req, res, next) => {
  if (!req.user?.roles.includes("superadmin")) {
    res.status(403);
    throw new Error("Access denied: Superadmin only");
  }
  next();
};
