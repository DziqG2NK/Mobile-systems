import type { Reward } from "../types/reward";

export const DEMO_REWARDS: Reward[] = [
  {
    id: "reward_1",
    name: "Kryształ energii",
    description: "Magiczny kryształ pełen energii.",
    amount: 25,
    type: "exp",
    icon: "💎",
  },
  {
    id: "reward_2",
    name: "Starożytny fragment",
    description: "Fragment dawnej magicznej mocy.",
    amount: 50,
    type: "exp",
    icon: "🔮",
  },
  {
    id: "reward_3",
    name: "Złota iskra",
    description: "Rzadkie znalezisko pełne energii.",
    amount: 100,
    type: "exp",
    icon: "✨",
  },
];
