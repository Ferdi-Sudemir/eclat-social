import { Router } from "express";
import verifyToken from "../middlewares/auth.js";
import { isAdmin } from "../middlewares/isAdmin.js";

// contrôleur utilisateur
import { getBannedWords, addBannedWord, deleteBannedWord, getAllUsers, toggleBan, toggleSuspend, adminUpdateUser, deleteUser, adminStats } from "../controllers/user.controller.js";


// contrôleur des signalements
import { getAllReports, resolveReport, deleteReport } from "../controllers/report.controller.js";

// contrôleur des publications (suppression par admin)
import { adminDeletePost } from "../controllers/post.controller.js";

// contrôleur des commentaires (suppression par admin)
import { adminDeleteComment } from "../controllers/comment.controller.js";

const router = Router();

// mots interdits
router.get("/banned-words", verifyToken, isAdmin, getBannedWords);
router.post("/banned-words", verifyToken, isAdmin, addBannedWord);
router.delete("/banned-words/:word", verifyToken, isAdmin, deleteBannedWord);

// utilisateurs
router.get("/users/all", verifyToken, isAdmin, getAllUsers);
router.put("/users/:id/ban", verifyToken, isAdmin, toggleBan);
router.put("/users/:id/suspend", verifyToken, isAdmin, toggleSuspend);
router.put("/users/:id/update", verifyToken, isAdmin, adminUpdateUser);
router.delete("/users/:id", verifyToken, isAdmin, deleteUser);

// signalements
router.get("/reports", verifyToken, isAdmin, getAllReports);
router.put("/reports/:id/resolve", verifyToken, isAdmin, resolveReport);
router.delete("/reports/:id", verifyToken, isAdmin, deleteReport);

// publications
router.delete("/posts/:postId", verifyToken, isAdmin, adminDeletePost);

// commentaires
router.delete("/comments/:id", verifyToken, isAdmin, adminDeleteComment);

// statistiques
router.get("/stats", verifyToken, isAdmin, adminStats);

export default router;
