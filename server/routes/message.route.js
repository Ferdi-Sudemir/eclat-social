import { Router } from "express";
import verifyToken from "../middlewares/auth.js";
import { messageUpload } from "../controllers/upload.controller.js"; 
import { createMessage, getAllMessages, getMessageById, getMessagesByConversation, updateMessage, deleteMessage, markAsRead } from "../controllers/message.controller.js";


const router = Router();

// Route pour créer un message avec fichier (image/vidéo)
router.post("/new", verifyToken, messageUpload.single("attachment"), createMessage);

// Route pour récupérer tous les messages
router.get("/all", verifyToken, getAllMessages);

// Route pour récupérer un message par ID
router.get("/:id", verifyToken, getMessageById);

// Route pour récupérer les messages d'une conversation
router.get("/conversation/:conversationId", verifyToken, getMessagesByConversation);

// Route pour marquer une conversation comme lue
router.patch("/conversation/:conversationId/read", verifyToken, markAsRead);

// Route pour mettre à jour un message
router.put("/:id", verifyToken, updateMessage);

// Route pour supprimer un message
router.delete("/:id", verifyToken, deleteMessage);

export default router;
