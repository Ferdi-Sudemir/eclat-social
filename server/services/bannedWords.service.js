import fs from "fs";
import path from "path";

// Chemin vers le fichier de configuration des mots interdits
const filePath = path.resolve("config/bannedWords.json");

class BannedWordsService {
  // Récupère tous les mots interdits depuis le fichier JSON
  static getAll() {
    try {
      const data = JSON.parse(fs.readFileSync(filePath, "utf8"));
      return data.banned || [];
    } catch (error) {
      console.error("❌ Erreur BannedWordsService.getAll :", error);
      return [];
    }
  }

  // Ajoute un nouveau mot interdit au fichier JSON
  static async add(word) {
    try {
      if (!word) return { success: false, message: "Mot manquant" };

      const data = JSON.parse(fs.readFileSync(filePath, "utf8"));
      const lower = word.toLowerCase();

      // Vérifie si le mot existe déjà (insensible à la casse)
      if (data.banned.includes(lower)) {
        return { success: false, message: "Ce mot existe déjà" };
      }

      // Ajoute le mot à la liste
      data.banned.push(lower);
      fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
      return { success: true, message: "Mot ajouté", banned: data.banned };
    } catch (error) {
      console.error("❌ Erreur BannedWordsService.add :", error);
      return { success: false, message: "Erreur serveur" };
    }
  }

  // Supprime un mot interdit du fichier JSON
  static async delete(word) {
    try {
      const data = JSON.parse(fs.readFileSync(filePath, "utf8"));
      const initialLength = data.banned.length;
      
      // Filtre la liste pour supprimer le mot (insensible à la casse)
      data.banned = data.banned.filter((w) => w !== word.toLowerCase());

      // Vérifie si un mot a été supprimé
      if (data.banned.length === initialLength) {
        return { success: false, message: "Mot non trouvé" };
      }

      // Écrit les modifications dans le fichier
      fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
      return { success: true, message: "Mot supprimé", banned: data.banned };
    } catch (error) {
      console.error("❌ Erreur BannedWordsService.delete :", error);
      return { success: false, message: "Erreur lors de la suppression" };
    }
  }

  // Vérifie si un texte contient un mot interdit (utilisé pour filtrer posts/commentaires)
  static hasBannedWord(text = "") {
    const banned = this.getAll();
    const lowerText = text.toLowerCase();
    // Recherche si un mot interdit est présent dans le texte
    return banned.some((word) => lowerText.includes(word));
  }

  // Retourne le nombre total de mots interdits
  static getCount() {
    return this.getAll().length;
  }
}

export default BannedWordsService;