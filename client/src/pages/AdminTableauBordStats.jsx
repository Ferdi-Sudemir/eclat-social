import React, { useEffect, useState } from "react";
import API from "../api/API";

export default function AdminTableauBordStats() {
  const [stats, setStats] = useState(null);
  const [chargement, setChargement] = useState(true);

  useEffect(() => {
    chargerStats();
  }, []);

  const chargerStats = async () => {
    try {
      const res = await API.get("/admin/stats");
      setStats(res.data);
    } catch (err) {
      console.error("Erreur lors du chargement des statistiques :", err);
    } finally {
      setChargement(false);
    }
  };

  if (chargement) return <div>Chargement des statistiques...</div>;

  return (
    <div>
      <h2>Tableau de bord administrateur</h2>
      <ul>
        <li>Utilisateurs : {stats.utilisateurs}</li>
        <li>Posts : {stats.posts}</li>
        <li>Commentaires : {stats.commentaires}</li>
      </ul>
    </div>
  );
}
