import React, { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Colors, Spacing } from "@/constants/theme";
import CheckInOutcome from "@/components/event/CheckInOutcome";
import { useAuth } from "@/context/AuthContext";
import { CheckInState, useCheckIn } from "@/hooks/useCheckIn";

/**
 * Présence enregistrée depuis un lien `…/check-in/<jeton>` ouvert dans l'application (F27) :
 * même résultat que le scan, sans passer par l'appareil photo.
 */
export default function CheckInLinkScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const params = useLocalSearchParams<{ token: string }>();
  const token = Array.isArray(params.token) ? params.token[0] : params.token;
  const { state, submit } = useCheckIn();
  const isLoggedIn = !!user;

  useEffect(() => {
    if (isLoggedIn && token) submit(token);
  }, [isLoggedIn, token, submit]);

  const shown: Exclude<CheckInState, { step: "idle" }> = !isLoggedIn
    ? { step: "error", kind: "unauthenticated" }
    : state.step === "idle"
      ? { step: "loading" }
      : state;

  return (
    <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
      <View style={styles.centered}>
        <CheckInOutcome
          state={shown}
          onSeeEvent={(eventId) => router.replace(`/event/${eventId}`)}
          onRetry={token ? () => submit(token) : undefined}
          onLogin={() => router.push("/(auth)/login")}
          onClose={() => router.replace("/home")}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.fond },
  centered: { flex: 1, justifyContent: "center", padding: Spacing[5] },
});
