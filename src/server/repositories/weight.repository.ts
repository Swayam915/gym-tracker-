import type { PrismaClient } from "@prisma/client";
import { toDay } from "@/lib/dates";

export type WeightDTO = { id: string; date: Date; weight: number; note: string | null };
export type WeightInput = { date: string; weight: number; note?: string };

export interface IWeightRepository {
  list(userId: string): Promise<WeightDTO[]>;
  listRecent(userId: string, take: number): Promise<WeightDTO[]>;
  listRange(userId: string, from: Date, to: Date): Promise<WeightDTO[]>;
  create(userId: string, d: WeightInput): Promise<WeightDTO>;
  update(userId: string, id: string, d: WeightInput): Promise<boolean>;
  delete(userId: string, id: string): Promise<boolean>;
}
const select = { id: true, date: true, weight: true, note: true } as const;

export class PrismaWeightRepository implements IWeightRepository {
  constructor(private db: PrismaClient) {}
  list(userId: string) { return this.db.bodyWeightEntry.findMany({ where: { userId }, orderBy: { date: "asc" }, select }); }
  async listRecent(userId: string, take: number) {
    const rows = await this.db.bodyWeightEntry.findMany({ where: { userId }, orderBy: { date: "desc" }, take, select });
    return rows.reverse();
  }
  listRange(userId: string, from: Date, to: Date) {
    return this.db.bodyWeightEntry.findMany({ where: { userId, date: { gte: from, lte: to } }, orderBy: { date: "asc" }, select });
  }
  create(userId: string, d: WeightInput) {
    return this.db.bodyWeightEntry.create({ data: { userId, date: toDay(d.date), weight: d.weight, note: d.note || null }, select });
  }
  async update(userId: string, id: string, d: WeightInput) {
    return (await this.db.bodyWeightEntry.updateMany({ where: { id, userId }, data: { date: toDay(d.date), weight: d.weight, note: d.note || null } })).count > 0;
  }
  async delete(userId: string, id: string) { return (await this.db.bodyWeightEntry.deleteMany({ where: { id, userId } })).count > 0; }
}
