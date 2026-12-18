import { useCallback, useEffect, useRef, useState } from "react";
import { createConfettiSound } from "../utils/confettiSound";

export default function useConfettiSound() {
  const soundRef = useRef(null);
  const [status, setStatus] = useState("idle");

  const getSound = useCallback(() => {
    if (!soundRef.current) soundRef.current = createConfettiSound(setStatus);
    return soundRef.current;
  }, []);
  const unlock = useCallback(() => getSound().unlock(), [getSound]);
  const pop = useCallback(() => getSound().pop(), [getSound]);
  const stop = useCallback(() => soundRef.current?.stop(), []);

  useEffect(() => {
    // Clicking or pressing F on the projector page primes later automatic bursts.
    window.addEventListener("pointerdown", unlock);
    window.addEventListener("keydown", unlock);
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
      soundRef.current?.dispose();
      soundRef.current = null;
    };
  }, [unlock]);

  return { status, pop, stop, unlock };
}
