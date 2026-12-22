import type { ApiSuccess } from "@/types/api";
import type { AuthResponse, PublicUser, SignupPolicy } from "@/types/auth";
import type { DashboardData } from "@/types/table";
import { apiRequest, browserCsrf } from "./api";
import { accessCookie } from "./auth-config";

export async function ensureCsrf() {
  await browserCsrf();
}

export async function getSignupPolicy() {
  const response = await apiRequest<ApiSuccess<SignupPolicy>>("/auth/signup-policy");
  return response.data;
}

export async function getCurrentUser(): Promise<PublicUser | null> {
  if (typeof window === "undefined") {
    const { cookies } = await import("next/headers");
    const store = await cookies();
    if (!store.get(accessCookie)) {
      return null;
    }
  }

  try {
    const response = await apiRequest<ApiSuccess<{ user: PublicUser }>>("/auth/me", {
      session: true,
    });
    return response.data.user;
  } catch {
    return null;
  }
}

export async function registerAccount(input: {
  fullName: string;
  username?: string;
  email: string;
  mobileNumber: string;
  password: string;
  confirmPassword: string;
  termsAccepted: boolean;
  ageConfirmed: boolean;
  confirmedMinAge: number;
  jurisdiction: string;
}) {
  const response = await apiRequest<ApiSuccess<AuthResponse>>("/auth/register", {
    method: "POST",
    body: JSON.stringify(input),
  });
  return response.data.user;
}

export async function loginAccount(input: {
  identifier: string;
  password: string;
  rememberMe: boolean;
}) {
  const response = await apiRequest<ApiSuccess<AuthResponse>>("/auth/login", {
    method: "POST",
    body: JSON.stringify(input),
  });
  return response.data.user;
}

export async function logoutAccount() {
  await apiRequest<ApiSuccess<{ loggedOut: boolean }>>("/auth/logout", {
    method: "POST",
  });
}

export async function forgotPassword(email: string) {
  const response = await apiRequest<ApiSuccess<{ message: string }>>(
    "/auth/forgot-password",
    {
      method: "POST",
      body: JSON.stringify({ email }),
    },
  );
  return response.data.message;
}

export async function resetPassword(input: {
  token: string;
  password: string;
  confirmPassword: string;
}) {
  const response = await apiRequest<ApiSuccess<{ message: string }>>(
    "/auth/reset-password",
    {
      method: "POST",
      body: JSON.stringify(input),
    },
  );
  return response.data.message;
}

export async function verifyEmail(token: string) {
  const response = await apiRequest<ApiSuccess<AuthResponse>>("/auth/verify-email", {
    method: "POST",
    body: JSON.stringify({ token }),
  });
  return response.data.user;
}

export async function resendVerification() {
  const response = await apiRequest<ApiSuccess<{ message: string }>>(
    "/auth/resend-verification",
    { method: "POST" },
  );
  return response.data.message;
}

export async function getDashboard() {
  const response = await apiRequest<ApiSuccess<DashboardData>>("/me/dashboard", {
    session: true,
  });
  return response.data;
}
