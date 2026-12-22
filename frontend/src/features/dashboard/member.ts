import { redirect } from "next/navigation";
import { cache } from "react";
import { ApiError } from "@/services/api-error";
import { getPreferences } from "@/services/me";

export const memberPreferences = cache(getPreferences);

export async function memberData<T>(path: string, request: Promise<T>) {
  try {
    return await request;
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      redirect(`/login?next=${encodeURIComponent(path)}`);
    }
    throw error;
  }
}

export function pageNumber(value?: string) {
  const page = Number(value);
  return Number.isInteger(page) && page > 0 && page <= 100_000 ? page : 1;
}
