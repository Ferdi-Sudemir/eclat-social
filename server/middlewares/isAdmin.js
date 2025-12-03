// middlewares/isAdmin.js
export const isAdmin = (req, res, next) => {
  console.log("🧩 [isAdmin] req.user.role =", req.user?.role);

  if (!req.user || req.user.role !== "admin") {
    return res.status(403).json({ message: "Accès refusé : admin requis." });
  }

  next();
};
