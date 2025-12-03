import { createContext, useContext, useEffect, useState } from "react";
import API from "../api/API";

// Contexte d’authentification globale permettant de gérer l’utilisateur et le token
export const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null); 
  const [loading, setLoading] = useState(true); // Indique si les données utilisateur sont en cours de chargement

  // Récupère les informations de l’utilisateur à partir du token stocké
  const fetchUser = async () => {
    try {
      const res = await API.get("/users/me");
      setUser(res.data);
      return res.data;
    } catch (err) {
      console.error("❌ Impossible de récupérer l'utilisateur :", err);
      localStorage.removeItem("token");
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  };

  // Vérifie la présence d’un token au démarrage et charge les infos utilisateur si existant
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token) fetchUser();
    else setLoading(false);
  }, []);

  // Authentifie un utilisateur via email et mot de passe, puis sauvegarde le token
  const login = async (email, password) => {
    try {
      const res = await API.post("/users/login", { email, password });
      const token = res.data.token;
      if (token) {
        localStorage.setItem("token", token);
        const fetchedUser = await fetchUser();
        return fetchedUser;
      }
      return null;
    } catch (err) {
      console.error("❌ Erreur de connexion :", err.response?.data || err);
      throw err;
    }
  };

  // Inscrit un nouvel utilisateur en envoyant ses informations au serveur
  const register = async (fullName, username, email, password) => {
    try {
      const res = await API.post("/users/register", {
        fullName,
        username,
        email,
        password,
      });
      return res.status === 201;
    } catch (err) {
      console.error("❌ Erreur d’inscription :", err.response?.data || err);
      throw err;
    }
  };

  // Supprime le token localement et réinitialise l’état de l’utilisateur
  const logout = () => {
    localStorage.removeItem("token");
    setUser(null);
  };

  // Fournit les fonctions et états d’authentification à toute l’application
  return (
    <AuthContext.Provider value={{ user, setUser, loading, login, register, logout, fetchUser }}>
      {children}
    </AuthContext.Provider>
  );
}

// Hook personnalisé pour accéder facilement au contexte d’authentification
export const useAuth = () => useContext(AuthContext);
