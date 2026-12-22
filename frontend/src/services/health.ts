import type { HealthResponse } from "@/types/health";
import { ApiError, getApiBaseUrl } from "./api";

export async function getHealth(signal?: AbortSignal): Promise<HealthResponse> {
  const response = await fetch(`${getApiBaseUrl()}/health`, {
    signal,
    cache: "no-store",
    credentials: "include",
    headers: {
      Accept: "application/json",
    },
  });

  if (response.status !== 200 && response.status !== 503) {
    throw new ApiError(`Request failed with status ${response.status}`, response.status);
  }

  return (await response.json()) as HealthResponse;
}
