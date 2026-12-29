import React, { useEffect, useRef } from "react";
import { Linking, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { CameraView, useCameraPermissions } from "expo-camera";
import { Colors, Radius, Spacing, Typography } from "@/constants/theme";
import Button from "@/components/ui/Button";
import IconButton from "@/components/ui/IconButton";
import Icon from "@/components/ui/Icon";
import CheckInOutcome from "@/components/event/CheckInOutcome";
import { useCheckIn } from "@/hooks/useCheckIn";
import { useAuth } from "@/context/AuthContext";

/** Scan du QR code de présence affiché par le club le jour de l'événement (F27). */
export default function CheckInScannerScreen() {
  const router = useRouter();
  const [permission, requestPermission] = useCameraPermissions();
  const { state, submit, reset } = useCheckIn();
  // La caméra lit le même code plusieurs fois par seconde : un seul envoi par scan.
  const locked = useRef(false);

  const close = () => (router.canGoBack() ? router.back() : router.replace("/home"));

  const handleScanned = ({ data }: { data: string }) => {
    if (locked.current) return;
    locked.current = true;
    submit(data);
  };

  const scanAgain = () => {
    locked.current = false;
    reset();
  };

  // Nouvelle connexion après « Connexion requise » : on rouvre le scanner.
  const { user } = useAuth();
  const needsLogin = state.step === "error" && state.kind === "unauthenticated";
  const userAtLastRender = useRef(user);
  useEffect(() => {
    const loggedInAgain = !!user && user !== userAtLastRender.current;
    userAtLastRender.current = user;
    if (loggedInAgain && needsLogin) {
      locked.current = false;
      reset();
    }
  }, [user, needsLogin, reset]);

  const renderBody = () => {
    if (state.step !== "idle") {
      return (
        <View style={styles.centered}>
          <CheckInOutcome
            state={state}
            onSeeEvent={(eventId) => router.replace(`/event/${eventId}`)}
            onRetry={scanAgain}
            onLogin={() => router.push("/(auth)/login")}
            onClose={close}
          />
        </View>
      );
    }

    if (!permission) return <View style={styles.centered} />;

    if (!permission.granted) {
      return (
        <View style={styles.centered}>
          <View style={styles.permissionCard}>
            <Icon name="qr-code" size={32} color={Colors.noir} />
            <Text style={styles.permissionTitle}>Autorise l&apos;appareil photo</Text>
            <Text style={styles.permissionText}>
              iziClub a besoin de l&apos;appareil photo pour lire le QR code de présence de l&apos;événement.
            </Text>
            {permission.canAskAgain ? (
              <Button label="Autoriser l'appareil photo" size="l" fullWidth onPress={requestPermission} />
            ) : (
              <Button label="Ouvrir les réglages" size="l" fullWidth onPress={() => Linking.openSettings()} />
            )}
          </View>
        </View>
      );
    }

    return (
      <View style={styles.cameraWrapper}>
        <CameraView
          style={StyleSheet.absoluteFill}
          facing="back"
          barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
          onBarcodeScanned={handleScanned}
        />
        <View style={styles.frame} pointerEvents="none" />
        <Text style={styles.hint}>Place le QR code affiché par le club dans le cadre.</Text>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
      <View style={styles.header}>
        <IconButton name="arrow-back" accessibilityLabel="Retour" onPress={close} />
        <Text style={styles.headerTitle}>Scanner ma présence</Text>
        <View style={{ width: 44 }} />
      </View>
      {renderBody()}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.fond },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Spacing[4],
    height: 56,
  },
  headerTitle: { ...Typography.titre3, fontSize: 18, color: Colors.noir },
  centered: { flex: 1, justifyContent: "center", padding: Spacing[5] },
  cameraWrapper: {
    flex: 1,
    margin: Spacing[4],
    borderRadius: Radius.l,
    overflow: "hidden",
    backgroundColor: Colors.noir,
    alignItems: "center",
    justifyContent: "center",
  },
  frame: {
    width: 240,
    height: 240,
    borderRadius: Radius.l,
    borderWidth: 3,
    borderColor: Colors.blanc,
  },
  hint: {
    ...Typography.label,
    color: Colors.blanc,
    textAlign: "center",
    marginTop: Spacing[5],
    paddingHorizontal: Spacing[6],
  },
  permissionCard: {
    backgroundColor: Colors.blanc,
    borderRadius: Radius.l,
    padding: Spacing[6],
    alignItems: "center",
    gap: Spacing[3],
  },
  permissionTitle: { ...Typography.titre3, color: Colors.noir, textAlign: "center" },
  permissionText: { ...Typography.texte, color: Colors.grisTexte, textAlign: "center", marginBottom: Spacing[2] },
});
