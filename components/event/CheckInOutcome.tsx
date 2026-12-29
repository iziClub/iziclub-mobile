import React from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { Colors, Radius, Spacing, Typography } from "@/constants/theme";
import Icon from "@/components/ui/Icon";
import Button from "@/components/ui/Button";
import { CheckInState } from "@/hooks/useCheckIn";
import { CHECK_IN_ERROR_MESSAGES } from "@/utils/checkIn";

type Props = {
  state: Exclude<CheckInState, { step: "idle" }>;
  /** Ouvre la page de l'événement pointé. */
  onSeeEvent: (eventId: string) => void;
  /** Relance un scan ou une tentative ; absent si ce n'est pas possible depuis cet écran. */
  onRetry?: () => void;
  onLogin: () => void;
  onClose: () => void;
};

const formatTime = (iso: string) =>
  new Date(iso).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }).replace(":", "h");

/** Résultat d'un enregistrement de présence : en cours, réussi ou refusé (F27). */
export default function CheckInOutcome({ state, onSeeEvent, onRetry, onLogin, onClose }: Props) {
  if (state.step === "loading") {
    return (
      <View style={styles.card} accessibilityLiveRegion="polite">
        <ActivityIndicator size="large" color={Colors.noir} />
        <Text style={styles.message}>Enregistrement de ta présence…</Text>
      </View>
    );
  }

  if (state.step === "success") {
    const { result } = state;
    return (
      <View style={styles.card} accessibilityLiveRegion="polite">
        <View style={[styles.badge, { backgroundColor: Colors.vertClair }]}>
          <Icon name="checkmark-circle" size={32} color={Colors.vertFonce} />
        </View>
        <Text style={styles.title}>
          {result.alreadyCheckedIn
            ? `Présence déjà enregistrée à ${formatTime(result.checkedInAt)}`
            : "Présence enregistrée"}
        </Text>
        <Text style={styles.message}>
          {result.eventName}
          {result.alreadyCheckedIn ? "" : `\nPointage à ${formatTime(result.checkedInAt)}`}
        </Text>
        <Button label="Voir l'événement" size="l" fullWidth onPress={() => onSeeEvent(result.eventId)} />
        <Button label="Fermer" variant="tertiaire" fullWidth onPress={onClose} />
      </View>
    );
  }

  const { title, message } = CHECK_IN_ERROR_MESSAGES[state.kind];
  return (
    <View style={styles.card} accessibilityLiveRegion="polite">
      <View style={[styles.badge, { backgroundColor: Colors.rougeClair }]}>
        <Icon name="alert-circle" size={32} color={Colors.rouge} />
      </View>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.message}>{message}</Text>
      {state.kind === "unauthenticated" ? (
        <Button label="Se connecter" size="l" fullWidth onPress={onLogin} />
      ) : onRetry ? (
        <Button label="Réessayer" size="l" fullWidth onPress={onRetry} />
      ) : null}
      <Button label="Fermer" variant="tertiaire" fullWidth onPress={onClose} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.blanc,
    borderRadius: Radius.l,
    padding: Spacing[6],
    alignItems: "center",
    gap: Spacing[3],
  },
  badge: {
    width: 64,
    height: 64,
    borderRadius: Radius.full,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing[1],
  },
  title: { ...Typography.titre3, color: Colors.noir, textAlign: "center" },
  message: { ...Typography.texte, color: Colors.grisTexte, textAlign: "center", marginBottom: Spacing[2] },
});
