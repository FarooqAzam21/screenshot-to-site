import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { timingSafeEqual, scryptSync } from "node:crypto";
import { createMiddleware } from "@tanstack/react-start";
import { useSession as getCookieSession } from "@tanstack/react-start/server";

export const LOCAL_ADMIN_EMAIL = "azamfarooq891@gmail.com";

type AdminConfig = {
  email: string;
  passwordSalt: string;
  passwordHash: string;
  sessionSecret: string;
};

type AdminSession = { email?: string };

let failureWindowStarted = Date.now();
let failedLoginAttempts = 0;

export function readLocalAdminConfig(): AdminConfig | null {
  const configPath = resolve(process.cwd(), "data/admin-config.json");
  const config = existsSync(configPath)
    ? (JSON.parse(readFileSync(configPath, "utf8")) as Partial<AdminConfig>)
    : {
        email: process.env["LOCAL_ADMIN_EMAIL"] || LOCAL_ADMIN_EMAIL,
        passwordSalt: process.env["LOCAL_ADMIN_PASSWORD_SALT"],
        passwordHash: process.env["LOCAL_ADMIN_PASSWORD_HASH"],
        sessionSecret: process.env["LOCAL_ADMIN_SESSION_SECRET"],
      };
  if (
    config.email !== LOCAL_ADMIN_EMAIL ||
    !config.passwordSalt ||
    !/^[a-f0-9]{32}$/i.test(config.passwordSalt) ||
    !config.passwordHash ||
    !/^[a-f0-9]{128}$/i.test(config.passwordHash) ||
    !config.sessionSecret ||
    config.sessionSecret.length < 40
  )
    return null;
  return config as AdminConfig;
}

function sessionOptions(config: AdminConfig) {
  return {
    name: "cw_local_admin",
    password: config.sessionSecret,
    maxAge: 60 * 60 * 8,
    cookie: {
      httpOnly: true,
      sameSite: "strict" as const,
      secure: process.env["NODE_ENV"] === "production",
      path: "/",
    },
  };
}

export async function getLocalAdminSession() {
  const config = readLocalAdminConfig();
  if (!config) return { configured: false, authenticated: false };
  const session = await getCookieSession<AdminSession>(sessionOptions(config));
  return {
    configured: true,
    authenticated: session.data.email === LOCAL_ADMIN_EMAIL,
  };
}

export async function signInLocalAdmin(email: string, password: string) {
  const config = readLocalAdminConfig();
  if (!config) throw new Error("Run npm run admin:setup in the project terminal first.");

  const now = Date.now();
  if (now - failureWindowStarted > 60_000) {
    failureWindowStarted = now;
    failedLoginAttempts = 0;
  }
  if (failedLoginAttempts >= 8) throw new Error("Too many attempts. Wait a minute and try again.");

  const candidateHash = scryptSync(password, Buffer.from(config.passwordSalt, "hex"), 64);
  const expectedHash = Buffer.from(config.passwordHash, "hex");
  const matches =
    expectedHash.length === candidateHash.length && timingSafeEqual(candidateHash, expectedHash);
  if (email.trim().toLowerCase() !== LOCAL_ADMIN_EMAIL || !matches) {
    failedLoginAttempts += 1;
    throw new Error("Email or password is incorrect.");
  }

  failedLoginAttempts = 0;
  const session = await getCookieSession<AdminSession>(sessionOptions(config));
  await session.clear();
  await session.update({ email: LOCAL_ADMIN_EMAIL });
  return { email: LOCAL_ADMIN_EMAIL };
}

export async function signOutLocalAdmin() {
  const config = readLocalAdminConfig();
  if (!config) return { success: true };
  const session = await getCookieSession<AdminSession>(sessionOptions(config));
  await session.clear();
  return { success: true };
}

export const requireLocalAdmin = createMiddleware({ type: "function" }).server(async ({ next }) => {
  const status = await getLocalAdminSession();
  if (!status.configured || !status.authenticated) throw new Error("Unauthorized.");
  return next({ context: { localAdminEmail: LOCAL_ADMIN_EMAIL } });
});
