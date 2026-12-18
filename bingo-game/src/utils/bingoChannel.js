// Live communication between the Admin page and the Display page.
// BroadcastChannel works between tabs/windows of the same browser and origin.

export const CHANNEL_NAME = "bingo-game";

export const BINGO_EVENTS = {
  NUMBER_CALLED: "NUMBER_CALLED",
  NUMBER_UNDO: "NUMBER_UNDO",
  PATTERN_CHANGED: "PATTERN_CHANGED",
  PATTERNS_UPDATED: "PATTERNS_UPDATED",
  WINNER_ANNOUNCED: "WINNER_ANNOUNCED",
  RESET_NUMBERS: "RESET_NUMBERS",
  NEW_GAME: "NEW_GAME",
};

let channel = null;

function getChannel() {
  if (typeof BroadcastChannel === "undefined") return null;
  if (!channel) channel = new BroadcastChannel(CHANNEL_NAME);
  return channel;
}

// message: { type, payload, state } where `state` is the full game state after the event.
export function broadcastEvent(type, payload, state) {
  getChannel()?.postMessage({ type, payload, state });
}

// Returns an unsubscribe function.
export function subscribeToBingoEvents(handler) {
  const activeChannel = getChannel();
  if (!activeChannel) return () => {};

  const onMessage = (event) => handler(event.data);
  activeChannel.addEventListener("message", onMessage);
  return () => activeChannel.removeEventListener("message", onMessage);
}
