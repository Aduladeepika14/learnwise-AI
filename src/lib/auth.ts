import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
const secret = new TextEncoder().encode(process.env.JWT_SECRET || "development-only-secret-change-this-now");
export async function createSession(user: { id: string; role: string }) {
  const token = await new SignJWT({ role: user.role }).setProtectedHeader({ alg: "HS256" }).setSubject(user.id).setIssuedAt().setExpirationTime("7d").sign(secret);
  (await cookies()).set("lw_session", token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 60*60*24*7 });
}
export async function getSession() {
  const token = (await cookies()).get("lw_session")?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret);
    const user = await db.user.findUnique({ where: { id: String(payload.sub) }, select: { id: true, name: true, email: true, role: true, active: true } });
    return user?.active ? user : null;
  } catch { return null; }
}
export async function requireRole(roles: string[]) {
  const user = await getSession();
  if (!user) throw new Error("UNAUTHORIZED");
  if (!roles.includes(user.role)) throw new Error("FORBIDDEN");
  return user;
}
