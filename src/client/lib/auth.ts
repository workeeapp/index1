import type { AuthMeResponse, LoginResponse, PublicUser } from "@shared/types";
import { apiFetch } from "./client.ts";

export async function loginRequest(username: string, password: string): Promise<PublicUser> {
  const payload = await apiFetch<LoginResponse>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ username, password }),
  });

  return payload.user;
}

export async function logoutRequest(): Promise<void> {
  await apiFetch<{ success: boolean }>("/api/auth/logout", {
    method: "POST",
  });
}

export async function fetchCurrentUser(): Promise<AuthMeResponse> {
  return apiFetch<AuthMeResponse>("/api/auth/me");
}
