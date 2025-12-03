import mongoose from "mongoose";

// Schéma pour les commentaires des utilisateurs
const commentSchema = new mongoose.Schema(
  {
    // Contenu du commentaire
    text: { type: String, trim: true, maxlength: 280, default: "" },

    // Pièce jointe (image, vidéo, etc.)
    attachment: { type: String, default: null },

    // Auteur du commentaire
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    // Publication associée
    post: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Post",
      required: true,
    },

    // Référence au commentaire auquel on répond
    replyTo: { type: mongoose.Schema.Types.ObjectId, ref: "Comment", default: null },

    // Commentaire cité (type retweet)
    quotedComment: { type: mongoose.Schema.Types.ObjectId, ref: "Comment", default: null },

    // Liste des réponses
    replies: [{ type: mongoose.Schema.Types.ObjectId, ref: "Comment" }],

    // Utilisateurs mentionnés
    mentions: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],

    // Utilisateurs ayant aimé le commentaire
    likes: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],

    // Utilisateurs ayant partagé simplement le commentaire
    simpleRetweeters: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],

    // Nombre de partages
    shares: { type: Number, default: 0 },

    // Utilisateurs ayant republié le commentaire
    repostedBy: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],

    // Utilisateurs ayant enregistré le commentaire
    bookmarks: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],

    // Signalements liés
    reports: [{ type: mongoose.Schema.Types.ObjectId, ref: "Report" }],

    // Niveau de visibilité
    visibility: { type: String, enum: ["public", "followers", "private"], default: "public" },

    // Nombre de vues
    viewCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

// Vérification avant validation pour s'assurer qu'il y a du texte ou une pièce jointe
commentSchema.pre("validate", function (next) {
  if (!this.text && !this.attachment) {
    return next(new Error("Le commentaire doit contenir du texte ou une pièce jointe."));
  }
  next();
});

// Index pour optimiser les requêtes
commentSchema.index({ post: 1, createdAt: -1 });
commentSchema.index({ replyTo: 1 });
commentSchema.index({ quotedComment: 1 });

// Export du modèle de commentaire
export default mongoose.model("Comment", commentSchema);
