import bcrypt from "bcryptjs";
import { AppError } from "@/lib/errors";
import { loginSchema, passwordSchema, profileSchema, signupSchema } from "@/lib/validation/schemas";
import type { IUserRepository } from "../repositories/user.repository";

const COST = 12;
let dummyHash: string | undefined; // compared against when the email is unknown, so timing doesn't leak which emails exist

export class UserService {
  constructor(private users: IUserRepository, private onSignup: (userId: string) => Promise<void>) {}

  findById(id: string) { return this.users.findById(id); }

  async signup(raw: unknown) {
    const d = signupSchema.parse(raw);
    if (await this.users.findAuthByEmail(d.email)) throw new AppError("An account with this email already exists", "CONFLICT");
    const user = await this.users.create({ email: d.email, name: d.name, passwordHash: await bcrypt.hash(d.password, COST) });
    await this.onSignup(user.id);
    return user;
  }

  async login(raw: unknown) {
    const d = loginSchema.parse(raw);
    const found = await this.users.findAuthByEmail(d.email);
    dummyHash ??= await bcrypt.hash("timing-equaliser", COST);
    const ok = await bcrypt.compare(d.password, found?.passwordHash ?? dummyHash);
    if (found && !found.passwordHash) {
      throw new AppError("This account uses Google sign-in. Click Continue with Google.", "UNAUTHORIZED");
    }
    if (!found || !ok) throw new AppError("Incorrect email or password", "UNAUTHORIZED");
    return { id: found.id, email: found.email, name: found.name, weightUnit: found.weightUnit, tokenVersion: found.tokenVersion };
  }

  async loginWithGoogle(d: { googleId: string; email: string; name: string }) {
    const { user, isNew } = await this.users.upsertGoogleUser(d);
    if (isNew) await this.onSignup(user.id);
    return { user, isNew };
  }

  updateProfile(userId: string, raw: unknown) { return this.users.update(userId, profileSchema.parse(raw)); }

  revokeSessions(userId: string) { return this.users.bumpTokenVersion(userId); }

  async changePassword(userId: string, raw: unknown) {
    const d = passwordSchema.parse(raw);
    const hash = await this.users.findHash(userId);
    if (!hash) throw new AppError("Google sign-in accounts don't have a password.", "VALIDATION");
    if (!(await bcrypt.compare(d.current, hash))) throw new AppError("Current password is incorrect", "UNAUTHORIZED");
    return this.users.setPassword(userId, await bcrypt.hash(d.next, COST));
  }
}
