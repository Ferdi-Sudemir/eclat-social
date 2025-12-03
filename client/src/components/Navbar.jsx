import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

// Composant Navbar : barre de navigation principale de l'application
export default function Navbar() {
  // Récupération de l'utilisateur courant et fonction de déconnexion depuis le contexte d'authentification
  const { user, logout } = useAuth();
  // Hook pour naviguer entre les routes
  const navigate = useNavigate();

  // Fonction pour gérer la déconnexion de l'utilisateur
  const handleLogout = () => {
    logout(); // déconnexion
    navigate("/login"); // redirection vers la page de connexion
  };

  return (
    // Barre de navigation avec fond noir et texte blanc
    <nav className="bg-black text-white border-b border-gray-800 p-4 flex justify-between items-center">
      {/* Lien vers la page d'accueil */}
      <Link to="/" className="text-xl font-bold text-blue-500">
        Réseau<span className="text-white">Social</span>
      </Link>

      {/* Affichage conditionnel selon que l'utilisateur est connecté ou non */}
      {!user ? (
        // Si pas connecté : affichage des liens Connexion et Inscription
        <div className="flex gap-4">
          <Link
            to="/login"
            className="px-4 py-2 rounded-full bg-blue-600 hover:bg-blue-700"
          >
            Connexion
          </Link>
          <Link
            to="/register"
            className="px-4 py-2 rounded-full border border-blue-500 hover:bg-blue-600 hover:text-white"
          >
            Inscription
          </Link>
        </div>
      ) : (
        // Si connecté : affichage du lien Profil et bouton Déconnexion
        <div className="flex items-center gap-4">
          <Link to={`/profile/${user._id}`} className="hover:text-blue-400">
            Profil
          </Link>
          <button
            onClick={handleLogout}
            className="px-4 py-2 bg-red-600 rounded-full hover:bg-red-700"
          >
            Déconnexion
          </button>
        </div>
      )}
    </nav>
  );
}
