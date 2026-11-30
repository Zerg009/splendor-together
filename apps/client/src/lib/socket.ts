import type { ClientMessage, ServerMessage } from "@splendor/protocol";

export type ConnectionStatus = "connecting" | "open" | "closed";

const MAX_RECONNECT_DELAY_MS = 10_000;

/**
 * A reconnecting WebSocket. Any close that wasn't requested by `close()` schedules a retry
 * with exponential backoff - a session's resumability lives one layer up (the server-signed
 * token in the store), this class's only job is to keep trying to have a live pipe at all,
 * which matters for a friend playing across an intercontinental link.
 */
export class GameSocket {
  private ws: WebSocket | null = null;
  private status: ConnectionStatus = "closed";
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private reconnectAttempt = 0;
  private intentionalClose = false;

  private readonly messageListeners = new Set<(msg: ServerMessage) => void>();
  private readonly statusListeners = new Set<(status: ConnectionStatus) => void>();

  constructor(private readonly url: string) {}

  connect(): void {
    this.intentionalClose = false;
    // Idempotent on purpose: React's StrictMode intentionally double-invokes a mount effect
    // with no cleanup in development, which calls this twice back-to-back. Without this
    // guard the second call opens a *second* WebSocket and reassigns `this.ws` to it while
    // the first is still mid-handshake; a message sent in response to the first socket's
    // "open" event (e.g. an automatic resume) then silently targets the second, still-
    // connecting socket and is lost, since `send()` only acts on an already-OPEN socket.
    if (this.ws !== null && (this.ws.readyState === WebSocket.CONNECTING || this.ws.readyState === WebSocket.OPEN)) {
      return;
    }
    this.open();
  }

  private open(): void {
    this.setStatus("connecting");
    const ws = new WebSocket(this.url);
    this.ws = ws;

    ws.onopen = (): void => {
      this.reconnectAttempt = 0;
      this.setStatus("open");
    };
    ws.onmessage = (event: MessageEvent<string>): void => {
      let msg: ServerMessage;
      try {
        msg = JSON.parse(event.data) as ServerMessage;
      } catch {
        return; // a malformed server message is a bug, not something to crash the UI over
      }
      for (const listener of this.messageListeners) listener(msg);
    };
    ws.onclose = (): void => {
      this.setStatus("closed");
      if (!this.intentionalClose) this.scheduleReconnect();
    };
    ws.onerror = (): void => {
      // onclose always follows onerror for a WebSocket; nothing extra to do here.
    };
  }

  private scheduleReconnect(): void {
    const delay = Math.min(1000 * 2 ** this.reconnectAttempt, MAX_RECONNECT_DELAY_MS);
    this.reconnectAttempt += 1;
    this.reconnectTimer = setTimeout(() => this.open(), delay);
  }

  send(message: ClientMessage): void {
    if (this.ws?.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify(message));
  }

  onMessage(listener: (msg: ServerMessage) => void): () => void {
    this.messageListeners.add(listener);
    return () => this.messageListeners.delete(listener);
  }

  /** Immediately invoked with the current status, then on every change. */
  onStatus(listener: (status: ConnectionStatus) => void): () => void {
    this.statusListeners.add(listener);
    listener(this.status);
    return () => this.statusListeners.delete(listener);
  }

  private setStatus(status: ConnectionStatus): void {
    this.status = status;
    for (const listener of this.statusListeners) listener(status);
  }

  close(): void {
    this.intentionalClose = true;
    if (this.reconnectTimer !== null) clearTimeout(this.reconnectTimer);
    this.ws?.close();
  }
}
