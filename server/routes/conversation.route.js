import { Router } from "express";
import { createConversation, getAllConversations, getUserConversations, getConversationById, updateConversation, deleteConversation } from "../controllers/conversation.controller.js";

import verifyToken from "../middlewares/auth.js";

const router = Router();

// Gestion des conversations
router.post("/new", verifyToken, createConversation);
router.get("/all", verifyToken, getAllConversations);
// conversations de l'utilisateur
router.get("/user/:userId", verifyToken, getUserConversations);
router.get("/:id", verifyToken, getConversationById);
router.put("/:id", verifyToken, updateConversation);
router.delete("/:id", verifyToken, deleteConversation);

export default router;