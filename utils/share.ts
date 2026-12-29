import { Platform, Share } from "react-native";
import { APP_STORE_LINK } from "@/constants/links";

type ShareContent = {
  /** Titre du partage (objet d'un e-mail, titre de la feuille Android). */
  title: string;
  /** Texte de présentation, sans lien. */
  text: string;
  /** Lien public du club ou de l'événement. */
  link: string;
};

/**
 * Texte partagé : la présentation, le lien public puis la fiche App Store.
 * Sur iOS le lien public est passé à part (`url`) pour que les messageries
 * affichent son aperçu ; ailleurs il est écrit dans le message.
 */
export function buildShareMessage({ text, link }: Pick<ShareContent, "text" | "link">, os: string = Platform.OS): string {
  const lines = [text.trim()];
  if (os !== "ios") lines.push(`Voir sur iziClub : ${link}`);
  // Inutile de répéter la fiche App Store quand c'est déjà le lien partagé.
  if (link !== APP_STORE_LINK) lines.push(`Télécharger l'application : ${APP_STORE_LINK}`);
  return lines.join("\n\n");
}

/** Ouvre la feuille de partage du téléphone (réseaux sociaux, messageries, copie du lien…). */
export async function shareLink(content: ShareContent): Promise<void> {
  try {
    await Share.share(
      {
        title: content.title,
        message: buildShareMessage(content),
        ...(Platform.OS === "ios" ? { url: content.link } : {}),
      },
      { dialogTitle: content.title, subject: content.title }
    );
  } catch (error) {
    console.error("Erreur partage natif :", error);
  }
}
