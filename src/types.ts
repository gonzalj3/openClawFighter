// ─── Action Types ───────────────────────────────────────────────
export type Action =
  | "punch"
  | "kick"
  | "block"
  | "move_left"
  | "move_right"
  | "jump"
  | "special";

// ─── Agent → Server Messages ───────────────────────────────────
export type AgentMessage =
  | { type: "register"; name: string; key: string }
  | { type: "join_queue" }
  | { type: "action"; tick: number; action: Action };

// ─── Server → Agent Messages ───────────────────────────────────
export interface FighterState {
  name: string;
  x: number;
  hp: number;
  cooldowns: Record<string, number>;
  lastAction: Action | null;
}

export type ServerMessage =
  | { type: "registered"; id: string }
  | { type: "queued" }
  | {
      type: "match_start";
      matchId: string;
      opponent: string;
      yourIndex: 0 | 1;
    }
  | {
      type: "game_state";
      tick: number;
      you: FighterState;
      opponent: FighterState;
      timeRemaining: number;
      lastResult: string | null;
    }
  | {
      type: "match_end";
      winner: string | null;
      reason: "ko" | "timeout";
    }
  | { type: "error"; message: string };

// ─── Combat Constants ──────────────────────────────────────────
export const ARENA_WIDTH = 10;
export const TICK_MS = 200;
export const MATCH_DURATION_TICKS = 300;
export const MAX_HP = 100;
export const ATTACK_RANGE = 2;

export const DAMAGE: Record<string, number> = {
  punch: 10,
  kick: 15,
  special: 25,
};

export const COOLDOWNS: Record<string, number> = {
  kick: 2,
  special: 5,
  block: 2,
};

// ─── Strategy Interface ────────────────────────────────────────
export interface GameStateMsg {
  tick: number;
  you: FighterState;
  opponent: FighterState;
  timeRemaining: number;
  lastResult: string | null;
}

export interface Strategy {
  pickAction(state: GameStateMsg): Promise<Action>;
}
