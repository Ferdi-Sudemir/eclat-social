import mongoose from "mongoose";

// Schéma pour les conversations entre utilisateurs
const conversationSchema = new mongoose.Schema(
  {
    // Liste des participants de la conversation
    participants: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
      },
    ],

    // Messages appartenant à cette conversation
    messages: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Message",
      },
    ],

    // Dernier message envoyé
    lastMessage: {
      type: String,
      default: "",
    },

    // Date du dernier message
    lastMessageAt: {
      type: Date,
      default: null,
    },

    // Liste des utilisateurs pour lesquels la conversation a été supprimée
    deletedFor: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        default: [],
      },
    ],
  },
  { timestamps: true }
);

// Export du modèle de conversation
export default mongoose.model("Conversation", conversationSchema);
