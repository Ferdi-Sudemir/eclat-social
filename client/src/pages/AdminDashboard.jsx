import React, { useEffect, useState } from "react";
import API from "../api/API";
import { toast } from "react-toastify"; 
import {
  Users,
  FileText,
  MessageSquare,
  Shield,
  Filter,
  Activity,
} from "lucide-react";

// Composant principal du tableau de bord administrateur
export default function AdminDashboard() {
  const [stats, setStats] = useState(null); // État pour stocker les statistiques
  const [chargement, setChargement] = useState(true); // État de chargement initial
  const [error, setError] = useState(null); // État pour les erreurs

  // Effet pour charger les statistiques au montage du composant
  useEffect(() => {
    chargerStats();
  }, []);

  // Fonction pour charger les statistiques depuis l'API backend
  const chargerStats = async () => {
    try {
      setError(null); // Réinitialise les erreurs
      const res = await API.get("/api/admin/stats");  // Appel API pour récupérer les stats
      setStats(res.data); // Met à jour l'état avec les données reçues
      console.log("✅ Statistiques chargées :", res.data); // Log de confirmation
    } catch (err) {
      console.error("Erreur lors du chargement des statistiques :", err); // Log d'erreur
      const errMsg = err.response?.data?.message || err.message; // Extrait le message d'erreur
      setError(errMsg); // Met à jour l'état d'erreur
      toast.error(`Erreur stats: ${errMsg}`); // Affiche une notification d'erreur
    } finally {
      setChargement(false); // Termine le chargement
    }
  };

  // Fonction pour rafraîchir les statistiques manuellement
  const rafraichir = () => chargerStats();

  // Affichage pendant le chargement
  if (chargement) {
    return (
      <div className="text-gray-400 text-center mt-10">
        Chargement des statistiques...
      </div>
    );
  }

  // Affichage en cas d'erreur ou d'absence de stats
  if (error || !stats) {
    return (
      <div className="text-red-400 text-center mt-10">
        Impossible de charger les statistiques. <br />
        <button onClick={rafraichir} className="mt-2 px-4 py-2 bg-blue-600 rounded">Réessayer</button>
      </div>
    );
  }

  // Configuration des cartes de statistiques (utilisateurs, posts, etc.)
  const statCards = [
    { label: "Utilisateurs", value: stats.utilisateurs ?? 0, icon: <Users className="text-blue-400" size={30} /> },
    { label: "Posts", value: stats.posts ?? 0, icon: <FileText className="text-green-400" size={30} /> },
    { label: "Commentaires", value: stats.commentaires ?? 0, icon: <MessageSquare className="text-yellow-400" size={30} /> },
    { label: "Signalements", value: stats.signalements ?? 0, icon: <Shield className="text-red-400" size={30} /> },
    { label: "Mots filtrés", value: stats.motsFiltres ?? 0, icon: <Filter className="text-purple-400" size={30} /> },
  ];

  return (
    <div className="text-white">
      {/* Titre principal du tableau de bord */}
      <h1 className="text-3xl font-bold mb-8 text-blue-400 flex items-center gap-2">
        <Shield size={28} />
        ⚙️ Tableau de bord Administrateur
      </h1>

      {/* Grille des cartes de statistiques */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
        {statCards.map((stat, index) => (
          <div key={index} className="p-6 bg-gray-900 rounded-xl border border-gray-800 flex flex-col items-center hover:bg-gray-800 transition">
            {stat.icon} {/* Icône de la statistique */}
            <p className="text-lg mt-3 font-semibold">{stat.label}</p> {/* Libellé */}
            <p className="text-2xl font-bold mt-1 text-white">
              {stat.value.toLocaleString()} {/* Valeur formatée */}
            </p>
          </div>
        ))}
      </div>

      {/* Section des détails rapides sous forme de liste */}
      <div className="bg-gray-900 p-6 rounded-xl border border-gray-800">
        <h3 className="text-xl font-semibold mb-4">Détails rapides</h3>
        <ul className="space-y-2 text-gray-300">
          <li><strong>Utilisateurs :</strong> {stats.utilisateurs ?? 0}</li>
          <li><strong>Posts :</strong> {stats.posts ?? 0}</li>
          <li><strong>Commentaires :</strong> {stats.commentaires ?? 0}</li>
          <li><strong>Signalements :</strong> {stats.signalements ?? 0}</li>
        </ul>
      </div>
    </div>
  );
}