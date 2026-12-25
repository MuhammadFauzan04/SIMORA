export type AppRole = "USER" | "ADMIN" | "SUPER_ADMIN";

export const ROLE_LABELS: Record<AppRole, string> = {
  USER: "Pengguna",
  ADMIN: "Admin",
  SUPER_ADMIN: "Super Admin",
};

export function hasRole(userRole: AppRole, allowed: AppRole[]): boolean {
  return allowed.includes(userRole);
}