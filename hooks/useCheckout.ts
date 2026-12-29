import { useCallback, useState } from "react";
import { Alert, AppState, Platform } from "react-native";
import * as WebBrowser from "expo-web-browser";
import { Colors } from "@/constants/colors";
import { Checkout, getPayment } from "@/services/payments.service";
import { CheckoutOutcome, checkoutErrorMessage, outcomeFromStatus } from "@/utils/payment";

/** Stripe confirme en général en quelques secondes : on relance brièvement tant que c'est « en attente ». */
const CONFIRMATION_RETRIES = 4;
const CONFIRMATION_DELAY_MS = 1500;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Sur Android, le navigateur intégré rend la main dès son ouverture : on attend
 * que l'application repasse au premier plan avant d'interroger l'API.
 */
function waitForReturnToApp(): Promise<void> {
  return new Promise((resolve) => {
    let left = false;
    const subscription = AppState.addEventListener("change", (status) => {
      if (status !== "active") {
        left = true;
      } else if (left) {
        subscription.remove();
        resolve();
      }
    });
  });
}

async function confirmPayment(paymentId: string): Promise<CheckoutOutcome> {
  for (let attempt = 0; ; attempt++) {
    const outcome = outcomeFromStatus((await getPayment(paymentId)).status);
    if (outcome !== "pending" || attempt >= CONFIRMATION_RETRIES) return outcome;
    await wait(CONFIRMATION_DELAY_MS);
  }
}

/**
 * Paiement en ligne (F41 / F26) : ouvre la page Stripe dans le navigateur intégré,
 * puis, au retour dans l'application, demande à l'API l'état réel du paiement.
 *
 * `pay` renvoie « paid » (confirmé), « pending » (page fermée sans payer, ou
 * confirmation pas encore arrivée) ou « failed » ; null si le paiement n'a pas pu s'ouvrir.
 */
export function useCheckout() {
  const [paying, setPaying] = useState(false);
  // Le club n'accepte pas (encore) le paiement en ligne : l'écran désactive son bouton.
  const [unavailable, setUnavailable] = useState(false);

  const pay = useCallback(async (createCheckout: () => Promise<Checkout>): Promise<CheckoutOutcome | null> => {
    setPaying(true);
    try {
      let checkout: Checkout;
      try {
        checkout = await createCheckout();
      } catch (error) {
        const response = (error as { response?: { status?: number; data?: { code?: string } } })?.response;
        // Déjà payé (retour après un paiement confirmé entre-temps) : rien à ouvrir.
        if (response?.data?.code === "E_ALREADY_PAID") return "paid";
        if (response?.data?.code === "E_CLUB_PAYMENTS_NOT_ENABLED") setUnavailable(true);
        Alert.alert("Paiement indisponible", checkoutErrorMessage(response?.status, response?.data?.code));
        return null;
      }

      const returned = Platform.OS === "android" ? waitForReturnToApp() : null;
      const browser = await WebBrowser.openBrowserAsync(checkout.checkoutUrl, {
        controlsColor: Colors.noir,
        dismissButtonStyle: "close",
      });
      if (returned && browser.type === "opened") await returned;

      try {
        return await confirmPayment(checkout.paymentId);
      } catch {
        // Le paiement a pu aboutir : la confirmation arrivera, l'écran se mettra à jour.
        return "pending";
      }
    } finally {
      setPaying(false);
    }
  }, []);

  return { pay, paying, unavailable };
}
