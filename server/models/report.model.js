import mongoose from 'mongoose';

// Schéma pour les signalements des utilisateurs
const reportSchema = new mongoose.Schema(
  {
    // Raison du signalement
    reason: { type: String, required: true },

    // Statut du signalement
    status: { type: String, default: 'pending' },

    // Type de contenu signalé (post ou commentaire)
    targetType: { type: String, enum: ['post', 'comment'], required: true },

    // ID de l'élément signalé
    targetId: { type: mongoose.Schema.Types.ObjectId, required: true },

    // Utilisateur ayant effectué le signalement
    reporter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }
  },
  { timestamps: true }
);

// Export du modèle de signalement
export default mongoose.model('Report', reportSchema);
