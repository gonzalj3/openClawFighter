import type { Action, GameStateMsg, Strategy } from "../types";
import { ATTACK_RANGE } from "../types";

export class HeuristicStrategy implements Strategy {
  async pickAction(state: GameStateMsg): Promise<Action> {
    return this.decide(state);
  }

  decide(state: GameStateMsg): Action {
    const { you, opponent } = state;
    const dist = Math.abs(you.x - opponent.x);
    const myHpRatio = you.hp / 100;
    const oppHpRatio = opponent.hp / 100;

    // If out of range, close distance
    if (dist > ATTACK_RANGE) {
      return you.x < opponent.x ? "move_right" : "move_left";
    }

    // If opponent just used special or kick, they may be on cooldown — attack
    if (opponent.lastAction === "special" || opponent.lastAction === "kick") {
      if (!you.cooldowns.special) {
        return "special";
      }
      if (!you.cooldowns.kick) {
        return "kick";
      }
      return "punch";
    }

    // If low HP, be defensive
    if (myHpRatio < 0.3) {
      if (!you.cooldowns.block) return "block";
      return "jump";
    }

    // If opponent is low, go aggressive
    if (oppHpRatio < 0.3) {
      if (!you.cooldowns.special) return "special";
      if (!you.cooldowns.kick) return "kick";
      return "punch";
    }

    // In range — pick best available attack
    if (!you.cooldowns.special && Math.random() < 0.3) return "special";
    if (!you.cooldowns.kick) return "kick";
    if (!you.cooldowns.block && Math.random() < 0.2) return "block";
    if (Math.random() < 0.15) return "jump";
    return "punch";
  }
}
