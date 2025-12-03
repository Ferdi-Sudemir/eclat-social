import { useEffect, useState, useMemo } from "react"
import API from "../api/API"
import { Eye, Trash2, Check, Ban, Search, RefreshCw, Download, ExternalLink, ShieldCheck, AlertCircle } from "lucide-react"
import { toast } from "sonner"
import { format } from "date-fns"
import { fr } from "date-fns/locale"
import { Link } from "react-router-dom"

export default function AdminGestionSignalements() {
  const [onglet, setOnglet] = useState("posts")
  const [signalements, setSignalements] = useState([])
  const [chargement, setChargement] = useState(false)
  const [recherche, setRecherche] = useState("")
  const [filtreStatut, setFiltreStatut] = useState("all")
  const [selectionnes, setSelectionnes] = useState([])
  const [modal, setModal] = useState(null)

  // Chargement initial des signalements depuis le serveur
  const chargerSignalements = async () => {
    setChargement(true)
    try {
      const r = await API.get("/api/admin/reports", { params: { t: Date.now() } })
      const liste = (r.data || []).map(item => ({
        ...item,
        _id: item._id || item.id,
        reportedBy: item.reportedBy || { username: "Inconnu" },
        targetUser: item.targetUser
          ? { ...item.targetUser, banned: item.targetUser?.banned || false }
          : { username: "Supprimé", _id: null, banned: false },
        targetContent: item.targetContent || "supprimé",
        status: item.status || (item.resolved ? "résolu" : "en attente"),
      }))
      setSignalements(liste)
      toast.success(`${liste.length} signalement(s) chargés`)
    } catch (e) {
      toast.error("Erreur lors du chargement des signalements")
    } finally {
      setChargement(false)
    }
  }

  // Chargement automatique au montage du composant
  useEffect(() => {
    chargerSignalements()
    const interval = setInterval(chargerSignalements, 15000)
    return () => clearInterval(interval)
  }, [])

  // Gère les actions sur un signalement (résoudre, bannir, supprimer)
  const actionSignalement = async (type, sig) => {
    if (!sig?._id) return toast.error("Identifiant manquant")
    const ancienStatut = sig.status
    const ancienBanni = sig.targetUser.banned

    // Mise à jour optimiste de l'interface
    setSignalements(prev =>
      prev.map(r =>
        r._id === sig._id
          ? {
              ...r,
              status: type === "resolve" ? "résolu" : r.status,
              targetUser: { ...r.targetUser, banned: type === "ban" ? true : r.targetUser.banned },
            }
          : r
      )
    )

    try {
      if (type === "resolve") {
        await API.put(`/api/admin/reports/${sig._id}/resolve`)
        toast.success("Signalement marqué comme résolu")
      }

   if (type === "delete") {
  if (!confirm("Supprimer ce signalement ?")) throw new Error("annulé");

  await API.delete(`/api/admin/reports/${sig._id}`);

  setSignalements(prev => prev.filter(r => r._id !== sig._id));

  toast.success("Signalement supprimé");
}

      if (type === "ban") {
        const uid = sig.targetUser?._id
        if (!uid) throw new Error("Utilisateur inconnu")
        if (!confirm(`Bannir @${sig.targetUser.username} ?`)) throw new Error("annulé")
        await API.put(`/api/admin/users/${uid}/ban`, { banned: true })
        toast.success(`Utilisateur @${sig.targetUser.username} banni`)
      }
    } catch (e) {
      // En cas d’erreur, rétablir l’état initial
      if (e.message !== "annulé") {
        setSignalements(prev =>
          prev.map(r =>
            r._id === sig._id
              ? { ...r, status: ancienStatut, targetUser: { ...r.targetUser, banned: ancienBanni } }
              : r
          )
        )
        toast.error("Erreur : restauration de l'état précédent")
      }
    }
  }

  // Exécution d’une action sur plusieurs signalements sélectionnés
  const actionMultiple = async type => {
    if (!selectionnes.length) return toast.error("Aucun signalement sélectionné")
    if (!confirm(`${selectionnes.length} → ${type === "ban" ? "BANNIR" : "SUPPRIMER"} ?`)) return
    for (const id of selectionnes) {
      const s = signalements.find(x => x._id === id)
      if (s) await actionSignalement(type === "ban" ? "ban" : "delete", s)
    }
    setSelectionnes([])
  }

  // Exportation de la liste en CSV
  const exporterCSV = () => {
    const enTete = "ID,Type,Rapporteur,Cible,Motif,Date,Statut,Banni?\n"
    const lignes = filtres.map(s =>
      [
        s._id,
        s.targetType,
        s.reportedBy.username,
        s.targetUser.username,
        s.reason,
        format(new Date(s.createdAt), "dd/MM HH:mm"),
        s.status,
        s.targetUser.banned ? "OUI" : "NON",
      ].join(",")
    )
    const blob = new Blob(["\uFEFF" + enTete + lignes.join("\n")], { type: "text/csv" })
    const a = document.createElement("a")
    a.href = URL.createObjectURL(blob)
    a.download = `signalements_${format(new Date(), "dd-MM")}.csv`
    a.click()
    toast.success("Fichier CSV exporté")
  }

  // Application des filtres et recherche
  const filtres = useMemo(
    () =>
      signalements
        .filter(s => s.targetType === (onglet === "posts" ? "post" : "comment"))
        .filter(s => filtreStatut === "all" || s.status === filtreStatut)
        .filter(s => !recherche || JSON.stringify(s).toLowerCase().includes(recherche.toLowerCase())),
    [signalements, onglet, filtreStatut, recherche]
  )

  const basculerSelection = id =>
    setSelectionnes(p => (p.includes(id) ? p.filter(x => x !== id) : [...p, id]))
  const toutSelectionner = () => setSelectionnes(filtres.map(x => x._id))

  // Rendu principal du composant
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 to-purple-950 text-white">
      {/* En-tête principale */}
      <div className="flex justify-between items-center p-4 border-b border-gray-800">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <ShieldCheck className="text-blue-400 w-8 h-8" /> Gestion des signalements
        </h1>
        <div className="flex gap-3">
          <button onClick={chargerSignalements} className="px-4 py-2 bg-blue-600 rounded-lg hover:bg-blue-700 flex items-center gap-2">
            <RefreshCw className={`w-4 h-4 ${chargement && "animate-spin"}`} /> Actualiser
          </button>
          <button onClick={exporterCSV} className="px-4 py-2 bg-green-600 rounded-lg hover:bg-green-700 flex items-center gap-2">
            <Download className="w-4 h-4" /> Exporter
          </button>
        </div>
      </div>

      {/* Zone de filtres */}
      <div className="p-4 flex flex-wrap gap-3 items-center">
        {["posts", "comments"].map(t => (
          <button
            key={t}
            onClick={() => setOnglet(t)}
            className={`px-4 py-2 rounded-lg ${onglet === t ? "bg-blue-600" : "bg-gray-800"}`}
          >
            {t === "posts" ? "Publications" : "Commentaires"} ({signalements.filter(x => x.targetType === (t === "posts" ? "post" : "comment")).length})
          </button>
        ))}
        <input
          placeholder="Rechercher..."
          value={recherche}
          onChange={e => setRecherche(e.target.value)}
          className="bg-gray-800 px-4 py-2 rounded-lg flex-1"
        />
        <select
          value={filtreStatut}
          onChange={e => setFiltreStatut(e.target.value)}
          className="bg-gray-800 px-3 py-2 rounded-lg"
        >
          <option value="all">Tous</option>
          <option value="en attente">En attente</option>
          <option value="résolu">Résolus</option>
        </select>
      </div>

      {/* Tableau des signalements */}
      {chargement ? (
        <div className="flex justify-center py-20">
          <RefreshCw className="w-12 h-12 animate-spin text-blue-400" />
        </div>
      ) : filtres.length === 0 ? (
        <div className="text-center py-20">
          <AlertCircle className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          Aucun signalement trouvé
        </div>
      ) : (
        <div className="overflow-x-auto p-4">
          <table className="w-full min-w-[800px] border border-gray-800 rounded-lg overflow-hidden">
            <thead className="bg-gray-800 text-left">
              <tr>
                <th className="p-3"><input type="checkbox" onChange={toutSelectionner} /></th>
                <th className="p-3">Rapporteur</th>
                <th className="p-3">Utilisateur visé</th>
                <th className="p-3">Contenu signalé</th>
                <th className="p-3">Motif</th>
                <th className="p-3">Date</th>
                <th className="p-3">Statut</th>
                <th className="p-3 text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtres.map((r, i) => (
                <tr key={r._id} className={`border-t border-gray-800 ${i % 2 ? "bg-gray-900/30" : ""}`}>
                  <td className="p-3"><input type="checkbox" checked={selectionnes.includes(r._id)} onChange={() => basculerSelection(r._id)} /></td>
                  <td className="p-3">@{r.reportedBy.username}</td>
                  <td className="p-3">{r.targetUser?._id ? `@${r.targetUser.username}` : <i className="text-gray-500">supprimé</i>}</td>
                  <td className="p-3 text-gray-300 truncate max-w-60">{r.targetContent}</td>
                  <td className="p-3 text-red-400">{r.reason}</td>
                  <td className="p-3 text-gray-400">{format(new Date(r.createdAt), "dd/MM HH:mm")}</td>
                  <td className="p-3">
                    <span className={`px-3 py-1 rounded-full text-xs font-bold ${r.status === "résolu" ? "bg-green-600" : "bg-yellow-600"}`}>
                      {r.status}
                    </span>
                  </td>
                  <td className="p-3 text-center">
                    <div className="flex gap-1 justify-center">
                      <button onClick={() => setModal(r)} className="p-1.5 bg-blue-600/20 hover:bg-blue-600/40 rounded"><Eye className="w-4 h-4 text-blue-400" /></button>
                    {r.targetId && (
                            <a
                              href={
                                r.targetType === "comment"
                                  ? `/post/${r.postParentId}#comment-${r.targetId}`   
                                  : `/post/${r.targetId}`                           
                              }
                              target="_blank"
                              rel="noreferrer"
                              className="p-1.5 bg-purple-600/20 hover:bg-purple-600/40 rounded"
                            >
                              <ExternalLink className="w-4 h-4 text-purple-400" />
                            </a>
                          )}
                      <button onClick={() => actionSignalement("delete", r)} className="p-1.5 bg-red-600/20 hover:bg-red-600/40 rounded"><Trash2 className="w-4 h-4 text-red-400" /></button>
                      {r.status !== "résolu" && (
                        <button onClick={() => actionSignalement("resolve", r)} className="p-1.5 bg-green-600/20 hover:bg-green-600/40 rounded"><Check className="w-4 h-4 text-green-400" /></button>
                      )}
                      <button onClick={() => actionSignalement("ban", r)} className="p-1.5 bg-orange-600/20 hover:bg-orange-600/40 rounded"><Ban className="w-4 h-4 text-orange-400" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Fenêtre modale d’un signalement */}
      {modal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4" onClick={() => setModal(null)}>
          <div className="bg-gray-900 rounded-2xl shadow-2xl max-w-xl w-full overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="p-6 border-b border-gray-800">
              <h3 className="text-2xl font-bold">Détail du signalement</h3>
            </div>
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-gray-500 text-sm">Rapporteur</p>
                  <p className="font-bold">@{modal.reportedBy.username}</p>
                </div>
                <div>
                  <p className="text-gray-500 text-sm">Utilisateur visé</p>
                  {modal.targetUser._id ? (
                    <Link to={`/profile/${modal.targetUser._id}`} className={`font-bold ${modal.targetUser.banned ? "text-red-400" : "text-orange-400"}`}>
                      @{modal.targetUser.username} {modal.targetUser.banned && "(BANNI)"}
                    </Link>
                  ) : (
                    <p className="text-gray-500 italic">supprimé</p>
                  )}
                </div>
              </div>
              <div>
                <p className="text-gray-500 text-sm">Contenu signalé</p>
                <p className="bg-gray-800 p-4 rounded-lg text-gray-300 whitespace-pre-wrap">{modal.targetContent || "supprimé"}</p>
              </div>
              <div className="flex justify-between">
                <div>
                  <p className="text-gray-500 text-sm">Motif</p>
                  <p className="text-red-400 font-bold">{modal.reason}</p>
                </div>
                <div>
                  <p className="text-gray-500 text-sm">Date</p>
                  <p className="text-gray-300">{format(new Date(modal.createdAt), "dd MMM HH:mm", { locale: fr })}</p>
                </div>
              </div>
            </div>

            {/* Actions dans la fenêtre modale */}
            <div className="p-6 border-t border-gray-800 flex flex-wrap justify-end gap-3">
              <button onClick={() => { actionSignalement("delete", modal); setModal(null) }} className="px-4 py-2 bg-red-600 rounded-lg hover:bg-red-700">Supprimer le signalement</button>
              {modal.targetId && (
                <button onClick={async () => {
                  try {
                      if (!confirm("Supprimer définitivement ce contenu ?")) return
                  const endpoint =
                          modal.targetType === "post"
                            ? `/api/admin/posts/${modal.postParentId}`  
                            : `/api/admin/comments/${modal.targetId}`; 

                          await API.delete(endpoint)
                      toast.success("Contenu supprimé")
                      setSignalements(prev => prev.map(r => r._id === modal._id ? { ...r, targetContent: "supprimé", status: "résolu" } : r))
                      setModal(null)
                  } catch {
                    toast.error("Erreur lors de la suppression du contenu")
                  }
                }} className="px-4 py-2 bg-purple-600 rounded-lg hover:bg-purple-700">Supprimer le contenu</button>
              )}
              <button onClick={() => { actionSignalement("ban", modal); setModal(null) }} className="px-4 py-2 bg-orange-600 rounded-lg hover:bg-orange-700">Bannir</button>
              <button onClick={() => { actionSignalement("resolve", modal); setModal(null) }} className="px-4 py-2 bg-green-600 rounded-lg hover:bg-green-700">Résoudre</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
