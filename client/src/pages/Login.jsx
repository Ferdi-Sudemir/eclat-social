import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { toast } from "react-toastify";
import { Eye, EyeOff } from "lucide-react"; // Yeni import pour les icônes œil
import "react-toastify/dist/ReactToastify.css";

export default function Login() {
  const { login } = useAuth();  // Récupère la fonction de connexion depuis le contexte d'authentification
  const navigate = useNavigate();  // Hook pour la navigation programmatique

  // États pour gérer les champs du formulaire
  const [email, setEmail] = useState("");  // État pour l'adresse e-mail
  const [password, setPassword] = useState("");  // État pour le mot de passe
  const [error, setError] = useState("");  // État pour les messages d'erreur
  const [loading, setLoading] = useState(false);  // État pour indiquer si la connexion est en cours
  const [showPassword, setShowPassword] = useState(false); // Nouvel état pour afficher/masquer le mot de passe

  // Gérer la soumission du formulaire de connexion
  const handleSubmit = async (e) => {
    e.preventDefault();  // Empêche le rechargement de la page par défaut
    setError("");  // Réinitialise les erreurs précédentes
    setLoading(true);  // Active l'état de chargement

    try {
      // Tentative de connexion avec les identifiants fournis
      const user = await login(email, password);  // Appel à la fonction de connexion du contexte (API backend)

      // Si la connexion réussit, afficher un message et rediriger
      if (user) {  // Vérifie si l'utilisateur est authentifié avec succès
        toast.success("Connexion réussie ! Bienvenue.", {  // Affiche une notification de succès
          position: "top-center",  // Position de la notification
          autoClose: 2000,  // Durée d'affichage en millisecondes
        });
        navigate("/");  // Redirige vers la page d'accueil (root route)
      } else {
        setError("Échec de la connexion.");  // Message d'erreur en cas d'échec inattendu
      }
    } catch (err) {  // Capture les erreurs du backend (identifiants invalides, etc.)
      // Gestion des erreurs de connexion (identifiants invalides, etc.)
      console.error("Erreur de connexion :", err);  // Log l'erreur pour le débogage
      setError(  // Met à jour l'état d'erreur avec le message du backend ou un message par défaut
        err.response?.data?.message ||  // Message spécifique du backend (ex. "Mot de passe incorrect")
          "Adresse e-mail ou mot de passe incorrect.",
      );
      toast.error("Adresse e-mail ou mot de passe incorrect.", {  // Affiche une notification d'erreur
        position: "top-center",
      });
    } finally {
      setLoading(false);  // Arrête toujours le chargement, même en cas d'erreur
    }
  };
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-black text-white">
      {/* Titre principal de la page */}
      <h1 className="text-3xl font-bold mb-6 text-blue-500">Connexion</h1>

      {/* Formulaire de connexion utilisateur */}
      <form
        onSubmit={handleSubmit}
        className="w-80 flex flex-col gap-4"
        autoComplete="off" // Empêche le navigateur d’afficher le popup de suggestion de mot de passe
      >
        {/* Champ pour l’adresse e-mail */}
        <input
          type="email"
          placeholder="Adresse e-mail"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="p-2 rounded bg-gray-800 text-white outline-none"
          required
          autoComplete="off"
          disabled={loading}
        />

        {/* Champ pour le mot de passe avec icône œil */}
        <div className="relative">
          <input
            type={showPassword ? "text" : "password"} // Toggle entre text et password
            placeholder="Mot de passe"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="p-2 pr-10 rounded bg-gray-800 text-white outline-none w-full" // Padding droit pour l'icône
            required
            autoComplete="current-password" // Empêche la popup “Modifier le mot de passe”
            disabled={loading}
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)} // Toggle l'affichage
            className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-white transition-colors"
            disabled={loading}
          >
            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />} {/* Icône dynamique */}
          </button>
        </div>

        {/* Message d’erreur éventuel */}
        {error && <p className="text-red-500 text-sm text-center">{error}</p>}

        {/* Bouton de connexion */}
        <button
          type="submit"
          disabled={loading}
          className="bg-blue-600 hover:bg-blue-700 py-2 rounded font-semibold disabled:opacity-50"
        >
          {loading ? "Connexion..." : "Se connecter"}
        </button>
      </form>

      {/* Lien vers la page d’inscription */}
      <p className="mt-4 text-gray-400">
        Pas de compte ?{" "}
        <Link to="/register" className="text-blue-500 hover:underline">
          S’inscrire
        </Link>
      </p>
    </div>
  );
}