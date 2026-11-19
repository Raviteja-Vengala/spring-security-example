import { createContext } from "react";
import type { CurrentUser } from "./types";
export interface AuthValue {
  user: CurrentUser | null;
  loading: boolean;
  signIn(username: string, password: string): Promise<void>;
  signOut(): void;
}
export const AuthContext = createContext<AuthValue | null>(null);