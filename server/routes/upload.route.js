// routes/upload.route.js
import express from "express";
import {
  profileUpload,
  coverUpload,
  messageUpload,
  postUpload,
  commentUpload,
  uploadResponse
} from "../controllers/upload.controller.js";

const router = express.Router();

// Upload de la photo de profil
router.post("/profile", profileUpload.single("file"), uploadResponse);

// Upload de la photo de couverture
router.post("/cover", coverUpload.single("file"), uploadResponse);

// Upload des médias envoyés dans les messages (image/vidéo)
router.post("/message", messageUpload.single("file"), uploadResponse);

// Upload des médias pour les posts
router.post("/post", postUpload.single("file"), uploadResponse);

// Upload des médias pour les commentaires
router.post("/comment", commentUpload.single("file"), uploadResponse);

export default router;
