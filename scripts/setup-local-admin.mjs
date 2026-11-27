import { randomBytes, scryptSync } from "node:crypto";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import process from "node:process";

const adminEmail = "azamfarooq891@gmail.com";
const configPath = resolve("data/admin-config.json");

if (existsSync(configPath)) {
  console.error(
    "A local admin is already configured. Remove data/admin-config.json to reset local access.",
  );
  process.exit(1);
}

const password = await readHidden("Choose a new local admin password: ");
if (password.length < 12) {
  console.error("Use at least 12 characters.");
  process.exit(1);
}
const confirmation = await readHidden("Confirm password: ");
if (password !== confirmation) {
  console.error("Passwords did not match. No admin was created.");
  process.exit(1);
}

const salt = randomBytes(16);
const passwordHash = scryptSync(password, salt, 64).toString("hex");
const config = {
  email: adminEmail,
  passwordSalt: salt.toString("hex"),
  passwordHash,
  sessionSecret: randomBytes(48).toString("base64url"),
};

mkdirSync(dirname(configPath), { recursive: true });
writeFileSync(configPath, `${JSON.stringify(config, null, 2)}\n`, { mode: 0o600, flag: "wx" });
console.log(`Local admin configured for ${adminEmail}. Start the app with npm run dev.`);

function readHidden(prompt) {
  return new Promise((resolvePrompt, reject) => {
    if (!process.stdin.isTTY || !process.stdin.setRawMode) {
      reject(new Error("Run this command in an interactive terminal."));
      return;
    }

    let value = "";
    process.stdout.write(prompt);
    process.stdin.setRawMode(true);
    process.stdin.resume();
    process.stdin.setEncoding("utf8");

    const finish = (error) => {
      process.stdin.off("data", onData);
      process.stdin.setRawMode(false);
      process.stdin.pause();
      process.stdout.write("\n");
      if (error) reject(error);
      else resolvePrompt(value);
    };

    const onData = (chunk) => {
      for (const character of chunk) {
        if (character === "\u0003") return finish(new Error("Setup cancelled."));
        if (character === "\r" || character === "\n") return finish();
        if (character === "\u007f" || character === "\b") {
          value = value.slice(0, -1);
          continue;
        }
        if (character >= " ") value += character;
      }
    };

    process.stdin.on("data", onData);
  });
}
