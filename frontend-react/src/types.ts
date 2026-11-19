export type Role = "STUDENT" | "INSTRUCTOR" | "ADMIN";
export interface Course { id: number; title: string; instructor: string; }
export interface Enrollment { id: number; courseId: number; student: string; }
export interface UserRecord { id: number; username: string; role: Role; }
export interface MeResponse { username: string; authorities: string[]; }
export interface CurrentUser extends MeResponse { role: Role | null; }
export interface TokenResponse { token: string; tokenType: "Bearer" | string; expiresIn: number; }