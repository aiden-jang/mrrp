import { mixHex, type Scene } from "./hours.js";

export function windowGlass(scene: Scene, raining: boolean, snowing: boolean) {
  // Mix weather after night or rainy nights glow like noon.
  if (scene.lightPhase === "night") {
    if (raining) return mixHex("#2b3450", "#718aa1", 0.34);
    if (snowing) return mixHex("#2b3450", "#cfd8e2", 0.3);
    return "#2b3450";
  }
  if (raining) return mixHex(scene.wallTop, "#718aa1", 0.58);
  if (snowing) return mixHex(scene.wallTop, "#cfd8e2", 0.62);
  if (scene.lightPhase === "dawn") return "#c79aaa";
  if (scene.lightPhase === "golden") return "#d99672";
  if (scene.lightPhase === "evening") return "#685b7d";
  return mixHex("#b7d8dc", scene.beamWarm, 0.2);
}
