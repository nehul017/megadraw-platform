export interface HealthData {
  status: "ok" | "degraded";
  api: "ok";
  server: "up";
  mongodb: "connected" | "connecting" | "disconnecting" | "disconnected";
  environment: string;
}

export interface HealthResponse {
  success: boolean;
  data: HealthData;
}
