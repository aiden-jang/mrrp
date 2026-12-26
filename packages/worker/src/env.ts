import type { Room } from "./room.js";

export interface Env {
  EVENT_LIMITER?: { limit(options: { key: string }): Promise<{ success: boolean }> };
  EVENTS?: AnalyticsEngineDataset;
  ROOM: DurableObjectNamespace<Room>;
  ASSETS: Fetcher;
  DEV_TOOLS?: string;
  AUTH_URL: string;
  APP_SESSIONS?: string;
  ACCOUNTS?: { fetch(request: Request): Promise<Response> };
  AUTH_LIMITER?: { limit(options: { key: string }): Promise<{ success: boolean }> };
  WEATHER_URL: string;
}
