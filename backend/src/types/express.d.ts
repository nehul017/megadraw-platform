import type { UserRole } from "./user";

export {};

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        role: UserRole;
        emailVerified: boolean;
        jti: string;
      };
      validated?: {
        body?: unknown;
        query?: unknown;
        params?: unknown;
      };
    }
  }
}
