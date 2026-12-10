import type { Identifiable, Repository } from "./Repository";

export class LocalStorageRepository<T extends Identifiable> implements Repository<T> {
  private storageKey: string;
  private entities: Map<string, T>;
  private serialize: (entity: T) => Record<string, unknown>;
  private deserialize: (raw: Record<string, unknown>) => T;
  private storage: Storage | undefined;

  constructor(
    storageKey: string,
    serialize: (entity: T) => Record<string, unknown>,
    deserialize: (raw: Record<string, unknown>) => T,
    storage?: Storage,
  ) {
    this.storageKey = storageKey;
    this.entities = new Map<string, T>();
    this.serialize = serialize;
    this.deserialize = deserialize;
    this.storage =
      storage ??
      (typeof globalThis !== "undefined" && "localStorage" in globalThis
        ? globalThis.localStorage
        : undefined);

    try {
      const rawJson = this.storage?.getItem(this.storageKey);
      if (rawJson) {
        const parsed: unknown = JSON.parse(rawJson);
        if (Array.isArray(parsed)) {
          for (const item of parsed) {
            if (typeof item === "object" && item !== null && !Array.isArray(item)) {
              const entity = this.deserialize(item as Record<string, unknown>);
              this.entities.set(entity.getId(), entity);
            }
          }
        }
      }
    } catch {
      this.entities.clear();
    }
  }

  save(entity: T): void {
    this.entities.set(entity.getId(), entity);
    this.storage?.setItem(
      this.storageKey,
      JSON.stringify([...this.entities.values()].map((item) => this.serialize(item))),
    );
  }

  findById(id: string): T | undefined {
    return this.entities.get(id);
  }

  findAll(): T[] {
    return [...this.entities.values()];
  }
}
