import { describe, expect, it } from "vitest";
import type { Identifiable, Repository } from "../src/storage/Repository";
import { InMemoryRepository } from "../src/storage/InMemoryRepository";
import { LocalStorageRepository } from "../src/storage/LocalStorageRepository";

class TestEntity implements Identifiable {
  private id: string;
  private label: string;
  private count: number;

  constructor(id: string, label: string, count: number) {
    this.id = id;
    this.label = label;
    this.count = count;
  }

  getId(): string {
    return this.id;
  }

  getLabel(): string {
    return this.label;
  }

  getCount(): number {
    return this.count;
  }

  describe(): string {
    return `${this.id}:${this.label}(${this.count})`;
  }
}

class MockStorage implements Storage {
  private store: Map<string, string>;

  constructor() {
    this.store = new Map<string, string>();
  }

  get length(): number {
    return this.store.size;
  }

  clear(): void {
    this.store.clear();
  }

  getItem(key: string): string | null {
    return this.store.get(key) ?? null;
  }

  key(index: number): string | null {
    const keys = [...this.store.keys()];
    return keys[index] ?? null;
  }

  removeItem(key: string): void {
    this.store.delete(key);
  }

  setItem(key: string, value: string): void {
    this.store.set(key, value);
  }
}

const serializeEntity = (entity: TestEntity): Record<string, unknown> => ({
  id: entity.getId(),
  label: entity.getLabel(),
  count: entity.getCount(),
});

const deserializeEntity = (raw: Record<string, unknown>): TestEntity =>
  new TestEntity(
    String(raw.id),
    String(raw.label),
    Number(raw.count),
  );

describe("InMemoryRepository", () => {
  it("saves entities, finds by ID, returns undefined for unknown ID, and lists all", () => {
    const repo: Repository<TestEntity> = new InMemoryRepository<TestEntity>();
    expect(repo.findAll()).toEqual([]);
    expect(repo.findById("missing")).toBeUndefined();

    const first = new TestEntity("E1", "Alpha", 1);
    const second = new TestEntity("E2", "Beta", 2);
    repo.save(first);
    repo.save(second);

    expect(repo.findById("E1")).toBe(first);
    expect(repo.findById("E2")).toBe(second);
    expect(repo.findById("E3")).toBeUndefined();
    expect(repo.findAll()).toEqual([first, second]);
  });

  it("overwrites an existing entity when saving with the same ID", () => {
    const repo = new InMemoryRepository<TestEntity>();
    const original = new TestEntity("E1", "Initial", 10);
    const updated = new TestEntity("E1", "Updated", 20);

    repo.save(original);
    repo.save(updated);

    expect(repo.findAll()).toHaveLength(1);
    expect(repo.findById("E1")).toBe(updated);
    expect(repo.findById("E1")?.getLabel()).toBe("Updated");
    expect(repo.findById("E1")?.getCount()).toBe(20);
  });
});

describe("LocalStorageRepository", () => {
  it("persists to Storage and reloads full instances in a new repository instance", () => {
    const storage = new MockStorage();
    const key = "test-entities";

    const repo1: Repository<TestEntity> = new LocalStorageRepository<TestEntity>(
      key,
      serializeEntity,
      deserializeEntity,
      storage,
    );

    repo1.save(new TestEntity("E1", "First", 5));
    repo1.save(new TestEntity("E2", "Second", 8));

    const rawStored = storage.getItem(key);
    expect(rawStored).not.toBeNull();

    const repo2 = new LocalStorageRepository<TestEntity>(
      key,
      serializeEntity,
      deserializeEntity,
      storage,
    );

    expect(repo2.findAll()).toHaveLength(2);
    const reloaded1 = repo2.findById("E1");
    const reloaded2 = repo2.findById("E2");
    expect(reloaded1).toBeInstanceOf(TestEntity);
    expect(reloaded1?.getLabel()).toBe("First");
    expect(reloaded1?.getCount()).toBe(5);
    expect(reloaded1?.describe()).toBe("E1:First(5)");
    expect(reloaded2?.describe()).toBe("E2:Second(8)");
    expect(repo2.findById("E999")).toBeUndefined();
  });

  it("overwrites by ID and persists the updated entity in Storage", () => {
    const storage = new MockStorage();
    const key = "test-overwrite";

    const repo1 = new LocalStorageRepository<TestEntity>(
      key,
      serializeEntity,
      deserializeEntity,
      storage,
    );

    repo1.save(new TestEntity("E1", "Old", 1));
    repo1.save(new TestEntity("E1", "New", 99));

    expect(repo1.findAll()).toHaveLength(1);
    expect(repo1.findById("E1")?.describe()).toBe("E1:New(99)");

    const repo2 = new LocalStorageRepository<TestEntity>(
      key,
      serializeEntity,
      deserializeEntity,
      storage,
    );

    expect(repo2.findAll()).toHaveLength(1);
    expect(repo2.findById("E1")?.describe()).toBe("E1:New(99)");
  });

  it("recovers cleanly with an empty list when Storage contains invalid JSON", () => {
    const storage = new MockStorage();
    const key = "test-corrupt-json";
    storage.setItem(key, "{invalid-json");

    const repo = new LocalStorageRepository<TestEntity>(
      key,
      serializeEntity,
      deserializeEntity,
      storage,
    );

    expect(repo.findAll()).toEqual([]);
    expect(repo.findById("E1")).toBeUndefined();
  });

  it("recovers cleanly with an empty list when Storage contains non-array JSON", () => {
    const storage = new MockStorage();
    const key = "test-non-array-json";
    storage.setItem(key, JSON.stringify({ id: "E1", label: "NotAnArray", count: 1 }));

    const repo = new LocalStorageRepository<TestEntity>(
      key,
      serializeEntity,
      deserializeEntity,
      storage,
    );

    expect(repo.findAll()).toEqual([]);
    expect(repo.findById("E1")).toBeUndefined();
  });
});
