import React, { useEffect, useState } from "react";
import { Loader2, Trash2, PlusCircle, Ban } from "lucide-react";
import API from "../api/API";

// Composant pour gérer les mots interdits en mode administrateur
export default function AdminMotsInterdits() {
  const [words, setWords] = useState([]); // État pour la liste des mots interdits
  const [newWord, setNewWord] = useState(""); // État pour le nouveau mot à ajouter
  const [loading, setLoading] = useState(true); // État de chargement initial
  const [adding, setAdding] = useState(false); // État pour l'ajout en cours

  // Fonction pour charger tous les mots interdits depuis l'API backend
  const fetchWords = async () => {
    try {
      const res = await API.get("/api/admin/banned-words"); // Appel API pour récupérer la liste
      setWords(res.data || []); // Met à jour l'état avec les données
    } catch (error) {
      console.error("Erreur de chargement des mots interdits :", error); 
    } finally {
      setLoading(false); // Termine le chargement
    }
  };

  // Effet pour charger les mots au montage du composant
  useEffect(() => {
    fetchWords();
  }, []);

  // Fonction pour ajouter un nouveau mot interdit
  const addWord = async () => {
    if (!newWord.trim()) return alert("Veuillez entrer un mot."); // Validation du champ
    setAdding(true); // Active l'état d'ajout
    try {
      const res = await API.post("/api/admin/banned-words", { // Appel API pour ajouter
        word: newWord.trim(),
      });
      setWords(res.data.banned); // Met à jour la liste avec la réponse
      setNewWord(""); // Vide le champ
    } catch (error) {
      alert(error.response?.data?.message || "Erreur lors de l’ajout"); // Gestion d'erreur
    } finally {
      setAdding(false); // Termine l'ajout
    }
  };

  // Fonction pour supprimer un mot interdit
  const deleteWord = async (word) => {
    if (!window.confirm(`Supprimer le mot "${word}" ?`)) return; // Confirmation utilisateur
    try {
      const res = await API.delete(`/api/admin/banned-words/${word}`); // Appel API pour supprimer
      setWords(res.data.banned); // Met à jour la liste
    } catch (error) {
      console.error("Erreur lors de la suppression :", error); // Log d'erreur
    }
  };

  // Affichage pendant le chargement
  if (loading)
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="animate-spin text-blue-400" size={32} />
      </div>
    );

  // Affichage principal du composant
  return (
    <div className="text-white">
      {/* Titre principal */}
      <h1 className="text-3xl font-bold mb-8 text-red-400 flex items-center gap-2">
        <Ban size={28} /> Gestion des Mots Interdits
      </h1>

      {/* Zone d'ajout de nouveau mot */}
      <div className="flex gap-2 mb-6">
        <input
          type="text"
          value={newWord}
          onChange={(e) => setNewWord(e.target.value)} // Met à jour l'état du nouveau mot
          placeholder="Nouveau mot interdit..." // Placeholder informatif
          className="bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 flex-1 text-white focus:ring-2 focus:ring-red-500 outline-none"
        />
        <button
          onClick={addWord} // Déclenche l'ajout
          disabled={adding} // Désactive pendant l'ajout
          className="flex items-center gap-2 bg-red-700 hover:bg-red-600 px-4 py-2 rounded-lg transition disabled:opacity-50"
        >
          <PlusCircle size={18} />
          {adding ? "Ajout..." : "Ajouter"} {/* Texte dynamique selon l'état */}
        </button>
      </div>

      {/* Tableau des mots interdits */}
      <div className="overflow-x-auto bg-gray-900 rounded-xl border border-gray-800">
  <table className="min-w-full text-sm">
    <thead className="bg-gray-800 text-gray-300 uppercase text-xs">
      <tr>
        <th className="px-4 py-3 text-left w-[80%]">Mot</th>
        <th className="px-4 py-3 text-center">Actions</th>
      </tr>
    </thead>

    <tbody>
      {words.length === 0 ? (
        <tr>
          <td colSpan={2} className="text-center text-gray-400 py-4">
            Aucun mot interdit pour le moment.
          </td>
        </tr>
      ) : (
        words.map((word, idx) => (
          <tr
            key={`${word}-${idx}`}
            className="border-t border-gray-800 hover:bg-gray-800/70 transition"
          >
            <td className="px-4 py-3">{word}</td>
            <td className="px-4 py-3 flex justify-center">
              <button
                onClick={() => deleteWord(word)}
                className="p-2 bg-red-700 hover:bg-red-600 rounded-lg transition"
                title="Supprimer"
              >
                <Trash2 size={18} />
              </button>
            </td>
          </tr>
        ))
      )}
    </tbody>
  </table>
</div>

      {/* Affichage du total de mots interdits */}
      <div className="mt-6 text-gray-400 text-sm">
        Total : {words.length} mots interdits
      </div>
    </div>
  );
}