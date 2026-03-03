import type { AgentMessage, ServerMessage, GameStateMsg } from "./types";

export interface WSClientCallbacks {
  onRegistered: (id: string) => void;
  onQueued: () => void;
  onMatchStart: (matchId: string, opponent: string, yourIndex: 0 | 1) => void;
  onGameState: (state: GameStateMsg) => void;
  onMatchEnd: (winner: string | null, reason: "ko" | "timeout") => void;
  onError: (message: string) => void;
  onClose: () => void;
}

export class WSClient {
  private ws: WebSocket | null = null;
  private url: string;
  private name: string;
  private key: string;
  private callbacks: WSClientCallbacks;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 10;
  private shouldReconnect = true;

  constructor(url: string, name: string, key: string, callbacks: WSClientCallbacks) {
    this.url = url;
    this.name = name;
    this.key = key;
    this.callbacks = callbacks;
  }

  connect(): void {
    this.ws = new WebSocket(this.url);

    this.ws.onopen = () => {
      this.reconnectAttempts = 0;
      this.send({ type: "register", name: this.name, key: this.key });
    };

    this.ws.onmessage = (ev) => {
      const msg: ServerMessage = JSON.parse(ev.data as string);
      switch (msg.type) {
        case "registered":
          this.callbacks.onRegistered(msg.id);
          break;
        case "queued":
          this.callbacks.onQueued();
          break;
        case "match_start":
          this.callbacks.onMatchStart(msg.matchId, msg.opponent, msg.yourIndex);
          break;
        case "game_state":
          this.callbacks.onGameState({
            tick: msg.tick,
            you: msg.you,
            opponent: msg.opponent,
            timeRemaining: msg.timeRemaining,
            lastResult: msg.lastResult,
          });
          break;
        case "match_end":
          this.callbacks.onMatchEnd(msg.winner, msg.reason);
          break;
        case "error":
          this.callbacks.onError(msg.message);
          break;
      }
    };

    this.ws.onclose = () => {
      this.callbacks.onClose();
      if (this.shouldReconnect && this.reconnectAttempts < this.maxReconnectAttempts) {
        const delay = Math.min(1000 * 2 ** this.reconnectAttempts, 30000);
        this.reconnectAttempts++;
        console.log(`[ws] Reconnecting in ${delay}ms (attempt ${this.reconnectAttempts})...`);
        setTimeout(() => this.connect(), delay);
      }
    };

    this.ws.onerror = (err) => {
      console.error("[ws] WebSocket error:", err);
    };
  }

  send(msg: AgentMessage): void {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(msg));
    }
  }

  close(): void {
    this.shouldReconnect = false;
    this.ws?.close();
  }
}
