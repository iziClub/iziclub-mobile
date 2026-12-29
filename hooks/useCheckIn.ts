import { useCallback, useState } from "react";
import { CheckInResult, checkInToEvent } from "@/services/checkIn.service";
import { CheckInErrorKind, checkInErrorKind, extractCheckInToken } from "@/utils/checkIn";

export type CheckInState =
  | { step: "idle" }
  | { step: "loading" }
  | { step: "success"; result: CheckInResult }
  | { step: "error"; kind: CheckInErrorKind };

/** Enregistrement de la présence à partir du contenu d'un QR code (F27). */
export function useCheckIn() {
  const [state, setState] = useState<CheckInState>({ step: "idle" });

  const submit = useCallback(async (scanned: string) => {
    const token = extractCheckInToken(scanned);
    if (!token) {
      setState({ step: "error", kind: "unreadable" });
      return;
    }
    setState({ step: "loading" });
    try {
      setState({ step: "success", result: await checkInToEvent(token) });
    } catch (error) {
      const response = (error as { response?: { status?: number; data?: { code?: string } } })?.response;
      setState({ step: "error", kind: checkInErrorKind(response?.status, response?.data?.code) });
    }
  }, []);

  const reset = useCallback(() => setState({ step: "idle" }), []);

  return { state, submit, reset };
}
