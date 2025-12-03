import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

export default function Register() {
  const { register } = useAuth();  // Récupère la fonction d'inscription depuis le contexte d'authentification
  const navigate = useNavigate();  // Hook pour la navigation programmatique

  // États pour gérer les champs du formulaire
  const [fullName, setFullName] = useState("");  // État pour le nom complet
  const [username, setUsername] = useState("");  // État pour le nom d'utilisateur
  const [email, setEmail] = useState("");  // État pour l'adresse e-mail
  const [password, setPassword] = useState("");  // État pour le mot de passe
  const [error, setError] = useState("");  // État pour les messages d'erreur
  const [loading, setLoading] = useState(false);  // État pour indiquer si l'inscription est en cours

  // Fonction appelée lors de la soumission du formulaire d'inscription
  const handleSubmit = async (e) => {
    e.preventDefault();  // Empêche le rechargement de la page par défaut
    setError("");  // Réinitialise les erreurs précédentes
    setLoading(true);  // Active l'état de chargement

    // Vérifie que tous les champs sont remplis avant l'envoi
    if (!fullName || !username || !email || !password) {
      setError("Veuillez remplir tous les champs.");  // Affiche un message d'erreur pour les champs vides
      setLoading(false);  // Arrête le chargement
      return;  // Arrête l'exécution de la fonction
    }

    try {
      // Appel à la fonction d'inscription du contexte d'authentification
      const success = await register(fullName, username, email, password);  // Envoie les données au backend via l'API
      if (success) {  // Si l'inscription réussit (statut 201 du backend)
        toast.success(  // Affiche une notification de succès
          "🎉 Inscription réussie ! Vous pouvez maintenant vous connecter.",
          {
            position: "top-center",  // Position de la notification
            autoClose: 2500,  // Durée d'affichage en millisecondes
          },
        );
        navigate("/login");  // Redirige vers la page de connexion
      }
    } catch (err) {  // Capture les erreurs du backend (duplicate email, username etc.)
      // Gestion des erreurs d'inscription et affichage d'un message utilisateur
      console.error("Erreur lors de l'inscription :", err);  
      setError(  // Met à jour l'état d'erreur avec le message du backend ou un message par défaut
        err.response?.data?.message ||  // Message spécifique du backend (ex. "Email déjà utilisé")
          "Une erreur est survenue lors de l’inscription.",
      );
      toast.error("❌ Échec de l’inscription, veuillez réessayer.", {  // Affiche une notification d'erreur
        position: "top-center",
      });
    } finally {
      setLoading(false);  // Arrête toujours le chargement, même en cas d'erreur
    }
  };

  return (
    <div className="flex justify-center items-center min-h-screen bg-gray-900 text-white">
      <form
        onSubmit={handleSubmit}
        className="bg-gray-800 p-8 rounded-2xl shadow-lg w-96 space-y-4"
        autoComplete="off" // Empêche le navigateur de sauvegarder automatiquement les informations
      >
        <h2 className="text-2xl font-semibold text-center mb-4">
          Créer un compte
        </h2>

        {/* Champ pour le nom complet de l'utilisateur */}
        <input
          type="text"
          placeholder="Nom complet"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          className="w-full p-2 rounded bg-gray-700 text-white outline-none"
          required
          disabled={loading}
          autoComplete="off"
        />

        {/* Champ pour le nom d’utilisateur */}
        <input
          type="text"
          placeholder="Nom d’utilisateur"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          className="w-full p-2 rounded bg-gray-700 text-white outline-none"
          required
          disabled={loading}
          autoComplete="off"
        />

        {/* Champ pour l’adresse e-mail */}
        <input
          type="email"
          placeholder="Adresse e-mail"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full p-2 rounded bg-gray-700 text-white outline-none"
          required
          disabled={loading}
          autoComplete="off"
        />

        {/* Champ pour le mot de passe */}
        <input
          type="password"
          placeholder="Mot de passe"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full p-2 rounded bg-gray-700 text-white outline-none"
          required
          disabled={loading}
          autoComplete="new-password" // Désactive la suggestion de mot de passe automatique
        />

        {/* Message d’erreur en cas de problème */}
        {error && <p className="text-red-500 text-sm text-center">{error}</p>}

        {/* Bouton d’envoi du formulaire */}
        <button
          type="submit"
          disabled={loading}
          className="w-full bg-blue-600 hover:bg-blue-700 p-2 rounded font-medium disabled:opacity-50"
        >
          {loading ? "Inscription en cours..." : "S’inscrire"}
        </button>

        {/* Lien vers la page de connexion */}
        <p className="text-center text-gray-400">
          Vous avez déjà un compte ?{" "}
          <Link to="/login" className="text-blue-500 hover:underline">
            Se connecter
          </Link>
        </p>
      </form>
    </div>
  );
}
