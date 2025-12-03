import React from "react";

// Élément de menu cliquable (avec icône et style optionnel dangereux)
export function MenuItem({ icon, label, onClick, danger = false }) {
  return (
    <button
      onClick={onClick} // Gérer le clic sur l'élément du menu
      className={`w-full flex items-center gap-3 px-4 py-2.5 text-left text-sm transition-colors ${
        danger
          ? "text-red-500 hover:bg-red-500/10" // Style danger pour actions sensibles
          : "text-gray-200 hover:bg-white/5" // Style normal
      }`}
    >
      {/* Icône du menu */}
      <span className="w-5 h-5 flex items-center justify-center">{icon}</span>
      {/* Texte du menu */}
      <span className="truncate">{label}</span>
    </button>
  );
}

// Bouton d’action (like, retweet, etc.) avec compteur et état actif
export function ActionButton({
  icon,
  count,
  onClick,
  active,
  activeColor = "text-sky-500",
  className = "",
}) {
  // Définir les classes CSS selon l'état actif ou non
  const activeClasses = active
    ? activeColor
    : "text-gray-500 hover:" + activeColor;

  return (
    <button
      onClick={onClick} // Gérer le clic sur le bouton d'action
      className={`flex items-center gap-2 p-2 rounded-full hover:bg-gray-800/50 transition-all duration-200 group ${activeClasses} ${className}`}
    >
      {/* Icône du bouton */}
      <span className="w-5 h-5 flex items-center justify-center">{icon}</span>
      {/* Afficher le compteur si défini */}
      {typeof count !== "undefined" && <span className="text-sm">{count}</span>}
    </button>
  );
}

// Fenêtre modale simple (avec titre, bouton de fermeture et contenu)
export function Modal({ title, onClose, children, className = "max-w-md" }) {
  return (
    // Fond semi-transparent couvrant toute la fenêtre
    <div className="fixed inset-0 bg-black/60 flex justify-center items-center z-[9999] p-4">
      <div
        className={`bg-gray-900 rounded-2xl p-5 w-full ${className} border border-gray-800 shadow-xl relative max-h-[80vh] overflow-y-auto`}
      >
        {/* Bouton de fermeture en haut à droite */}
        <button
          className="absolute top-3 right-3 text-gray-400 hover:text-gray-200"
          onClick={onClose} // Gérer la fermeture de la modale
        >
          <span className="w-5 h-5">×</span>
        </button>

        {/* Affichage du titre si défini */}
        {title && (
          <h2 className="text-white text-lg font-semibold mb-3">{title}</h2>
        )}

        {/* Contenu de la modale */}
        {children}
      </div>
    </div>
  );
}
