import User from "../models/user.model.js";

// Vérifier la suspension de l'utilisateur avant d'accéder aux routes
const checkSuspend = async (req, res, next) => {
  try {
    const userId = req.user?.id || req.user?._id;
    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({ message: "Utilisateur introuvable" });
    }

    // Suspension active
    if (user.isSuspended && user.suspendUntil && new Date() < new Date(user.suspendUntil)) {
      const blocked = ["POST", "PUT", "DELETE"];

      if (blocked.includes(req.method)) {
        return res.status(403).json({
          message: `Votre compte est suspendu jusqu'au ${new Date(
            user.suspendUntil
          ).toLocaleString("fr-FR")}.`,
        });
      }
    }

    // Débloquer automatiquement si la durée de suspension est écoulée
    if (user.isSuspended && user.suspendUntil && new Date() >= new Date(user.suspendUntil)) {
      user.isSuspended = false;
      user.suspendUntil = null;
      await user.save();
    }

    next();
  } catch (err) {
    res.status(500).json({ message: "Erreur serveur", error: err.message });
  }
};

export default checkSuspend;