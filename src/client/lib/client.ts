import type { ApiErrorResponse } from "@shared/types";

export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

async function parseError(response: Response): Promise<string> {
  try {
    const payload = (await response.json()) as ApiErrorResponse;
    if (payload.error) {
      return payload.error;
    }
  } catch {
    // Ignore JSON parse failures and fall back to a generic message.
  }

  if (response.status === 401) {
    return "Unauthorized";
  }

  if (response.status >= 500) {
    return "Something went wrong. Please try again later.";
  }

  return "Unable to complete the request. Please try again.";
}

export async function apiFetch<T>(input: string, init: RequestInit = {}): Promise<T> {
  let response: Response;

  try {
    response = await fetch(input, {
      credentials: "include",
      ...init,
      headers: {
        Accept: "application/json",
        ...(init.body ? { "Content-Type": "application/json" } : {}),
        ...init.headers,
      },
    });
  } catch (error) {
    if (init.signal?.aborted || (error instanceof Error && error.name === "AbortError")) {
      throw error instanceof Error ? error : new DOMException("Aborted", "AbortError");
    }
    throw new ApiError(0, "Unable to connect. Check your network and try again.");
  }

  if (!response.ok) {
    throw new ApiError(response.status, await parseError(response));
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}
