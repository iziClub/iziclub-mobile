/**
 * useEngagement.ts
 *
 * Hook central pour gérer les interactions utilisateur :
 * - like (club & event)
 * - save / bookmark (club & event)
 * - participation (event uniquement)
 *
 */

import { Alert } from "react-native";
import { useState, useCallback } from "react";
import { likeEvent, unlikeEvent, saveEvent, unsaveEvent, unparticipateInEvent, participateInEvent } from "@/services/events.service";
import { likeClub, unlikeClub, saveClub, unsaveClub } from "@/services/clubs.service";
// ─────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────
export type ItemKind = "event" | "club";

export type EngagementItem = {
  id: string;
  kind: ItemKind;
  name: string;
  imageUrl?: string;
  // Event only
  startTime?: string;
  endTime?: string;
  location?: string;
  // Club only
  sport?: string;
};

export type EngagementState = {
  liked: boolean;
  saved: boolean;
  participating: boolean; // event only
  likeCount: number;
};

// ─────────────────────────────────────────────────────────
// Hook
// ─────────────────────────────────────────────────────────
export function useEngagement(
  item: EngagementItem,
  initial?: Partial<EngagementState>
) {
  const [state, setState] = useState<EngagementState>({
    liked: initial?.liked ?? false,
    saved: initial?.saved ?? false,
    participating: initial?.participating ?? false,
    likeCount: initial?.likeCount ?? 0,
  });

  const toggleLike = useCallback(async () => {
    const prev = state;
    const next = !prev.liked;
    if (next) {
      await (item.kind === "event" ? likeEvent(item.id) : likeClub(item.id));
    } else {
      await (item.kind === "event" ? unlikeEvent(item.id) : unlikeClub(item.id));
    }
    setState({
      ...prev,
      liked: next,
      likeCount: prev.likeCount + (next ? 1 : -1),
    });
  }, [item.id, state]);

  const toggleSave = useCallback(async () => {
    const prev = state;
    const next = !prev.saved;
    if (next) {
      await (item.kind === "event" ? saveEvent(item.id) : saveClub(item.id));
    } else {
      await (item.kind === "event" ? unsaveEvent(item.id) : unsaveClub(item.id));
    }
    setState({
      ...prev,
      saved: next
    });
  }, [item.id, state]);

  /** Renvoie true quand l'API a bien enregistré le changement. */
  const toggleParticipation = useCallback(async (): Promise<boolean> => {
    if (item.kind !== "event") return false;
    
    const prev = state;
    const next = !prev.participating;
    
    try {
      // 💡 L'appel API se fait ici, de manière parfaitement synchrone et asynchrone au bon endroit
      if (next) {
        await participateInEvent(item.id);
      } else {
        await unparticipateInEvent(item.id);
      }
      
      // On met à jour l'état uniquement si l'appel API a fonctionné
      setState({
        ...prev,
        participating: next
      });
      return true;
    } catch (error) {
      console.error("Erreur lors de la modification de la participation :", error);
      // 402 : événement payant, l'inscription passe par le bouton « S'inscrire et payer ».
      const status = (error as { response?: { status?: number } })?.response?.status;
      Alert.alert(
        "Inscription impossible",
        status === 402
          ? "Cet événement est payant : utilise le bouton « S'inscrire et payer » pour t'inscrire."
          : "Une erreur est survenue. Réessaie dans un instant."
      );
      return false;
    }

  }, [item.id, item.kind, state]);

  return { state, toggleLike, toggleSave, toggleParticipation };
}
