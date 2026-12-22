import { cache } from "react";
import { apiRequest } from "./api";
import type { ApiSuccess } from "@/types/api";

export type Entry = {
  kind: "banner" | "announcement" | "faq" | "template" | "page";
  key: string;
  title: string;
  body: string;
  published: boolean;
  updatedAt?: string;
};
export type SiteContent = {
  entries: Entry[];
  maintenanceMode: boolean;
  announcement: string;
  platformName: string;
  logoUrl: string;
  supportEmail: string;
  tagline: string;
  allowSignups: boolean;
};

export const getContent = cache(async () => {
  const result = await apiRequest<ApiSuccess<SiteContent>>("/content").catch(() => null);
  return result?.data ?? null;
});
