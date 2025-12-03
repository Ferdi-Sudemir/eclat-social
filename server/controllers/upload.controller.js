// controllers/upload.controller.js
import { v4 as uuidv4 } from "uuid";
import { CloudinaryStorage } from "multer-storage-cloudinary";
import multer from "multer";
import cloudinary from "../config/cloudinary.js";

//  FONCTION POUR CRÉER UN STOCKAGE PAR DOSSIER 
const makeStorage = (folder) =>
  new CloudinaryStorage({
    cloudinary,
    params: {
      folder,
      resource_type: "auto",
      public_id: () => uuidv4(),
    },
  });

//  DIFFÉRENTS TYPES D'UPLOAD 
export const profileUpload = multer({
  storage: makeStorage("reseau_social_profiles"),
  limits: { fileSize: 50 * 1024 * 1024 },
});

export const coverUpload = multer({
  storage: makeStorage("reseau_social_covers"),
  limits: { fileSize: 50 * 1024 * 1024 },
});

export const messageUpload = multer({
  storage: makeStorage("reseau_social_messages"),
  limits: { fileSize: 50 * 1024 * 1024 },
});

export const postUpload = multer({
  storage: makeStorage("reseau_social_posts"),
  limits: { fileSize: 50 * 1024 * 1024 },
});

export const commentUpload = multer({
  storage: makeStorage("reseau_social_comments"),
  limits: { fileSize: 50 * 1024 * 1024 },
});

//  RÉPONSE APRÈS UPLOAD 
export const uploadResponse = (req, res) => {
  if (!req.file)
    return res.status(400).json({ message: "Aucun fichier téléchargé" });

  return res.json({
    message: "Fichier téléchargé avec succès",
    url: req.file.path,
    secure_url: req.file.path.replace("http://", "https://"),
    public_id: req.file.filename,
    type: req.file.mimetype.startsWith("video/") ? "video" : "image",
  });
};
