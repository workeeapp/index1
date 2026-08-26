export interface PublicUser {
  id: number;
  username: string;
}

export interface AuthMeResponse {
  authenticated: boolean;
  user?: PublicUser;
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  authenticated: true;
  user: PublicUser;
}

export interface ApiErrorResponse {
  error: string;
}

export interface ChatPayload {
  title: string;
  message: string;
}
