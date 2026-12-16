import { createStatelessHistory } from "./stateless.js";
import { createArrayHistory } from "./array.js";
import { createMapHistory } from "./map.js";

export const HISTORY_MODES = ["stateless", "array", "map"];

/** Picks the history store for a teaching stage. "map" is the real one. */
export function createHistory(mode = "map") {
  if (mode === "stateless") return createStatelessHistory();
  if (mode === "array") return createArrayHistory();
  if (mode === "map") return createMapHistory();
  throw new Error(`HISTORY_MODE must be one of: ${HISTORY_MODES.join(", ")}`);
}
