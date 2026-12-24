import { Prisma, type PrismaClient } from "@prisma/client";
import { AppError } from "@/lib/errors";

export type SafeUser = { id: string; email: string; name: string; weightUnit: string };
const select = { id: true, email: true, name: true, weightUnit: true } as const;

export interface IUserRepository {
  findById(id: string): Promise<(SafeUser & { tokenVersion: number }) | null>;
  findAuthByEmail(email: string): Promise<(SafeUser & { passwordHash: string | null; tokenVersion: number }) | null>;
  findHash(id: string): Promise<string | null>;
  create(d: { email: string; name: string; passwordHash: string }): Promise<SafeUser & { tokenVersion: number }>;
  upsertGoogleUser(d: { googleId: string; email: string; name: string }): Promise<{ user: SafeUser & { tokenVersion: number }; isNew: boolean }>;
  update(id: string, d: { name: string; weightUnit: string }): Promise<SafeUser>;
  setPassword(id: string, hash: string): Promise<number>;
  bumpTokenVersion(id: string): Promise<void>;
}

export class PrismaUserRepository implements IUserRepository {
  constructor(private db: PrismaClient) {}
  findById(id: string) { return this.db.user.findUnique({ where: { id }, select: { ...select, tokenVersion: true } }); }
  findAuthByEmail(email: string) { return this.db.user.findUnique({ where: { email }, select: { ...select, passwordHash: true, tokenVersion: true } }); }
  async findHash(id: string) { return (await this.db.user.findUnique({ where: { id }, select: { passwordHash: true } }))?.passwordHash ?? null; }
  async create(d: { email: string; name: string; passwordHash: string }) {
    try {
      return await this.db.user.create({ data: d, select: { ...select, tokenVersion: true } });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
        throw new AppError("An account with this email already exists", "CONFLICT");
      }
      throw e;
    }
  }
  async upsertGoogleUser(d: { googleId: string; email: string; name: string }) {
    const byGoogle = await this.db.user.findUnique({ where: { googleId: d.googleId }, select: { ...select, tokenVersion: true } });
    if (byGoogle) return { user: byGoogle, isNew: false };

    const byEmail = await this.db.user.findUnique({ where: { email: d.email }, select: { ...select, googleId: true, tokenVersion: true } });
    if (byEmail) {
      if (byEmail.googleId && byEmail.googleId !== d.googleId) {
        throw new AppError("This email is already linked to a different Google account.", "CONFLICT");
      }
      if (byEmail.googleId === d.googleId) {
        return {
          user: { id: byEmail.id, email: byEmail.email, name: byEmail.name, weightUnit: byEmail.weightUnit, tokenVersion: byEmail.tokenVersion },
          isNew: false,
        };
      }
      const updated = await this.db.user.update({
        where: { id: byEmail.id },
        data: { googleId: d.googleId },
        select: { ...select, tokenVersion: true },
      });
      return { user: updated, isNew: false };
    }

    try {
      const created = await this.db.user.create({
        data: { email: d.email, name: d.name, googleId: d.googleId },
        select: { ...select, tokenVersion: true },
      });
      return { user: created, isNew: true };
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
        const existing = await this.db.user.findUnique({ where: { googleId: d.googleId }, select: { ...select, tokenVersion: true } });
        if (existing) return { user: existing, isNew: false };
      }
      throw e;
    }
  }
  update(id: string, d: { name: string; weightUnit: string }) { return this.db.user.update({ where: { id }, data: d, select }); }
  async setPassword(id: string, passwordHash: string) {
    const updated = await this.db.user.update({
      where: { id },
      data: { passwordHash, tokenVersion: { increment: 1 } },
      select: { tokenVersion: true },
    });
    return updated.tokenVersion;
  }
  async bumpTokenVersion(id: string) {
    await this.db.user.updateMany({ where: { id }, data: { tokenVersion: { increment: 1 } } });
  }
}
