import { Router } from "express";
import verifyToken from "../middlewares/auth.js";
import User from "../models/user.model.js";
import { register, login, getUserById, getUserByUsername, getUserPosts, getUserReplies, getUserMedia, getUserLikes, updateUser, followUser, toggleBookmark, addNotification, getNotifications, markNotificationAsRead, deleteNotification, getSuggestions, globalSearch, changePassword, getUserBookmarks } from "../controllers/user.controller.js";


const router = Router();

// Routes d'authentification
router.post("/register", register);
router.post("/login", login);

// Route pour changer le mot de passe
router.put("/change-password", verifyToken, changePassword);

// Routes pour le profil utilisateur
router.get("/me", verifyToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.id)
      .select("-password")
      .populate("notifications.from", "username fullName profileImg");

    if (!user)
      return res.status(404).json({ message: "Utilisateur introuvable." });

    res.json(user);
  } catch (err) {
    console.error("❌ /users/me erreur :", err.message);
    res.status(500).json({ message: "Erreur interne du serveur." });
  }
});

router.get("/username/:username", getUserByUsername);
router.get("/suggestions", verifyToken, getSuggestions);
router.get("/global/:query", verifyToken, globalSearch);

// Routes pour les notifications
router.get("/notify", verifyToken, async (req, res) => {
  req.params.id = req.user.id;
  return getNotifications(req, res);
});

router.get("/:id/notify", verifyToken, getNotifications);
router.post("/:id/notify", verifyToken, addNotification);
router.put("/:id/notify/read", verifyToken, markNotificationAsRead);
router.delete("/:id/notify", verifyToken, deleteNotification);

// Routes pour follow et bookmark
router.put("/:id/follow", verifyToken, followUser);
router.put("/:id/bookmark", verifyToken, toggleBookmark);

// Routes contenu utilisateur
router.get("/:id/posts", getUserPosts);
router.get("/:id/replies", getUserReplies);
router.get("/:id/media", getUserMedia);
router.get("/:id/likes", getUserLikes);
router.get("/:id/bookmarks", verifyToken, getUserBookmarks);

// Routes CRUD utilisateur (sadece self)
router.put("/:id", verifyToken, updateUser);
router.get("/:id", verifyToken, getUserById);  // Self veya public profile

export default router;