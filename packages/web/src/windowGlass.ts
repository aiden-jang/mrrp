import { mixHex, type Scene } from "./hours.js";
import type { WeatherFrame } from "./roomWeather.js";

export function windowGlass(
  scene: Scene,
  raining: boolean,
  snowing: boolean,
  weather?: WeatherFrame,
): string {
  if (weather) {
    const { rain, snow, cloud, clear } = weather;
    const fair = windowGlass(scene, false, false);
    if (cloud === 1) return mixHex(fair, "#73879e", 0.64);
    if (rain === 1 || snow === 1) return windowGlass(scene, rain === 1, snow === 1);
    const wet = rain + snow;
    const dry = cloud ? mixHex(fair, "#73879e", (0.64 * cloud) / (cloud + clear)) : fair;
    if (!wet) return dry;
    const tint = mixHex(windowGlass(scene, true, false), windowGlass(scene, false, true), snow / wet);
    return mixHex(dry, tint, wet);
  }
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
