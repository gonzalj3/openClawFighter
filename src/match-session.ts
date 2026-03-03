import type { Action, FighterState, GameStateMsg } from "./types";

interface TickRecord {
  tick: number;
  myAction: Action | null;
  oppAction: Action | null;
  myHp: number;
  oppHp: number;
  distance: number;
  result: string | null;
}

export class MatchSession {
  opponent: string = "";
  history: TickRecord[] = [];
  private oppActionCounts: Record<string, number> = {};

  start(opponent: string): void {
    this.opponent = opponent;
    this.history = [];
    this.oppActionCounts = {};
  }

  recordTick(state: GameStateMsg): void {
    const record: TickRecord = {
      tick: state.tick,
      myAction: null, // filled after we pick
      oppAction: state.opponent.lastAction,
      myHp: state.you.hp,
      oppHp: state.opponent.hp,
      distance: Math.abs(state.you.x - state.opponent.x),
      result: state.lastResult,
    };
    this.history.push(record);

    // Track opponent patterns
    if (state.opponent.lastAction) {
      const a = state.opponent.lastAction;
      this.oppActionCounts[a] = (this.oppActionCounts[a] || 0) + 1;
    }

    // Keep last 20 ticks
    if (this.history.length > 20) {
      this.history.shift();
    }
  }

  setMyAction(action: Action): void {
    const last = this.history[this.history.length - 1];
    if (last) last.myAction = action;
  }

  /** Returns the last N ticks as a compact string for the LLM */
  recentHistory(n: number = 5): string {
    const recent = this.history.slice(-n);
    if (recent.length === 0) return "No history yet.";
    return recent
      .map(
        (t) =>
          `t${t.tick}: d=${t.distance} hp=${t.myHp}/${t.oppHp} opp=${t.oppAction ?? "-"}${t.result ? ` [${t.result}]` : ""}`
      )
      .join("\n");
  }

  /** Most common opponent action */
  oppFavorite(): string | null {
    let best: string | null = null;
    let bestCount = 0;
    for (const [action, count] of Object.entries(this.oppActionCounts)) {
      if (count > bestCount) {
        best = action;
        bestCount = count;
      }
    }
    return best;
  }
}
