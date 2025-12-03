import mongoose from "mongoose";

// Schéma pour les messages privés entre utilisateurs
const messageSchema = new mongoose.Schema(
  {
    // Référence à la conversation liée
    conversation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Conversation",
      default: null,
    },

    // Expéditeur du message
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    // Destinataire du message
    receiver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    // Contenu textuel du message
    text: {
      type: String,
      trim: true,
    },

    // Fichier joint au message (image, vidéo, etc.)
    attachment: {
      type: String,
      default: null,
    },

    // Indique si le message a été lu
    read: {
      type: Boolean,
      default: false,
    },

    // Statut du message
    status: {
      type: String,
      enum: ["sent", "delivered", "read"],
      default: "sent",
    },
  },
  { timestamps: true }
);

// Export du modèle de message
export default mongoose.model("Message", messageSchema);
