export type Reward = {
  id: string;
  name: string;
  description: string;
  amount: number;
  type: "exp" | "shard" | "item";
  icon: string;
};

export type RewardPoint = {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  reward: number;
};

export type ChestInteractionType = "tap" | "key";
