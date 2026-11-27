export const USER_ROLES = ["admin", "manager"] as const;
export type UserRole = (typeof USER_ROLES)[number];

export interface SessionUser {
  id: number;
  username: string;
  role: UserRole;
}

export interface Session {
  token: string;
  user: SessionUser;
}
