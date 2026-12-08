/**
 * Reset (or create) the admin login — for when nobody can sign in.
 *
 *   npm run reset-admin
 *
 * Uses SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD / SEED_ADMIN_NAME from .env:
 *   - if an account with that email exists, its password is replaced and it
 *     is made an active admin;
 *   - otherwise a new active admin account is created.
 *
 * Touches ONLY that one user. No website content is changed or deleted
 * (unlike `npm run seed`, which wipes and re-creates all content).
 *
 * Afterwards, sign in and change the password under Settings → My account.
 */
import config from "../config/index.js";
import { connectDB, disconnectDB } from "../config/db.js";
import User from "../models/User.js";

const MIN_PASSWORD = 8;

async function resetAdmin() {
  const { email, password, name } = config.seedAdmin;

  if (!email || !password) {
    throw new Error("Set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD in backend/.env first.");
  }
  if (password.length < MIN_PASSWORD) {
    throw new Error(
      `SEED_ADMIN_PASSWORD must be at least ${MIN_PASSWORD} characters (the admin panel requires it).`,
    );
  }

  await connectDB();

  let user = await User.findOne({ email }).select("+password");
  const existed = Boolean(user);

  if (user) {
    user.password = password; // hashed by the model's pre-save hook
    user.role = "admin";
    user.active = true;
    if (!user.name) user.name = name;
  } else {
    user = new User({ name, email, password, role: "admin", active: true });
  }
  await user.save();

  console.log(
    existed
      ? `✔ Password reset for ${email}. The account is an active admin.`
      : `✔ Created admin account ${email}.`,
  );
  console.log("  Sign in at /admin/login, then change the password under Settings → My account.");
}

resetAdmin()
  .catch((err) => {
    console.error(`✖ ${err.message}`);
    process.exitCode = 1;
  })
  .finally(() => disconnectDB().catch(() => {}));
