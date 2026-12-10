import type { Identifiable, Repository } from "./Repository";

export class InMemoryRepository<T extends Identifiable> implements Repository<T> {
  private entities: Map<string, T>;

  constructor() {
    this.entities = new Map<string, T>();
  }

  save(entity: T): void {
    this.entities.set(entity.getId(), entity);
  }

  findById(id: string): T | undefined {
    return this.entities.get(id);
  }

  findAll(): T[] {
    return [...this.entities.values()];
  }
}
