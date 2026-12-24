import { AppError } from "@/lib/errors";
import { idSchema, weightSchema } from "@/lib/validation/schemas";
import type { IWeightRepository } from "../repositories/weight.repository";

export class WeightService {
  constructor(private repo: IWeightRepository) {}
  list(userId: string) { return this.repo.list(userId); }
  create(userId: string, raw: unknown) { return this.repo.create(userId, weightSchema.parse(raw)); }
  async update(userId: string, id: string, raw: unknown) {
    if (!(await this.repo.update(userId, idSchema.parse(id), weightSchema.parse(raw)))) throw new AppError("Entry not found", "NOT_FOUND");
  }
  async delete(userId: string, id: string) {
    if (!(await this.repo.delete(userId, idSchema.parse(id)))) throw new AppError("Entry not found", "NOT_FOUND");
  }
}
