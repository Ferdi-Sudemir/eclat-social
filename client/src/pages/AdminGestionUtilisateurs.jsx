// src/pages/AdminGestionUtilisateurs.jsx
import React, { useEffect, useState } from "react";
import {
  Ban,
  UserCheck,
  Trash2,
  Loader2,
  Shield,
  Edit3,
  X,
} from "lucide-react";
import API from "../api/API";

export default function AdminGestionUtilisateurs() {
  const [utilisateurs, setUtilisateurs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingUser, setEditingUser] = useState(null);
  const [formData, setFormData] = useState({});
  const [message, setMessage] = useState(null); 

  // Chargement tous les utilisateurs
  const fetchUsers = async () => {
    try {
      const res = await API.get("/api/admin/users/all");
      setUtilisateurs(res.data);
    } catch (error) {
      console.error("Erreur lors du chargement des utilisateurs :", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const toggleBan = async (id, isBanned) => {
    try {
      await API.put(`/api/admin/users/${id}/ban`, { banned: !isBanned });
      fetchUsers();
    } catch (error) {
      console.error("Erreur lors du changement d’état de bannissement :", error);
    }
  };

  const toggleSuspend = async (id, isSuspended) => {
    try {
      await API.put(`/api/admin/users/${id}/suspend`, {
        suspended: !isSuspended,
      });
      fetchUsers();
    } catch (error) {
      console.error("Erreur lors du changement d’état de suspension :", error);
    }
  };

  const deleteUser = async (id) => {
    if (!window.confirm("Confirmer la suppression de cet utilisateur ?"))
      return;
    try {
      await API.delete(`/api/admin/users/${id}`);
      fetchUsers();
    } catch (error) {
      console.error("Erreur lors de la suppression de l’utilisateur :", error);
    }
  };

  // Ouvre la modale d’édition
  const openEdit = (user) => {
    setEditingUser(user);
    setMessage(null);

    setFormData({
      username: user.username || "",
      email: user.email || "",
      fullName: user.fullName || "",
      role: user.role || "user",
      suspendUntil: user.suspendUntil ? user.suspendUntil.split("T")[0] : "",
      bio: user.bio || "",
      link: user.link || "",
      profileImg: user.profileImg || "",
    });
  };

  // 🔥 Mise à jour avec messages personnalisés (email/username déjà utilisés)
 const saveChanges = async () => {
  try {
    await API.put(`/api/admin/users/${editingUser._id}/update`, formData);

    setMessage({
      type: "success",
      text: "Modifications enregistrées avec succès.",
    });

    fetchUsers();
  } catch (error) {
    const backendMsg = error.response?.data?.message?.toLowerCase() || "";
    let msg = "Une erreur est survenue lors de la mise à jour.";

    // 📌 Email déjà utilisé
    if (
      backendMsg.includes("email") &&
      backendMsg.includes("déjà") &&
      backendMsg.includes("utilisé")
    ) {
      msg = "❌ Cet e-mail est déjà utilisé.";
    }

    //  Username déjà utilisé
    else if (
      backendMsg.includes("nom d’utilisateur") ||
      backendMsg.includes("nom d'utilisateur")
    ) {
      msg = "❌ Ce nom d’utilisateur est déjà utilisé.";
    }

    setMessage({ type: "error", text: msg });
  }
};

  if (loading)
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="animate-spin text-blue-400" size={32} />
      </div>
    );

  return (
    <div className="text-white">
      <h1 className="text-3xl font-bold mb-8 text-blue-400 flex items-center gap-2">
        <Shield size={28} /> Gestion des utilisateurs
      </h1>

      <div className="overflow-x-auto bg-gray-900 rounded-xl border border-gray-800 shadow-lg">
        <table className="min-w-full text-sm">
          <thead className="bg-gray-800 text-gray-300 uppercase text-xs">
            <tr>
              <th className="px-4 py-3 text-left">Nom d’utilisateur</th>
              <th className="px-4 py-3 text-left">Rôle</th>
              <th className="px-4 py-3 text-left">Banni</th>
              <th className="px-4 py-3 text-left">Suspendu</th>
              <th className="px-4 py-3 text-center">Actions</th>
            </tr>
          </thead>

          <tbody>
            {utilisateurs.map((u) => (
              <tr
                key={u._id}
                className="border-t border-gray-800 hover:bg-gray-800/70 transition"
              >
                <td className="px-4 py-3 font-medium">{u.username}</td>
                <td className="px-4 py-3">{u.role}</td>

                <td className="px-4 py-3">
                  {u.isBanned ? (
                    <span className="text-red-400 font-semibold">Oui</span>
                  ) : (
                    <span className="text-green-400">Non</span>
                  )}
                </td>

                <td className="px-4 py-3">
                  {u.isSuspended ? (
                    <span className="text-yellow-400 font-semibold">Oui</span>
                  ) : (
                    <span className="text-gray-400">Non</span>
                  )}
                </td>

                <td className="px-4 py-3 flex gap-2 justify-center">
                  <button
                    onClick={() => openEdit(u)}
                    className="p-2 bg-blue-600 hover:bg-blue-500 rounded-lg"
                  >
                    <Edit3 size={18} />
                  </button>

                  <button
                    onClick={() => toggleBan(u._id, u.isBanned)}
                    className={`p-2 rounded-lg transition ${
                      u.isBanned
                        ? "bg-green-700 hover:bg-green-600"
                        : "bg-red-700 hover:bg-red-600"
                    }`}
                  >
                    <Ban size={18} />
                  </button>

                  <button
                    onClick={() => toggleSuspend(u._id, u.isSuspended)}
                    className={`p-2 rounded-lg transition ${
                      u.isSuspended
                        ? "bg-green-600 hover:bg-green-500"
                        : "bg-yellow-600 hover:bg-yellow-500"
                    }`}
                  >
                    <UserCheck size={18} />
                  </button>

                  <button
                    onClick={() => deleteUser(u._id)}
                    className="p-2 bg-gray-700 hover:bg-gray-600 rounded-lg transition"
                  >
                    <Trash2 size={18} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* 🔥 MODALE D'ÉDITION */}
      {editingUser && (
        <div className="fixed inset-0 bg-black/60 flex justify-center items-center z-50">
          <div className="bg-gray-800 rounded-xl p-6 w-[450px] shadow-lg border border-gray-700">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-blue-400">
                Modifier {editingUser.username}
              </h2>
              <button
                onClick={() => setEditingUser(null)}
                className="text-gray-400 hover:text-white"
              >
                <X size={20} />
              </button>
            </div>

            {/* 🔥 MESSAGE DANS LA MODALE */}
            {message && (
              <div
                className={`p-3 rounded mb-3 text-sm ${
                  message.type === "error"
                    ? "bg-red-700 text-red-200"
                    : "bg-green-700 text-green-200"
                }`}
              >
                {message.text}
              </div>
            )}

            <div className="flex flex-col gap-3 text-sm">
              <label>
                Nom d’utilisateur
                <input
                  className="w-full bg-gray-700 rounded p-2 mt-1"
                  value={formData.username}
                  onChange={(e) =>
                    setFormData({ ...formData, username: e.target.value })
                  }
                />
              </label>

              <label>
                Nom complet
                <input
                  className="w-full bg-gray-700 rounded p-2 mt-1"
                  value={formData.fullName}
                  onChange={(e) =>
                    setFormData({ ...formData, fullName: e.target.value })
                  }
                />
              </label>

              <label>
                E-mail
                <input
                  className="w-full bg-gray-700 rounded p-2 mt-1"
                  value={formData.email}
                  onChange={(e) =>
                    setFormData({ ...formData, email: e.target.value })
                  }
                />
              </label>

              <label>
                Rôle
                <select
                  className="w-full bg-gray-700 rounded p-2 mt-1"
                  value={formData.role}
                  onChange={(e) =>
                    setFormData({ ...formData, role: e.target.value })
                  }
                >
                  <option value="user">Utilisateur</option>
                  <option value="mod">Modérateur</option>
                  <option value="admin">Administrateur</option>
                </select>
              </label>

              <label>
                Suspendre jusqu’à
                <input
                  type="date"
                  className="w-full bg-gray-700 rounded p-2 mt-1"
                  value={formData.suspendUntil}
                  onChange={(e) =>
                    setFormData({ ...formData, suspendUntil: e.target.value })
                  }
                />
              </label>

              <label>
                Lien
                <input
                  className="w-full bg-gray-700 rounded p-2 mt-1"
                  value={formData.link}
                  onChange={(e) =>
                    setFormData({ ...formData, link: e.target.value })
                  }
                />
              </label>

              <label>
                Image de profil (URL)
                <input
                  className="w-full bg-gray-700 rounded p-2 mt-1"
                  value={formData.profileImg}
                  onChange={(e) =>
                    setFormData({ ...formData, profileImg: e.target.value })
                  }
                />
              </label>

              <label>
                Bio
                <textarea
                  className="w-full bg-gray-700 rounded p-2 mt-1"
                  rows="2"
                  value={formData.bio}
                  onChange={(e) =>
                    setFormData({ ...formData, bio: e.target.value })
                  }
                />
              </label>
            </div>

            <div className="flex justify-end gap-2 mt-5">
              <button
                onClick={() => setEditingUser(null)}
                className="px-4 py-2 bg-gray-700 rounded-lg"
              >
                Annuler
              </button>
              <button
                onClick={saveChanges}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-500 rounded-lg"
              >
                Sauvegarder
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="mt-6 text-gray-400 text-sm">
        Total : {utilisateurs.length} utilisateurs
      </div>
    </div>
  );
}
