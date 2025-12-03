import React from "react";
import { Play as PlayIcon } from "lucide-react";
import { linkify, getYouTubeId } from "../utils/helpers.js";

// Affiche le contenu d’un post (texte + détection des liens YouTube)
export default function ContentRenderer({ text, isQuoted = false }) {
  if (!text) return null;
  const trimmedText = text.trim();
  const ytId = getYouTubeId(trimmedText); // ID YouTube si trouvé
  const isPureLink = ytId && /^https?:\/\//i.test(trimmedText); // Si le texte est un lien direct
  const contentClass = isQuoted ? "text-gray-300 text-sm" : "text-gray-200 text-[15px]";

  // Affichage spécial si le post est uniquement un lien YouTube
  if (isPureLink) {
    return (
      <div className="relative mb-2 group">
        <a
          href={trimmedText}
          target="_blank"
          rel="noopener noreferrer"
          className="block rounded-2xl overflow-hidden"
        >
          <img
            src={`https://img.youtube.com/vi/${ytId}/0.jpg`}
            alt="Vignette YouTube"
            className="w-full rounded-2xl object-cover max-h-[500px]"
          />
          <div className="absolute inset-0 flex items-center justify-center bg-black/20 rounded-2xl opacity-100 group-hover:opacity-90 transition-opacity">
            <PlayIcon className="w-12 h-12 text-white opacity-85" />
          </div>
        </a>

        {/* Lien affiché sous la miniature */}
        <p
          className={`text-gray-400 text-xs mt-2 ${
            isQuoted ? "text-gray-400" : ""
          } break-words`}
        >
          {trimmedText}
        </p>

        {/* Texte explicatif */}
        <p className={`text-gray-400 text-xs ${isQuoted ? "text-gray-400" : ""}`}>
          Vidéo YouTube
        </p>
      </div>
    );
  }

  // Affichage normal + miniature YouTube si trouvée dans le texte
  return (
    <>
      {/* Texte du post avec linkify */}
      <p
        className={`leading-relaxed break-words whitespace-pre-line ${contentClass} mb-2`}
        dangerouslySetInnerHTML={{ __html: linkify(text) }}
      />

      {/* Miniature YouTube si le lien est dans le texte */}
      {ytId && (
        <div className="relative mb-2 group">
          <a
            href={trimmedText}
            target="_blank"
            rel="noopener noreferrer"
            className="block rounded-2xl overflow-hidden"
          >
            <img
              src={`https://img.youtube.com/vi/${ytId}/0.jpg`}
              alt="Vignette YouTube"
              className="w-full rounded-2xl object-cover max-h-[500px]"
            />
            <div className="absolute inset-0 flex items-center justify-center bg-black/20 rounded-2xl">
              <PlayIcon className="w-12 h-12 text-white opacity-80" />
            </div>
          </a>
        </div>
      )}
    </>
  );
}
