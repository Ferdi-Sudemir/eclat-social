import mongoose from "mongoose";

// Schéma pour les publications des utilisateurs
const postSchema = new mongoose.Schema(
  {
    // Contenu textuel de la publication
    text: { type: String, trim: true, default: "" },

    // Médias associés à la publication
    img: { type: String, default: "" },
    video: { type: String, default: "" },
    embedUrl: { type: String, default: "" },

    // Visibilité et statistiques
    visibility: { type: String, default: "public" },
    viewCount: { type: Number, default: 0 },

    // Auteur de la publication
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    // Références à d'autres collections
    comments: [{ type: mongoose.Schema.Types.ObjectId, ref: "Comment" }],
    reports: [{ type: mongoose.Schema.Types.ObjectId, ref: "Report" }],
    likes: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    hashtags: [String],
    mentions: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],

    // Utilisateurs ayant retweeté la publication
    simpleRetweeters: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],

    // Publication citée lors d'un retweet
    quotedPost: { type: mongoose.Schema.Types.ObjectId, ref: "Post", default: null },
  },
  { timestamps: true }
);

// Export du modèle de publication
export default mongoose.model("Post", postSchema);
