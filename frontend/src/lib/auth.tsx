import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { apiFetch } from "@/lib/api";

export type AppRole = "admin" | "manager" | "employee" | "intern";

export interface User {
  id: string;
  email: string;
  full_name: string;
  user_metadata?: { full_name: string };
  employee_code?: string;
  department?: string;
  team?: string;
  role_title?: string;
  reporting_manager_id?: string;
  manager_name?: string;
  collaborating_employee_id?: string;
  collaborator_name?: string;
}

interface AuthCtx {
  user: User | null;
  roles: AppRole[];           // all roles from DB
  role: AppRole | null;       // primary (highest) role
  loading: boolean;
  isAdmin: boolean;
  isManager: boolean;
  isEmployee: boolean;
  isIntern: boolean;
  setAuthToken: (token: string) => Promise<void>;
  signOut: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const Ctx = createContext<AuthCtx | undefined>(undefined);

function primaryRole(roles: AppRole[]): AppRole | null {
  if (roles.includes("admin"))    return "admin";
  if (roles.includes("manager"))  return "manager";
  if (roles.includes("employee")) return "employee";
  if (roles.includes("intern"))   return "intern";
  return null;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser]   = useState<User | null>(null);
  const [roles, setRoles] = useState<AppRole[]>([]);
  const [loading, setLoading] = useState(true);

  async function loadUser() {
    const token = localStorage.getItem("sgs_token");
    if (!token) {
      setUser(null);
      setRoles([]);
      setLoading(false);
      return;
    }
    try {
      const data = await apiFetch("/api/auth/me");
      setUser({ ...data, user_metadata: { full_name: data.full_name } });
      setRoles((data.roles as AppRole[]) || []);
    } catch {
      localStorage.removeItem("sgs_token");
      localStorage.removeItem("sgs_refresh");
      setUser(null);
      setRoles([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadUser(); }, []);

  const role = primaryRole(roles);

  const value: AuthCtx = {
    user,
    roles,
    role,
    loading,
    isAdmin:    roles.includes("admin"),
    isManager:  roles.includes("manager"),
    isEmployee: roles.includes("employee"),
    isIntern:   roles.includes("intern"),
    setAuthToken: async (token) => {
      localStorage.setItem("sgs_token", token);
      setLoading(true);
      await loadUser();
    },
    signOut: async () => {
      const refresh = localStorage.getItem("sgs_refresh");
      if (refresh) {
        try { await apiFetch("/api/auth/logout", { method: "POST", body: JSON.stringify({ refresh_token: refresh }) }); } catch {}
      }
      localStorage.removeItem("sgs_token");
      localStorage.removeItem("sgs_refresh");
      setUser(null);
      setRoles([]);
    },
    refreshUser: loadUser,
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useAuth must be inside AuthProvider");
  return c;
}
