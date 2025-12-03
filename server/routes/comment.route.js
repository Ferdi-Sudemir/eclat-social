import express from "express";
import { createComment, getCommentsByPost, replyToComment, toggleLike, toggleBookmark, toggleRepost, quoteReplyComment, reportComment, updateComment, deleteComment, shareComment } from "../controllers/comment.controller.js";

import verifyToken from "../middlewares/auth.js";
import checkSuspend from "../middlewares/checkSuspend.js";
import Comment from "../models/comment.model.js";

const router = express.Router();

// Route admin pour récupérer tous les commentaires
router.get("/all", async (req, res) => {
  try {
    const comments = await Comment.find()
      .populate("user", "username fullName profileImg")
      .populate("post", "text")
      .sort({ createdAt: -1 });

    res.status(200).json(comments);
  } catch (error) {
    console.error("Erreur récupération des commentaires :", error);
    res.status(500).json({ message: "Erreur serveur", error: error.message });
  }
});

// Routes CRUD et récupération
router.post("/new", verifyToken, checkSuspend, createComment);
router.get("/post/:postId", verifyToken, getCommentsByPost);

// Routes réponses et citations
router.post("/:commentId/reply", verifyToken, checkSuspend, replyToComment);
router.post("/:commentId/quote-reply", verifyToken, checkSuspend, quoteReplyComment);

// Routes interactions
router.put("/:commentId/like", verifyToken, checkSuspend, toggleLike);
router.put("/:commentId/repost", verifyToken, checkSuspend, toggleRepost);
router.put("/:commentId/bookmark", verifyToken, checkSuspend, toggleBookmark);
router.post("/:commentId/share", verifyToken, checkSuspend, shareComment);

// Routes signalement, mise à jour et suppression
router.post("/:commentId/report", verifyToken, checkSuspend, reportComment);
router.put("/:commentId", verifyToken, checkSuspend, updateComment);
router.delete("/:commentId", verifyToken, checkSuspend, deleteComment);

export default router;