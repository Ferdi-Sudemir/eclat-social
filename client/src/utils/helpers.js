// src/components/helpers.js

import { formatDistanceToNow } from "date-fns";
import frLocale from "date-fns/locale/fr";

// Convertit les @mentions, #hashtags et URLs en liens cliquables
export function linkify(text) {
  if (!text) return "";
  let processedText = text;

  // Transformer @utilisateur en lien
  processedText = processedText.replace(
    /@([a-zA-Z0-9_.]+)/g,
    (match) =>
      `<a href="/profile/${match.slice(1)}" class="text-sky-500 hover:underline">${match}</a>`
  );

  // Transformer #hashtag en lien
  processedText = processedText.replace(
    /#([a-zA-Z0-9_]+)/g,
    (match, hashtag) =>
      `<a href="/explore?q=${encodeURIComponent(hashtag)}" class="text-sky-500 hover:underline">${match}</a>`
  );

  // Transformer les URLs en liens cliquables
  processedText = processedText.replace(
    /(https?:\/\/[^\s]+)/g,
    (url) =>
      `<a href="${url}" target="_blank" rel="noopener noreferrer" class="text-sky-500 hover:underline break-words">${url}</a>`
  );

  return processedText;
}

// Extrait l'ID YouTube depuis une URL
export function getYouTubeId(url) {
  if (!url) return null;

  const regExp =
    /^.*(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|v\/))([^#&?]{11}).*/i;

  const match = url.match(regExp);
  return match && match[1] ? match[1] : null;
}

// Formate une date en "il y a X minutes/heures" (en français)
export function formatDate(dateStr) {
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return "";
  return formatDistanceToNow(date, { addSuffix: true, locale: frLocale });
}

// Envoie une notification/toast globale
export function notify(message, type = "info") {
  try {
    window.dispatchEvent(
      new CustomEvent("app:notify", { detail: { message, type } })
    );
  } catch (e) {
    console.log(`${type.toUpperCase()}: ${message}`);
  }
}
