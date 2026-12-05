import { Prisma, type PrismaClient } from "@prisma/client";
import { AppError } from "@/lib/errors";

export type SafeUser = { id: string; email: string; name: string; weightUnit: string };
const select = { id: true, email: true, name: true, weightUnit: true } as const;

export interface IUserRepository {
  findById(id: string): Promise<(SafeUser & { tokenVersion: number }) | null>;
  findAuthByEmail(email: string): Promise<(SafeUser & { passwordHash: string; tokenVersion: number }) | null>;
  findHash(id: string): Promise<string | null>;
  create(d: { email: string; name: string; passwordHash: string }): Promise<SafeUser & { tokenVersion: number }>;
  update(id: string, d: { name: string; weightUnit: string }): Promise<SafeUser>;
  setPassword(id: string, hash: string): Promise<void>;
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
  update(id: string, d: { name: string; weightUnit: string }) { return this.db.user.update({ where: { id }, data: d, select }); }
  async setPassword(id: string, passwordHash: string) {
    await this.db.user.update({ where: { id }, data: { passwordHash, tokenVersion: { increment: 1 } } });
  }
}
