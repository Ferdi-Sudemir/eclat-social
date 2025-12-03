import express from "express";
import { createPost, getAllPosts, getPostById, updatePost, deletePost, toggleLikePost, toggleBookmark, sharePost, reportPost, incrementViewCount, toggleRetweet, createQuoteRetweet, getFollowingPosts } from "../controllers/post.controller.js";

import verifyToken from "../middlewares/auth.js";
import checkSuspend from "../middlewares/checkSuspend.js";

const router = express.Router();

// Routes pour la création, mise à jour et suppression
router.post("/new", verifyToken, checkSuspend, createPost);
router.put("/:id", verifyToken, checkSuspend, updatePost);
router.delete("/:id", verifyToken, checkSuspend, deletePost);

// Routes pour les interactions
router.put("/:id/like", verifyToken, checkSuspend, toggleLikePost);
router.put("/:id/bookmark", verifyToken, checkSuspend, toggleBookmark);
router.post("/:id/share", verifyToken, checkSuspend, sharePost);
router.put("/:id/retweet", verifyToken, checkSuspend, toggleRetweet);
router.post("/:id/quote-retweet", verifyToken, checkSuspend, createQuoteRetweet);

// Routes pour la lecture et signalement
router.get("/all", getAllPosts);
router.get("/following", verifyToken, getFollowingPosts);
router.get("/:id", getPostById);
router.post("/:id/report", verifyToken, reportPost);
router.put("/:id/view", incrementViewCount);

export default router;