import type { SQLiteDatabase } from "expo-sqlite";

export type Animal = {
  name: string;
  health: number;
  exp: number;
};

export type Item = {
  id: number;
  name: string;
  asset: string;
  equipped: boolean;
};

// Starter equipment for the demo
export const STARTER_ITEMS = [{ name: "Scarf", asset: "scarf" }];

export async function migrateDb(db: SQLiteDatabase) {
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS animal (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      name TEXT NOT NULL,
      health INTEGER NOT NULL,
      exp INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      asset TEXT NOT NULL UNIQUE,
      equipped INTEGER NOT NULL DEFAULT 0
    );
  `);
}

// Animal
export async function getAnimal(db: SQLiteDatabase): Promise<Animal | null> {
  return db.getFirstAsync<Animal>(
    "SELECT name, health, exp FROM animal WHERE id = 1",
  );
}

export async function saveAnimal(db: SQLiteDatabase, a: Animal) {
  await db.runAsync(
    "INSERT OR REPLACE INTO animal (id, name, health, exp) VALUES (1, ?, ?, ?)",
    a.name,
    a.health,
    a.exp,
  );
}

export async function deleteAnimal(db: SQLiteDatabase) {
  await db.runAsync("DELETE FROM animal WHERE id = 1");
}

// Items
export async function getItems(db: SQLiteDatabase): Promise<Item[]> {
  const rows = await db.getAllAsync<Omit<Item, "equipped"> & { equipped: number }>(
    "SELECT id, name, asset, equipped FROM items ORDER BY id",
  );
  return rows.map((r) => ({ ...r, equipped: r.equipped === 1 }));
}

export async function addItem(db: SQLiteDatabase, name: string, asset: string) {
  await db.runAsync(
    "INSERT OR IGNORE INTO items (name, asset) VALUES (?, ?)",
    name,
    asset,
  );
}

export async function setItemEquipped(
  db: SQLiteDatabase,
  id: number,
  equipped: boolean,
) {
  await db.runAsync("UPDATE items SET equipped = ? WHERE id = ?", equipped ? 1 : 0, id);
}

export async function deleteAllItems(db: SQLiteDatabase) {
  await db.runAsync("DELETE FROM items");
}