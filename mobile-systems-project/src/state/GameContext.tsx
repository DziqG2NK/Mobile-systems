import { useSQLiteContext } from "expo-sqlite";
import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import {
  addItem, Animal, deleteAllItems, deleteAnimal, getAnimal, getItems,
  Item, saveAnimal, setItemEquipped, STARTER_ITEMS,
} from "../db/database";

type GameState = {
  animal: Animal | null;
  items: Item[];
  loading: boolean;
  hatch: (name: string) => Promise<void>;
  resetGame: () => Promise<void>;
  addExp: (amount: number) => Promise<void>;
  setEquipped: (id: number, equipped: boolean) => Promise<void>;
};

const GameContext = createContext<GameState | null>(null);

export function GameProvider({ children }: { children: ReactNode }) {
  const db = useSQLiteContext();
  const [animal, setAnimal] = useState<Animal | null>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([getAnimal(db), getItems(db)]).then(([a, i]) => {
      setAnimal(a);
      setItems(i);
      setLoading(false);
    });
  }, [db]);

  const hatch = useCallback(
    async (name: string) => {
      const newAnimal: Animal = { name, health: 100, exp: 0 };
      await saveAnimal(db, newAnimal);
      for (const item of STARTER_ITEMS) {
        await addItem(db, item.name, item.asset);
      }
      setItems(await getItems(db));
      setAnimal(newAnimal);
    },
    [db],
  );

  const resetGame = useCallback(async () => {
    await deleteAnimal(db);
    await deleteAllItems(db);
    setItems([]);
    setAnimal(null);
  }, [db]);

  const addExp = useCallback(
    async (amount: number) => {
      if (!animal || amount <= 0) return;

      const updatedAnimal = {
        ...animal,
        exp: animal.exp + amount,
      };

      await saveAnimal(db, updatedAnimal);
      setAnimal(updatedAnimal);
    },
    [animal, db],
  );

  const setEquipped = useCallback(
    async (id: number, equipped: boolean) => {
      await setItemEquipped(db, id, equipped);
      setItems((prev) => prev.map((i) => (i.id === id ? { ...i, equipped } : i)));
    },
    [db],
  );


  return (
    <GameContext.Provider
      value={{ animal, items, loading, hatch, resetGame, addExp, setEquipped }}
    >
      {children}
    </GameContext.Provider>
  );
}

export function useGame() {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error("useGame must be used inside <GameProvider>");
  return ctx;
}
