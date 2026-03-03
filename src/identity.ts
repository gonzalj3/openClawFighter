import { join } from "path";

interface Stats {
  name: string;
  elo: number;
  wins: number;
  losses: number;
  draws: number;
  matches: Array<{
    opponent: string;
    result: "win" | "loss" | "draw";
    reason: "ko" | "timeout";
    elo: number;
    timestamp: string;
  }>;
}

const K = 16; // ELO K-factor

export class Identity {
  name: string;
  private statsPath: string;
  private stats: Stats;

  constructor(name: string, dataDir: string) {
    this.name = name;
    this.statsPath = join(dataDir, "stats.json");
    this.stats = this.load();
  }

  private load(): Stats {
    try {
      const file = Bun.file(this.statsPath);
      // Synchronously check if it exists
      const text = require("fs").readFileSync(this.statsPath, "utf-8");
      return JSON.parse(text);
    } catch {
      return {
        name: this.name,
        elo: 1000,
        wins: 0,
        losses: 0,
        draws: 0,
        matches: [],
      };
    }
  }

  get elo(): number {
    return this.stats.elo;
  }

  get record(): string {
    return `${this.stats.wins}W-${this.stats.losses}L-${this.stats.draws}D`;
  }

  recordMatch(
    opponent: string,
    winner: string | null,
    reason: "ko" | "timeout"
  ): void {
    let result: "win" | "loss" | "draw";
    let score: number;

    if (winner === null) {
      result = "draw";
      score = 0.5;
    } else if (winner === this.name) {
      result = "win";
      score = 1;
    } else {
      result = "loss";
      score = 0;
    }

    // Simple ELO update (assume opponent is also 1000)
    const expected = 0.5;
    this.stats.elo = Math.round(this.stats.elo + K * (score - expected));

    if (result === "win") this.stats.wins++;
    else if (result === "loss") this.stats.losses++;
    else this.stats.draws++;

    // Keep last 50 matches
    this.stats.matches.push({
      opponent,
      result,
      reason,
      elo: this.stats.elo,
      timestamp: new Date().toISOString(),
    });
    if (this.stats.matches.length > 50) {
      this.stats.matches = this.stats.matches.slice(-50);
    }

    this.save();
  }

  private save(): void {
    require("fs").mkdirSync(require("path").dirname(this.statsPath), { recursive: true });
    Bun.write(this.statsPath, JSON.stringify(this.stats, null, 2));
  }
}
