
import User from "../models/user.model.js";
import Post from "../models/post.model.js";
import Comment from "../models/comment.model.js";
import NotificationService from "../services/notification.service.js";
import BannedWordsService from "../services/bannedWords.service.js";  
import userValidation from "../validations/user.validation.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { v2 as cloudinary } from "cloudinary";
import mongoose from "mongoose";
import Report from "../models/report.model.js";  



// Inscription d’un nouvel utilisateur
const register = async (req, res) => {
  try {
    const { body } = req;  // Récupère les données du formulaire depuis le body de la requête
    const { error } = userValidation(body).userCreate;  // Valide les données d'entrée avec le schéma de validation
    if (error) return res.status(401).json({ message: error.details[0].message });  // Retourne une erreur si la validation échoue

    // Contrôle de doublon pour l'email (empêche la création de comptes multiples avec le même email)
    const emailExists = await User.findOne({ email: body.email });
    if (emailExists) return res.status(400).json({ message: "L'utilisateur existe déjà." });

    // Contrôle de doublon pour le nom d'utilisateur (empêche la création de comptes multiples avec le même username)
    const usernameExists = await User.findOne({ username: body.username });
    if (usernameExists) return res.status(400).json({ message: "Ce nom d'utilisateur est déjà pris." });

    const user = new User(body);  // Crée une nouvelle instance du modèle User avec les données
    const newUser = await user.save();  // Sauvegarde l'utilisateur dans la base de données
    const safeUser = newUser.toObject();  // Convertit l'objet Mongoose en objet JavaScript pur
    delete safeUser.password;  // Supprime le mot de passe de la réponse pour des raisons de sécurité

    return res.status(201).json({  // Réponse de succès avec le statut 201 (Created)
      message: "Inscription réussie",
      user: safeUser  
    });
  } catch (err) {  // Gestion des erreurs inattendues (ex. problème de base de données)
    res.status(500).json({ message: "Erreur serveur", error: err.message });
  }
};

// Fonction pour la connexion d'un utilisateur existant
const login = async (req, res) => {
  try {
    const { email, password } = req.body;  // Récupère l'email et le mot de passe depuis le body
    if (!email || !password)  // Vérifie que les champs obligatoires sont fournis
      return res.status(400).json({ message: "L'email et le mot de passe sont obligatoires." });

    const user = await User.findOne({ email });  // Recherche l'utilisateur par email dans la base
    if (!user)  // Si l'utilisateur n'existe pas
      return res.status(404).json({ message: "Utilisateur non trouvé." });

    // Vérifier si le compte est banni (empêche la connexion des comptes bannis)
    if (user.isBanned) {
      console.warn(`Tentative de connexion d'un compte banni : ${user.username}`);  // Log pour le monitoring
      return res.status(403).json({
        message: "Votre compte a été banni. Connexion refusée.",
      });
    }

    // Vérifier le mot de passe avec bcrypt (comparaison hachée)
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch)  // Si le mot de passe ne correspond pas
      return res.status(400).json({ message: "Mot de passe incorrect." });

    // Générer le token JWT pour l'authentification (valable 12h)
    const token = jwt.sign(
      { id: user._id, email: user.email, role: user.role },  // Payload du token (ID, email, rôle)
      process.env.JWT_SECRET,  // Clé secrète pour signer le token
      { expiresIn: "12h" }  // Durée d'expiration du token
    );

    return res.status(200).json({  // Réponse de succès avec le token
      message: "Connexion réussie",
      token,
    });
  } catch (err) {  // Gestion des erreurs inattendues (ex. bcrypt failure)
    console.error("Erreur de connexion :", err);  // Log pour le débogage
    res.status(500).json({ message: "Erreur serveur", error: err.message });
  }
};

// Fonction pour changer le mot de passe d'un utilisateur connecté
const changePassword = async (req, res) => {
  try {
    const userId = req.user.id;  // Récupère l'ID de l'utilisateur depuis le token JWT (middleware auth)
    const { oldPassword, newPassword } = req.body;  // Récupère l'ancien et nouveau mot de passe

    if (!oldPassword || !newPassword)  // Vérifie que les champs obligatoires sont fournis
      return res.status(400).json({ message: "Les deux mots de passe sont requis." });

    const user = await User.findById(userId);  // Recherche l'utilisateur par ID
    if (!user) return res.status(404).json({ message: "Utilisateur introuvable." });  // Si l'utilisateur n'existe pas

    // Vérifie que l'ancien mot de passe est correct
    const isMatch = await bcrypt.compare(oldPassword, user.password);
    if (!isMatch)  // Si l'ancien mot de passe ne correspond pas
      return res.status(400).json({ message: "Ancien mot de passe incorrect." });

    user.password = newPassword;  // Met à jour le mot de passe (bcrypt hachera automatiquement via pre-save hook)
    await user.save();  // Sauvegarde les modifications dans la base de données

    res.status(200).json({ message: "Mot de passe modifié avec succès." });  // Réponse de succès
  } catch (err) {  // Gestion des erreurs inattendues (ex. bcrypt ou DB error)
    console.error("Erreur changement mot de passe :", err);  // Log pour le débogage
    res.status(500).json({ message: "Erreur serveur", error: err.message });
  }
};



// Read (Retrieval)
// Récupérer tous les utilisateurs
const getAllUsers = async (req, res) => {
  try {
    // Contrôle d'authentification : vérifie si l'utilisateur est connecté et admin (via middleware req.user)
    if (!req.user || req.user.role !== 'admin') {
      return res.status(403).json({ message: "Accès refusé : administrateur requis." });
    }

    // Recherche tous les utilisateurs dans la base de données, en excluant le mot de passe pour la sécurité
    const users = await User.find().select("-password");
    // Retourne la liste des utilisateurs en JSON avec statut 200 (OK)
    res.status(200).json(users);
  } catch (err) {
    // Gestion des erreurs (ex. problème de connexion DB) : retourne un statut 500 avec le message d'erreur
    res.status(500).json({ message: "Erreur serveur", error: err.message });
  }
};


// Récupérer les suggestions d’utilisateurs à suivre 3
const getSuggestions = async (req, res) => {
  console.log("[getSuggestions] DÉBUT");
  console.log("[getSuggestions] req.user =", req.user);
  try {
    if (!req.user || !req.user.id) {
      console.log("Aucun utilisateur authentifié !");
      return res.status(401).json({ message: "Non authentifié" });
    }

    const currentUser = await User.findById(req.user.id);
    if (!currentUser) {
      console.log("Utilisateur introuvable !");
      return res.status(404).json({ message: "Utilisateur introuvable" });
    }

    console.log("[getSuggestions] Utilisateur courant :", currentUser.username);

    const excludedIds = [currentUser._id, ...(currentUser.following || [])];
    console.log("[getSuggestions] Excluded IDs:", excludedIds);

    const suggestions = await User.aggregate([
      { $match: { _id: { $nin: excludedIds } } },
      { $sample: { size: 3 } },
      { $project: { fullName: 1, username: 1, profileImg: 1 } },
    ]);

    console.log("[getSuggestions] Suggestions trouvées:", suggestions);
    return res.status(200).json(suggestions);
  } catch (err) {
    console.error("[getSuggestions] Erreur complète:", err);
    return res.status(500).json({ message: err.message || "Erreur interne du serveur" });
  }
};

// Détails d’un utilisateur (supporte aussi /me)
const getUserById = async (req, res) => {
  try {
    const userId = req.params.id || req.user?.id;

    const user = await User.findById(userId)
      .select("-password")
      .populate({
        path: "notifications.from",
        select: "username fullName profileImg",
      });

    if (!user) {
      return res
        .status(404)
        .json({ message: "Utilisateur introuvable." });
    }

    res.status(200).json(user);
  } catch (err) {
    console.error("Erreur getUserById:", err);
    res
      .status(500)
      .json({ message: "Erreur serveur", error: err.message });
  }
};

// Récupérer un utilisateur par son nom d’utilisateur
const getUserByUsername = async (req, res) => {
  try {
    const { username } = req.params;
    const user = await User.findOne({
      username: { $regex: new RegExp(`^${username}$`, "i") },
    }).select("-password");

    if (!user) return res.status(404).json({ message: "Utilisateur introuvable." });
    res.status(200).json(user);
  } catch (err) {
    res.status(500).json({ message: "Erreur serveur", error: err.message });
  }
};

// Récupérer les publications d’un utilisateur
const getUserPosts = async (req, res) => {
  try {
    const param = req.params.id;

    const user = mongoose.Types.ObjectId.isValid(param)
      ? await User.findById(param)
      : await User.findOne({
          username: { $regex: new RegExp(`^${param}$`, "i") },
        });

    if (!user) return res.status(404).json({ message: "Utilisateur introuvable." });

    const posts = await Post.find({ author: user._id })
      .populate("author", "username fullName profileImg followers")
      .populate({
        path: "comments",
        populate: { path: "user", select: "username fullName profileImg" },
      })
      .populate({
        path: "quotedPost",
        populate: { path: "author", select: "username fullName profileImg followers" },
      })
      .sort({ createdAt: -1 })
      .limit(20);

    const fallbackAuthor = {
      username: user.username || "anonyme",
      fullName: user.fullName || "Utilisateur inconnu",
      profileImg: user.profileImg || "",
      followers: user.followers || [],
    };

    const postsWithFallback = posts.map((post) => {
      const postObj = post.toObject();
      if (!postObj.author) postObj.author = fallbackAuthor;
      return postObj;
    });

    return res.status(200).json(postsWithFallback);
  } catch (error) {
    res.status(500).json({ message: "Erreur serveur", error: error.message });
  }
};

// Récupérer les réponses (commentaires) d’un utilisateur
const getUserReplies = async (req, res) => {
  try {
    const param = req.params.id;

    const user = mongoose.Types.ObjectId.isValid(param)
      ? await User.findById(param)
      : await User.findOne({ username: { $regex: new RegExp(`^${param}$`, "i") } });

    if (!user) return res.status(404).json({ message: "Utilisateur introuvable." });

    let replies = await Comment.find({ user: user._id })
      .populate("user", "fullName username profileImg")
      .populate({
        path: "post",
        select: "text img video embedUrl attachments author createdAt quotedPost",
        populate: [
          {
            path: "author",
            select: "fullName username profileImg"
          },
          {
            path: "quotedPost",
            populate: {
              path: "author",
              select: "fullName username profileImg"
            }
          }
        ]
      })
      .sort({ createdAt: -1 });

    replies = replies.filter(r => r.post !== null);

    res.status(200).json(replies);
  } catch (err) {
    console.error("❌ getUserReplies error:", err);
    res.status(500).json({ message: "Erreur serveur", error: err.message });
  }
};

// Récupérer les médias (images ou vidéos) d’un utilisateur
const getUserMedia = async (req, res) => {
  try {
    const param = req.params.id;
    const { type } = req.query;

    if (!type) return res.status(400).json({ message: "Type (image/video) requis." });

    const user = mongoose.Types.ObjectId.isValid(param)
      ? await User.findById(param)
      : await User.findOne({ username: { $regex: new RegExp(`^${param}$`, "i") } });

    if (!user) return res.status(404).json({ message: "Utilisateur introuvable." });

    let mediaPosts = await Post.find({
      author: user._id,
      [type === "image" ? "img" : "video"]: { $ne: null },
    })
      .populate("author")
      .sort({ createdAt: -1 });

    mediaPosts = mediaPosts.map((p) => ({
      ...p.toObject(),
      media: p[type] ? { type, url: p[type] } : p.media,
    }));

    res.status(200).json(mediaPosts || []);
  } catch (err) {
    res.status(500).json({ message: "Erreur serveur", error: err.message });
  }
};

// Récupérer les publications likées par un utilisateur
const getUserLikes = async (req, res) => {
  try {
    const param = req.params.id;

    const user = mongoose.Types.ObjectId.isValid(param)
      ? await User.findById(param)
      : await User.findOne({ username: { $regex: new RegExp(`^${param}$`, "i") } });

    if (!user) return res.status(404).json({ message: "Utilisateur introuvable." });

    const likedPosts = await Post.find({ likes: user._id })
      .populate("author")
      .sort({ createdAt: -1 });

    res.status(200).json(likedPosts);
  } catch (err) {
    res.status(500).json({ message: "Erreur serveur", error: err.message });
  }
};

// Récupérer les publications enregistrées (bookmarks)
const getUserBookmarks = async (req, res) => {
  try {
    const userId = req.params.id;
    const user = await User.findById(userId)
      .populate({
        path: "bookmarks",
        populate: { path: "author", select: "username fullName profileImg" },
      })
      .select("bookmarks");

    if (!user) {
      return res.status(404).json({ message: "Utilisateur introuvable." });
    }

    res.status(200).json(user.bookmarks || []);
  } catch (err) {
    console.error("❌ getUserBookmarks error:", err);
    res.status(500).json({ message: "Erreur serveur", error: err.message });
  }
};



// Recherche globale (posts/users/trends)
const globalSearch = async (req, res) => {
  try {
    const { query } = req.params;
    const { type = "all", mode = "latest", limit = 10 } = req.query;

    let results = { posts: [], users: [], trends: [] };

    if (type === "all" || type === "users") {
      let userQuery = query.trim();
      let usernameRegex = new RegExp(userQuery, "i");
      let fullNameRegex = new RegExp(userQuery, "i");

      const userIds = await User.distinct("_id", {
        $or: [{ username: usernameRegex }, { fullName: fullNameRegex }],
      });

      results.users = await User.find({ _id: { $in: userIds } }).select("-password").limit(parseInt(limit));
    }

    if (type === "all" || type === "posts") {
      const postRegex = new RegExp(query, "i");

      results.posts = await Post.aggregate([
        { $match: { $or: [{ text: postRegex }] } },
        { $group: { _id: "$_id", doc: { $first: "$$ROOT" } } },
        { $replaceRoot: { newRoot: "$doc" } },
        {
          $lookup: {
            from: "users",
            localField: "author",
            foreignField: "_id",
            as: "author",
            pipeline: [{ $project: { username: 1, fullName: 1, profileImg: 1, followers: 1 } }],
          },
        },
        { $unwind: { path: "$author", preserveNullAndEmptyArrays: true } },
        { $addFields: { likeCount: { $size: "$likes" } } },  // Fix: Like sayısını hesapla
        { $sort: mode === "popular" ? { likeCount: -1 } : { createdAt: -1 } },  // Fix: Uzunluğa göre sort
        { $limit: parseInt(limit) },
      ]);
    }

    if (type === "all" || type === "trends") {
      const allTrends = ["#IA — 25K", "#Paris — 12K", "#React — 9K", "#Climat — 7K", "#Espace — 15K"];
      results.trends = allTrends.filter((trend) => trend.toLowerCase().includes(query.toLowerCase()));
    }

    res.json(results);
  } catch (err) {
    console.error("Erreur globalSearch :", err.message);
    res.status(500).json({ message: "Erreur interne du serveur" });
  }
};

// Update & Interactions
// Mise à jour du profil utilisateur
const updateUser = async (req, res) => {
  try {
    const { id } = req.params;

    // Vérification des permissions (seul l'utilisateur ou un admin peut modifier ce profil)
    if (req.user._id.toString() !== id.toString() && req.user.role !== "admin") {
      return res.status(401).json({ message: "Non autorisé" });
    }

    const { body } = req;

    // Champs autorisés pour un utilisateur normal
    const allowed = [
      "fullName",
      "username",
      "email",
      "bio",
      "link",
      "profileImg",
      "coverImg"
    ];

    const updates = {};
    allowed.forEach((f) => {
      if (body[f] !== undefined) updates[f] = body[f];
    });

    const user = await User.findById(id);
    if (!user) return res.status(404).json({ message: "Utilisateur introuvable" });

    // Vérification de l'unicité de l'email
    if (updates.email) {
      const exist = await User.findOne({ email: updates.email, _id: { $ne: id } });
      if (exist) return res.status(400).json({ message: "Email déjà utilisé" });
    }

    // Vérification de l'unicité du nom d'utilisateur
    if (updates.username) {
      const exist = await User.findOne({ username: updates.username, _id: { $ne: id } });
      if (exist) return res.status(400).json({ message: "Nom d'utilisateur déjà pris" });
    }

    // Application sécurisée des modifications
    Object.assign(user, updates);

    const updated = await user.save();
    const safe = updated.toObject();
    delete safe.password;

    return res.status(200).json(safe);

  } catch (err) {
    console.error("[updateUser] Error:", err);
    return res.status(500).json({ message: "Erreur serveur" });
  }
};

// Suivre / se désuivre
const followUser = async (req, res) => {
  try {
    const targetId = req.params.id;
    const currentUserId = req.user.id || req.user._id;

    if (targetId === currentUserId)
      return res.status(400).json({ message: "Vous ne pouvez pas vous suivre vous-même." });

    const targetUser = await User.findById(targetId);
    const currentUser = await User.findById(currentUserId);
    if (!targetUser || !currentUser) return res.status(404).json({ message: "Utilisateur introuvable." });

    const isFollowing = currentUser.following.includes(targetId);
    if (isFollowing) {
      currentUser.following.pull(targetId);
      targetUser.followers.pull(currentUserId);
    } else {
      currentUser.following.push(targetId);
      targetUser.followers.push(currentUserId);
    }

    await currentUser.save();
    await targetUser.save();

    if (!isFollowing) {
      const notif = {
        type: "follow",
        from: currentUserId,
        meta: { followerId: currentUserId }  
      };
      const added = await NotificationService.add(targetUser._id.toString(), notif, req.app.get("io"));
    }
    res.status(200).json({
      message: isFollowing
        ? `Vous avez cessé de suivre ${targetUser.username}.`
        : `Vous suivez maintenant ${targetUser.username}.`
    });  
  } catch (err) { 
    res.status(500).json({ message: "Erreur serveur", error: err.message });
  }
}; 

// Ajouter / Retirer un post des favoris
const toggleBookmark = async (req, res) => {
  try {
    const { postId } = req.body;
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: "Utilisateur introuvable." });

    user.bookmarks.includes(postId) ? user.bookmarks.pull(postId) : user.bookmarks.push(postId);

    await user.save();
    res.status(200).json({ bookmarks: user.bookmarks });
  } catch (err) {
    res.status(500).json({ message: "Erreur serveur", error: err.message });
  }
};

// Notifications
// Ajouter une notification (générique)
const addNotification = async (req, res) => {
  try {
    const { type, from, meta } = req.body;
    const targetUserId = req.params.id;

    const allowedTypes = ["follow", "like", "comment", "message", "mention"];
    if (!allowedTypes.includes(type))
      return res.status(400).json({ message: "Type de notification invalide." });

    const addedNotif = await NotificationService.add(targetUserId, { type, from, meta }, req.app.get("io"));

    if (addedNotif) {
      return res.status(200).json({ message: "Notification ajoutée avec succès.", notification: addedNotif });
    }

    res.status(200).json({ message: "Notification déjà existante ou non ajoutée." });
  } catch (err) {
    res.status(500).json({ message: "Erreur serveur", error: err.message });
  }
};

// Récupérer les notifications 
const getNotifications = async (req, res) => {
  try {
    const userId = req.params.id || req.user.id;
    const { limit = 50, skip = 0 } = req.query;  // Pagination ekle
    const notifications = await NotificationService.get(userId, { limit: parseInt(limit), skip: parseInt(skip) });
    res.status(200).json(notifications);
  } catch (err) {
    res.status(500).json({ message: "Erreur serveur", error: err.message });
  }
};

// Marquer une ou toutes les notifications comme lues
const markNotificationAsRead = async (req, res) => {
  try {
    const targetUserId = req.user.id;
    const { notifId, markAll } = req.body;

    const result = await NotificationService.markAsRead(targetUserId, { notifId, markAll });

    if (!result) return res.status(404).json({ message: "Notification introuvable." });

    res.status(200).json(result);
  } catch (err) {
    res.status(500).json({ message: "Erreur serveur", error: err.message });
  }
};

// Supprimer une notification
const deleteNotification = async (req, res) => {
  try {
    const targetUserId = req.params.id;
    const { notifId } = req.body;
    if (!notifId) return res.status(400).json({ message: "notifId requis." });

    const notifications = await NotificationService.delete(targetUserId, notifId);

    if (!notifications) return res.status(404).json({ message: "Notification introuvable." });

    res.status(200).json({ message: "Notification supprimée.", notifications });
  } catch (err) {
    res.status(500).json({ message: "Erreur serveur", error: err.message });
  }
};

// Admin Actions
// Bannir / Débannir un utilisateur 
const toggleBan = async (req, res) => {
  try {
    const { banned, reason } = req.body;

    if (typeof banned !== "boolean")
      return res.status(400).json({ message: "'banned' must be boolean" });

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { isBanned: banned },
      { new: true }
    );

    if (!user)
      return res.status(404).json({ message: "Utilisateur introuvable." });

    const io = req.app.get("io");

    if (io) {
      const notifMessage = banned
        ? (reason || "Votre compte a été banni.")
        : "Votre bannissement a été levé.";

      // Socket emit (notification handler yakalar, ama DB'ye kaydetme—sadece temporary/popup)
      io.to(user._id.toString()).emit("notification", {
        type: banned ? "banned" : "unbanned",
        message: notifMessage,
        createdAt: new Date(),
      });

      if (banned) {
        io.to(user._id.toString()).emit("forceLogout", {
          message: "Compte banni",
        });
      }
    }

    res.json({
      message: `Utilisateur ${banned ? "banni" : "débanni"} avec succès.`,
      user,
    });
  } catch (err) {
    res.status(500).json({ message: "Erreur serveur", error: err.message });
  }
};




// Suspendre / Désuspendre un utilisateur 
const toggleSuspend = async (req, res) => {
  try {
    const { suspended, days = 7, message } = req.body;

    if (typeof suspended !== "boolean")
      return res.status(400).json({ message: "'suspended' must be boolean" });

    const suspendUntil = suspended ? new Date(Date.now() + days * 86400000) : null;

    const user = await User.findById(req.params.id);  // Instance için
    if (!user) return res.status(404).json({ message: "Utilisateur non trouvé." });

    user.isSuspended = suspended;
    user.suspendUntil = suspendUntil;
    await user.save();

    const io = req.app.get("io");
    const notifType = suspended ? "suspended" : "unsuspended";
    const notifMessage = suspended
      ? (message || "Votre compte a été suspendu.")
      : "Votre suspension a été levée.";

    // 🚨 YENİ: DB save + socket
    const notifData = {
      type: notifType,
      from: req.user._id,
      meta: { 
        message: notifMessage,
        suspendUntil: user.suspendUntil
      }
    };
    await NotificationService.add(user._id.toString(), notifData, io);

    // Eski emit'leri service'e bırak (notification handler yakalar)
    if (suspended && io) {
      io.to(user._id.toString()).emit("suspended", {  // Popup için özel
        message: notifMessage,
        suspendUntil: user.suspendUntil,
      });
      io.to(user._id.toString()).emit("forceLogout", { message: "Compte suspendu" });
    }

    res.json({
      message: `Utilisateur ${suspended ? "suspendu" : "réactivé"} avec succès.`,
      user,
    });
  } catch (err) {
    res.status(500).json({ message: "Erreur serveur", error: err.message });
  }
};


// Admin user update (PUT /update – allowed fields)
const adminUpdateUser = async (req, res) => {
  try {
    const { id } = req.params;

    // Champs autorisés à être modifiés par un administrateur
    const allowed = [
      "username",
      "email",
      "fullName",
      "role",
      "suspendUntil",
      "bio",
      "link",
      "profileImg",
      "coverImg",
    ];

    const updates = {};
    allowed.forEach((key) => {
      if (req.body[key] !== undefined) updates[key] = req.body[key];
    });

    const user = await User.findById(id);
    if (!user) return res.status(404).json({ message: "Utilisateur introuvable." });

    // Vérification de l'unicité de l'email
    if (updates.email) {
      const existingEmail = await User.findOne({
        email: updates.email,
        _id: { $ne: id },
      });
      if (existingEmail)
        return res.status(400).json({ message: "Cet email est déjà utilisé." });
    }

    // Vérification de l'unicité du nom d'utilisateur
    if (updates.username) {
      const existingUsername = await User.findOne({
        username: updates.username,
        _id: { $ne: id },
      });
      if (existingUsername)
        return res.status(400).json({ message: "Ce nom d’utilisateur est déjà utilisé." });
    }

    // Application des modifications
    Object.assign(user, updates);

    const updated = await user.save();
    const safe = updated.toObject();
    delete safe.password;

    res.json({ message: "Utilisateur mis à jour avec succès.", user: safe });

  } catch (error) {
    res.status(500).json({ message: "Erreur lors de la mise à jour", error: error.message });
  }
};

// Banned Words (Admin)
// Banned words GET (tüm listeyi getir)
const getBannedWords = async (req, res) => {
  try {
    const banned = BannedWordsService.getAll();
    res.status(200).json(banned);
  } catch (error) {
    console.error("Erreur getBannedWords :", error);
    res.status(500).json({ message: "Erreur lecture du fichier", error: error.message });
  }
};

// Banned words POST (ekle)
const addBannedWord = async (req, res) => {
  try {
    const { word } = req.body;
    const result = await BannedWordsService.add(word);
    if (result.success) {
      res.status(201).json(result);
    } else {
      res.status(400).json({ message: result.message });
    }
  } catch (error) {
    console.error("Erreur addBannedWord :", error);
    res.status(500).json({ message: "Erreur serveur", error: error.message });
  }
};

// Banned words DELETE (sil)
const deleteBannedWord = async (req, res) => {
  try {
    const { word } = req.params;
    const result = await BannedWordsService.delete(word);
    if (result.success) {
      res.status(200).json(result);
    } else {
      res.status(400).json({ message: result.message });
    }
  } catch (error) {
    console.error("Erreur deleteBannedWord :", error);
    res.status(500).json({ message: "Erreur suppression", error: error.message });
  }
};

// Stats (Admin)
// Stats (GET /stats – dashboard)
const adminStats = async (req, res) => {
  try {
    const userCount = await User.countDocuments();
    const postCount = await Post.countDocuments();  
    const commentCount = await Comment.countDocuments();  
    const reportCount = await Report.countDocuments();  

    const motsFiltres = BannedWordsService.getCount();

    res.json({
      utilisateurs: userCount,
      posts: postCount,
      commentaires: commentCount,
      signalements: reportCount,
      motsFiltres: motsFiltres,
    });
  } catch (error) {
    console.error("Erreur /admin/stats :", error);
    res.status(500).json({ message: "Erreur lors du chargement des stats", error });
  }
};

// Delete
const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;

    // Si l'utilisateur n'est pas admin, il ne peut supprimer que son propre compte
    if (req.user.role !== "admin" && req.user._id.toString() !== id.toString()) {
      return res.status(403).json({ message: "Non autorisé à supprimer cet utilisateur." });
    }

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ message: "Utilisateur introuvable." });
    }

    // Supprimer tous les posts de l'utilisateur
    await Post.deleteMany({ author: id });

    // Supprimer tous les commentaires de l'utilisateur
    await Comment.deleteMany({ user: id });

    // Supprimer l'utilisateur lui-même
    await User.findByIdAndDelete(id);

    return res.status(200).json({
      message: "Utilisateur et toutes ses publications ont été supprimés avec succès."
    });

  } catch (err) {
    console.error("Erreur deleteUser :", err);
    return res.status(500).json({ message: "Erreur serveur", error: err.message });
  }
};

export {
  register, login, changePassword, getAllUsers, getUserById, getUserByUsername, getUserPosts, getUserReplies, getUserMedia,
  getUserLikes, getUserBookmarks, getSuggestions, globalSearch, updateUser, followUser, toggleBookmark,
  addNotification, getNotifications, markNotificationAsRead, deleteNotification,
  toggleBan, toggleSuspend, adminUpdateUser, getBannedWords, addBannedWord, deleteBannedWord, adminStats, deleteUser,
};