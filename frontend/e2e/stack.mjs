/**
 * Starts a throw-away backend for the Playwright suite:
 *
 *   1. a private `mongod` on port 27099 with a fresh temp data folder
 *   2. the seed script (sample content + a test admin)
 *   3. the API on port 5099
 *
 * Every value that could reach a real service is overridden here, so the
 * suite can never touch the live database, send email, or upload to
 * Cloudinary. Playwright launches this via `webServer` and kills it after.
 *
 * Needs MongoDB Community Server installed. If `mongod` isn't on PATH, set
 * E2E_MONGOD to its full path.
 */
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import net from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const backendDir = path.resolve(here, "../../backend");

export const E2E = {
  mongoPort: 27099,
  apiPort: 5099,
  webPort: 8099,
  adminEmail: "e2e-admin@example.org",
  adminPassword: "E2e-Passw0rd!",
};

function findMongod() {
  if (process.env.E2E_MONGOD) return process.env.E2E_MONGOD;
  const which = spawnSync(process.platform === "win32" ? "where" : "which", ["mongod"], {
    encoding: "utf8",
  });
  if (which.status === 0) return which.stdout.split(/\r?\n/)[0].trim();
  if (process.platform === "win32") {
    for (const v of ["8.2", "8.0", "7.0", "6.0"]) {
      const p = `C:\\Program Files\\MongoDB\\Server\\${v}\\bin\\mongod.exe`;
      if (existsSync(p)) return p;
    }
  }
  throw new Error("mongod not found — install MongoDB Community Server or set E2E_MONGOD.");
}

function waitForPort(port, timeoutMs = 30_000) {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const tryOnce = () => {
      const sock = net.connect(port, "127.0.0.1");
      sock.once("connect", () => {
        sock.end();
        resolve();
      });
      sock.once("error", () => {
        sock.destroy();
        if (Date.now() - start > timeoutMs) reject(new Error(`port ${port} never opened`));
        else setTimeout(tryOnce, 250);
      });
    };
    tryOnce();
  });
}

const children = [];
function shutdown(code = 0) {
  for (const c of children) {
    try {
      c.kill();
    } catch {
      /* already gone */
    }
  }
  process.exit(code);
}
process.on("SIGINT", () => shutdown(0));
process.on("SIGTERM", () => shutdown(0));

const dbPath = path.join(tmpdir(), "nirmala-e2e-db");
rmSync(dbPath, { recursive: true, force: true });
mkdirSync(dbPath, { recursive: true });

const mongod = spawn(
  findMongod(),
  ["--port", String(E2E.mongoPort), "--dbpath", dbPath, "--bind_ip", "127.0.0.1", "--quiet"],
  {
    stdio: ["ignore", "ignore", "inherit"],
  },
);
children.push(mongod);
mongod.on("exit", (c) => {
  console.error(`[e2e] mongod exited (${c})`);
  shutdown(1);
});
await waitForPort(E2E.mongoPort);

const env = {
  ...process.env,
  NODE_ENV: "test",
  PORT: String(E2E.apiPort),
  MONGODB_URI: `mongodb://127.0.0.1:${E2E.mongoPort}/nirmala_e2e`,
  JWT_SECRET: "e2e-only-secret-not-for-production-0123456789",
  CLIENT_URL: `http://localhost:${E2E.webPort},http://127.0.0.1:${E2E.webPort}`,
  BCRYPT_SALT_ROUNDS: "4",
  RATE_LIMIT_MAX: "100000",
  AUTH_RATE_LIMIT_MAX: "100000",
  SUBMIT_RATE_LIMIT_MAX: "100000",
  PAYMENT_RATE_LIMIT_MAX: "100000",
  SEED_ADMIN_NAME: "Test Admin",
  SEED_ADMIN_EMAIL: E2E.adminEmail,
  SEED_ADMIN_PASSWORD: E2E.adminPassword,
  SMTP_HOST: "",
  ADMIN_NOTIFY_EMAIL: "",
  CLOUDINARY_URL: "",
  GLOBALIME_MODE: "mock",
  PUBLIC_API_URL: `http://localhost:${E2E.apiPort}`,
  LOG_LEVEL: "warn",
};

const seed = spawnSync(process.execPath, ["src/seed/seed.js"], {
  cwd: backendDir,
  env,
  stdio: "inherit",
});
if (seed.status !== 0) {
  console.error("[e2e] seeding failed");
  shutdown(1);
}

const api = spawn(process.execPath, ["src/server.js"], { cwd: backendDir, env, stdio: "inherit" });
children.push(api);
api.on("exit", (c) => {
  console.error(`[e2e] API exited (${c})`);
  shutdown(1);
});
