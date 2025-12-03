import jwt from "jsonwebtoken";
import User from "../models/user.model.js";

// Middleware pour vérifier et décoder le token JWT
const verifyToken = async (req, res, next) => {
  try {
    // Récupération du token dans l'en-tête Authorization
    const authHeader = req.headers["authorization"];
    const token = authHeader && authHeader.split(" ")[1];

    console.log("[auth.js] En-tête Authorization :", authHeader);
    console.log("[auth.js] Token reçu :", token ? token.slice(0, 25) + "..." : "aucun");

    // Vérification de la présence du token
    if (!token) {
      return res.status(401).json({ message: "Aucun token fourni" });
    }

    // Décodage et vérification du token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    console.log("[auth.js] Token décodé :", decoded);

    // Recherche de l'utilisateur correspondant
    const user = await User.findById(decoded.id);
    if (!user) {
      return res.status(404).json({ message: "Utilisateur introuvable" });
    }

    // Refus d'accès si l'utilisateur est banni
    if (user.isBanned) {
      console.warn(`[auth.js] Accès refusé pour ${user.username} (banni)`);
      return res.status(403).json({
        message: "Votre compte a été banni. Accès refusé.",
      });
    }

    // Ajout de l'utilisateur à l'objet requête
    req.user = user;
    next();
  } catch (err) {
    console.error("[auth.js] Erreur JWT :", err.message);
    return res.status(403).json({ message: "Token invalide ou expiré" });
  }
};

// Export du middleware d'authentification
export default verifyToken;
