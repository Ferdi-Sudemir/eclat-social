import React, { useState, useEffect } from "react";
import { toast } from "react-toastify";
import { useAuth } from "../context/AuthContext";
import { Trash2, Key, User } from "lucide-react";
import API from "../api/API";

export default function SettingsAccount() {
  const { user, fetchUser, logout } = useAuth();

  const [formData, setFormData] = useState({
    fullName: "",
    username: "",
    email: "",
    oldPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const [loading, setLoading] = useState(false);

  // Charger les informations de l'utilisateur dès qu'il est disponible
  useEffect(() => {
    if (user) {
      setFormData((prev) => ({
        ...prev,
        fullName: user.fullName || "",
        username: user.username || "",
        email: user.email || "",
      }));
    }
  }, [user]);

  // Gérer les changements dans les champs de saisie
  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  // Sauvegarder les informations du profil
  const handleSaveProfile = async () => {
    try {
      setLoading(true);

      const previousEmail = user.email; // Mémoriser l'ancien e-mail

      await API.put(`/users/${user._id}`, {
        fullName: formData.fullName,
        username: formData.username,
        email: formData.email,
      });

      toast.success("Profil mis à jour avec succès !");
      await fetchUser();

      // Si l'utilisateur a changé son email, il doit se reconnecter
      if (formData.email !== previousEmail) {
        toast.info("Votre e-mail a changé, veuillez vous reconnecter.");
        setTimeout(() => {
          logout();
          window.location.href = "/login";
        }, 1500);
      }
    } catch (error) {
      console.error("Erreur de mise à jour du profil :", error);
      toast.error(
        error.response?.data?.message || "Erreur lors de la mise à jour du profil."
      );
    } finally {
      setLoading(false);
    }
  };

  // Changer le mot de passe
  const handleChangePassword = async () => {
    const { oldPassword, newPassword, confirmPassword } = formData;

    if (!oldPassword || !newPassword || !confirmPassword) {
      return toast.error("Veuillez remplir tous les champs.");
    }

    if (newPassword !== confirmPassword) {
      return toast.error("Les nouveaux mots de passe ne correspondent pas.");
    }

    try {
      setLoading(true);
      console.log("Envoyé à l'API :", { oldPassword, newPassword });
      await API.put("/users/change-password", {
        oldPassword,
        newPassword,
      });
      toast.success("Mot de passe changé avec succès !");
      setTimeout(() => {
        logout();
        window.location.href = "/login";
      }, 1500);
    } catch (error) {
      console.error("Erreur de changement de mot de passe :", error);
      toast.error(
        error.response?.data?.message || "Impossible de changer le mot de passe."
      );
    } finally {
      setLoading(false);
    }
  };

  // Supprimer définitivement le compte
  const handleDeleteAccount = async () => {
    if (
      !window.confirm(
        "Êtes-vous sûr de vouloir supprimer définitivement votre compte ? Cette action est irréversible."
      )
    )
      return;

    try {
      setLoading(true);
      await API.delete(`/users/${user._id}`);
      toast.success("Votre compte a été supprimé.");
      logout();
    } catch (error) {
      console.error("Erreur de suppression du compte :", error);
      toast.error(
        error.response?.data?.message || "Erreur lors de la suppression du compte."
      );
    } finally {
      setLoading(false);
    }
  };

  if (!user) {
    return (
      <div className="text-gray-400 text-center mt-10">
        Chargement des informations du compte...
      </div>
    );
  }

  return (
    <div className="p-6 text-white space-y-10">
      <h1 className="text-2xl font-bold mb-6">Paramètres du compte</h1>

      <section className="bg-gray-900/40 border border-gray-800 rounded-2xl p-6 space-y-4">
        <h2 className="text-xl font-semibold flex items-center gap-2">
          <User size={20} /> Informations du profil
        </h2>

        <div className="space-y-4">
          <div>
            <label className="text-sm text-gray-400 block mb-1">Nom complet</label>
            <input
              type="text"
              name="fullName"
              value={formData.fullName}
              onChange={handleChange}
              className="w-full bg-black border border-gray-700 rounded-lg p-2 focus:border-blue-500 outline-none"
            />
          </div>

          <div>
            <label className="text-sm text-gray-400 block mb-1">Nom d'utilisateur</label>
            <input
              type="text"
              name="username"
              value={formData.username}
              onChange={handleChange}
              className="w-full bg-black border border-gray-700 rounded-lg p-2 focus:border-blue-500 outline-none"
            />
          </div>

          <div>
            <label className="text-sm text-gray-400 block mb-1">Adresse e-mail</label>
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              className="w-full bg-black border border-gray-700 rounded-lg p-2 focus:border-blue-500 outline-none"
            />
          </div>
        </div>

        <button
          onClick={handleSaveProfile}
          disabled={loading}
          className="mt-4 bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-lg transition font-semibold disabled:opacity-50"
        >
          {loading ? "Enregistrement..." : "Enregistrer les modifications"}
        </button>
      </section>

      <section className="bg-gray-900/40 border border-gray-800 rounded-2xl p-6 space-y-4">
        <h2 className="text-xl font-semibold flex items-center gap-2">
          <Key size={20} /> Sécurité et mot de passe
        </h2>

        <div className="space-y-4">
          <div>
            <label className="text-sm text-gray-400 block mb-1">Mot de passe actuel</label>
            <input
              type="password"
              name="oldPassword"
              value={formData.oldPassword}
              onChange={handleChange}
              className="w-full bg-black border border-gray-700 rounded-lg p-2 focus:border-blue-500 outline-none"
            />
          </div>

          <div>
            <label className="text-sm text-gray-400 block mb-1">Nouveau mot de passe</label>
            <input
              type="password"
              name="newPassword"
              value={formData.newPassword}
              onChange={handleChange}
              className="w-full bg-black border border-gray-700 rounded-lg p-2 focus:border-blue-500 outline-none"
            />
          </div>

          <div>
            <label className="text-sm text-gray-400 block mb-1">Confirmer le nouveau mot de passe</label>
            <input
              type="password"
              name="confirmPassword"
              value={formData.confirmPassword}
              onChange={handleChange}
              className={`w-full border rounded-lg p-2 outline-none ${
                formData.confirmPassword &&
                formData.newPassword !== formData.confirmPassword
                  ? "border-red-500 bg-black"
                  : "border-gray-700 bg-black focus:border-blue-500"
              }`}
            />
            {formData.confirmPassword &&
              formData.newPassword !== formData.confirmPassword && (
                <p className="text-sm text-red-400 mt-1">Les mots de passe ne correspondent pas.</p>
              )}
            {formData.confirmPassword &&
              formData.newPassword === formData.confirmPassword && (
                <p className="text-sm text-green-400 mt-1">Les mots de passe correspondent ✔</p>
              )}
          </div>
        </div>

        <button
          onClick={handleChangePassword}
          disabled={loading}
          className="mt-4 bg-green-600 hover:bg-green-700 px-4 py-2 rounded-lg transition font-semibold disabled:opacity-50"
        >
          {loading ? "Mise à jour..." : "Modifier le mot de passe"}
        </button>
      </section>

      <section className="bg-red-950/30 border border-red-800 rounded-2xl p-6 space-y-3">
        <h2 className="text-xl font-semibold flex items-center gap-2 text-red-400">
          <Trash2 size={20} /> Supprimer le compte
        </h2>
        <p className="text-sm text-gray-400">
          Cette action est irréversible. Toutes vos publications, messages et données seront définitivement supprimés.
        </p>
        <button
          onClick={handleDeleteAccount}
          disabled={loading}
          className="bg-red-600 hover:bg-red-700 px-4 py-2 rounded-lg transition font-semibold disabled:opacity-50"
        >
          {loading ? "Suppression en cours..." : "Supprimer définitivement le compte"}
        </button>
      </section>
    </div>
  );
}
