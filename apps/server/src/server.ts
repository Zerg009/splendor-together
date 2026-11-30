import { randomBytes } from "node:crypto";
import { createServer as createHttpServer, type Server as HttpServer } from "node:http";
import { fileURLToPath, pathToFileURL } from "node:url";
import { ClientMessageSchema, type ServerMessage } from "@splendor/protocol";
import { type RawData, WebSocket, WebSocketServer } from "ws";
import { RateLimiter } from "./rateLimit.js";
import type { ChatEntry, Room, RoomError } from "./room.js";
import { RoomManager } from "./roomManager.js";

// ---------------------------------------------------------------------------
// per-connection bookkeeping
// ---------------------------------------------------------------------------

interface Association {
  readonly roomCode: string;
  readonly seat: number;
}

interface ConnState {
  association: Association | null;
  readonly chatLimiter: RateLimiter;
  readonly actionLimiter: RateLimiter;
  readonly messageLimiter: RateLimiter;
  strikes: number;
}

function freshConnState(): ConnState {
  return {
    association: null,
    chatLimiter: new RateLimiter(5, 10_000),
    actionLimiter: new RateLimiter(20, 10_000),
    messageLimiter: new RateLimiter(60, 10_000),
    strikes: 0,
  };
}

/** Which live socket, if any, currently speaks for each (room, seat). */
class ConnectionRegistry {
  private readonly byRoom = new Map<string, Map<number, WebSocket>>();

  /** Returns the socket this one replaced, if any, so the caller can close it. */
  register(roomCode: string, seat: number, ws: WebSocket): WebSocket | null {
    let seats = this.byRoom.get(roomCode);
    if (seats === undefined) {
      seats = new Map();
      this.byRoom.set(roomCode, seats);
    }
    const previous = seats.get(seat) ?? null;
    seats.set(seat, ws);
    return previous;
  }

  /** Only removes the mapping if `ws` is still the registered socket for that seat. */
  unregister(roomCode: string, seat: number, ws: WebSocket): boolean {
    const seats = this.byRoom.get(roomCode);
    if (seats === undefined || seats.get(seat) !== ws) return false;
    seats.delete(seat);
    if (seats.size === 0) this.byRoom.delete(roomCode);
    return true;
  }

  socketsFor(roomCode: string): ReadonlyMap<number, WebSocket> {
    return this.byRoom.get(roomCode) ?? new Map();
  }
}

interface ServerContext {
  readonly rooms: RoomManager;
  readonly registry: ConnectionRegistry;
  readonly connections: Map<WebSocket, ConnState>;
  readonly allowedOrigins: readonly string[];
}

// ---------------------------------------------------------------------------
// outbound helpers
// ---------------------------------------------------------------------------

function sendJson(ws: WebSocket, message: ServerMessage): void {
  if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(message));
}

function broadcastRoomState(ctx: ServerContext, room: Room): void {
  const view = room.roomStateView();
  for (const ws of ctx.registry.socketsFor(room.code).values()) {
    sendJson(ws, { type: "roomState", room: view });
  }
}

/** Every connected seat gets its own redacted view; never broadcast one view to everyone. */
function broadcastPlayerViews(ctx: ServerContext, room: Room): void {
  for (const [seat, ws] of ctx.registry.socketsFor(room.code)) {
    sendPlayerView(ctx, room, seat, ws);
  }
}

function sendPlayerView(ctx: ServerContext, room: Room, seat: number, ws?: WebSocket): void {
  const socket = ws ?? ctx.registry.socketsFor(room.code).get(seat);
  if (socket === undefined) return;
  const view = room.playerView(seat);
  if (view !== null) sendJson(socket, { type: "playerView", view });
}

function broadcastChat(ctx: ServerContext, room: Room, entry: ChatEntry): void {
  for (const ws of ctx.registry.socketsFor(room.code).values()) {
    sendJson(ws, { type: "chatMessage", seat: entry.seat, name: entry.name, text: entry.text, at: entry.at });
  }
}

function broadcastEmote(ctx: ServerContext, room: Room, seat: number, emote: string): void {
  const at = Date.now();
  for (const ws of ctx.registry.socketsFor(room.code).values()) {
    sendJson(ws, { type: "emoteMessage", seat, emote, at });
  }
}

function describeRoomError(error: RoomError): string {
  switch (error.code) {
    case "roomFull":
      return "that room is already full";
    case "notHost":
      return "only the host can do that";
    case "notEnoughPlayers":
      return "waiting for more players to join";
    case "notAllReady":
      return "not everyone is ready yet";
    case "alreadyStarted":
      return "that room's game has already started";
    case "notInGame":
      return "the game has not started yet";
    case "noSuchSeat":
      return "no such seat";
    case "sequenceGap":
      return `expected action #${error.expected}, got #${error.got} - reconnect and try again`;
  }
}

// ---------------------------------------------------------------------------
// connection handling
// ---------------------------------------------------------------------------

function requireRoom(ctx: ServerContext, ws: WebSocket, state: ConnState): { room: Room; seat: number } | null {
  if (state.association === null) {
    sendJson(ws, { type: "error", code: "notInRoom", message: "join a room first" });
    return null;
  }
  const room = ctx.rooms.get(state.association.roomCode);
  if (room === undefined) {
    sendJson(ws, { type: "error", code: "roomNotFound", message: "that room no longer exists" });
    return null;
  }
  return { room, seat: state.association.seat };
}

function attach(ctx: ServerContext, ws: WebSocket, state: ConnState, roomCode: string, seat: number): void {
  state.association = { roomCode, seat };
  const previous = ctx.registry.register(roomCode, seat, ws);
  if (previous !== null && previous !== ws && previous.readyState === WebSocket.OPEN) {
    previous.close(4000, "replaced by a new connection for this seat");
  }
}

function strike(ws: WebSocket, state: ConnState): void {
  state.strikes += 1;
  if (state.strikes > 20) ws.close(1008, "too many malformed or rate-limited messages");
}

function dispatch(ctx: ServerContext, ws: WebSocket, state: ConnState, msg: ReturnType<typeof ClientMessageSchema.parse>): void {
  switch (msg.type) {
    case "createRoom": {
      if (state.association !== null) {
        sendJson(ws, { type: "error", code: "alreadyInRoom", message: "this connection is already in a room" });
        return;
      }
      const { room, seat } = ctx.rooms.createRoom(msg.name, msg.playerCount);
      attach(ctx, ws, state, room.code, seat.seat);
      sendJson(ws, { type: "joined", seat: seat.seat, sessionToken: seat.sessionToken, roomCode: room.code, nextActionSeq: seat.nextExpectedSeq });
      broadcastRoomState(ctx, room);
      return;
    }
    case "joinRoom": {
      if (state.association !== null) {
        sendJson(ws, { type: "error", code: "alreadyInRoom", message: "this connection is already in a room" });
        return;
      }
      const result = ctx.rooms.joinRoom(msg.roomCode, msg.name);
      if ("error" in result) {
        sendJson(ws, { type: "error", code: result.error, message: `could not join: ${result.error}` });
        return;
      }
      attach(ctx, ws, state, result.room.code, result.seat.seat);
      sendJson(ws, { type: "joined", seat: result.seat.seat, sessionToken: result.seat.sessionToken, roomCode: result.room.code, nextActionSeq: result.seat.nextExpectedSeq });
      broadcastRoomState(ctx, result.room);
      return;
    }
    case "rejoin": {
      const result = ctx.rooms.rejoin(msg.roomCode, msg.sessionToken);
      if ("error" in result) {
        sendJson(ws, { type: "error", code: result.error, message: "could not resume that session" });
        return;
      }
      const { room, seat } = result;
      attach(ctx, ws, state, room.code, seat.seat);
      room.markConnected(seat.seat, true);
      ctx.rooms.persist(room);
      sendJson(ws, { type: "joined", seat: seat.seat, sessionToken: seat.sessionToken, roomCode: room.code, nextActionSeq: seat.nextExpectedSeq });
      broadcastRoomState(ctx, room);
      if (room.phase === "inGame") sendPlayerView(ctx, room, seat.seat, ws);
      return;
    }
    case "setReady": {
      const found = requireRoom(ctx, ws, state);
      if (found === null) return;
      found.room.setReady(found.seat, msg.ready);
      ctx.rooms.persist(found.room);
      broadcastRoomState(ctx, found.room);
      return;
    }
    case "startGame": {
      const found = requireRoom(ctx, ws, state);
      if (found === null) return;
      const result = found.room.startGame(found.seat);
      if (!result.ok) {
        sendJson(ws, { type: "error", code: result.error.code, message: describeRoomError(result.error) });
        return;
      }
      ctx.rooms.persist(found.room);
      broadcastRoomState(ctx, found.room);
      broadcastPlayerViews(ctx, found.room);
      return;
    }
    case "gameAction": {
      const found = requireRoom(ctx, ws, state);
      if (found === null) return;
      if (!state.actionLimiter.tryConsume()) {
        sendJson(ws, { type: "error", code: "rateLimited", message: "slow down" });
        return;
      }
      const outcome = found.room.applyGameAction(found.seat, msg.actionSeq, msg.action);
      switch (outcome.kind) {
        case "applied":
          ctx.rooms.persist(found.room);
          broadcastPlayerViews(ctx, found.room);
          return;
        case "replay":
          sendPlayerView(ctx, found.room, found.seat, ws);
          return;
        case "rejected":
          sendJson(ws, { type: "actionRejected", actionSeq: msg.actionSeq, code: outcome.error.code, message: outcome.error.message });
          return;
        case "roomError":
          sendJson(ws, { type: "error", code: outcome.error.code, message: describeRoomError(outcome.error) });
          return;
      }
      return;
    }
    case "chat": {
      const found = requireRoom(ctx, ws, state);
      if (found === null) return;
      if (!state.chatLimiter.tryConsume()) {
        sendJson(ws, { type: "error", code: "rateLimited", message: "slow down" });
        return;
      }
      const seatRecord = found.room.seatFor(found.seat);
      const entry = found.room.addChat(found.seat, seatRecord?.name ?? `seat ${found.seat}`, msg.text);
      ctx.rooms.persist(found.room);
      broadcastChat(ctx, found.room, entry);
      return;
    }
    case "emote": {
      const found = requireRoom(ctx, ws, state);
      if (found === null) return;
      if (!state.chatLimiter.tryConsume()) {
        sendJson(ws, { type: "error", code: "rateLimited", message: "slow down" });
        return;
      }
      broadcastEmote(ctx, found.room, found.seat, msg.emote);
      return;
    }
  }
}

function handleMessage(ctx: ServerContext, ws: WebSocket, raw: RawData): void {
  const state = ctx.connections.get(ws);
  if (state === undefined) return;

  if (!state.messageLimiter.tryConsume()) {
    strike(ws, state);
    sendJson(ws, { type: "error", code: "rateLimited", message: "slow down" });
    return;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw.toString());
  } catch {
    strike(ws, state);
    sendJson(ws, { type: "error", code: "badMessage", message: "invalid JSON" });
    return;
  }

  const result = ClientMessageSchema.safeParse(parsed);
  if (!result.success) {
    strike(ws, state);
    sendJson(ws, { type: "error", code: "badMessage", message: "message did not match the expected shape" });
    return;
  }

  dispatch(ctx, ws, state, result.data);
}

function handleClose(ctx: ServerContext, ws: WebSocket): void {
  const state = ctx.connections.get(ws);
  ctx.connections.delete(ws);
  if (state?.association === null || state === undefined) return;

  const { roomCode, seat } = state.association;
  const room = ctx.rooms.get(roomCode);
  const wasCurrent = ctx.registry.unregister(roomCode, seat, ws);
  // If this socket had already been replaced by a reconnect, its belated close must not
  // flip the seat back to disconnected underneath the new, live connection.
  if (room !== undefined && wasCurrent) {
    room.markConnected(seat, false);
    ctx.rooms.persist(room);
    broadcastRoomState(ctx, room);
  }
}

// ---------------------------------------------------------------------------
// server lifecycle
// ---------------------------------------------------------------------------

export interface ServerOptions {
  readonly port: number;
  readonly secret: string;
  /** Omit to disable snapshot persistence (used by tests). */
  readonly snapshotDir?: string;
  /** Empty/omitted means no origin restriction - fine for local dev and non-browser clients. */
  readonly allowedOrigins?: readonly string[];
  readonly sweepIntervalMs?: number;
}

export interface RunningServer {
  readonly httpServer: HttpServer;
  readonly wss: WebSocketServer;
  readonly rooms: RoomManager;
  /** The actually-bound port; differs from `options.port` when that was 0. */
  readonly port: number;
  close(): Promise<void>;
}

export async function createServer(options: ServerOptions): Promise<RunningServer> {
  const rooms = new RoomManager(
    options.snapshotDir !== undefined ? { secret: options.secret, snapshotDir: options.snapshotDir } : { secret: options.secret },
  );
  await rooms.init();

  const httpServer = createHttpServer((req, res) => {
    if (req.method === "GET" && req.url === "/health") {
      res.writeHead(200, { "content-type": "text/plain" });
      res.end("ok");
      return;
    }
    res.writeHead(404);
    res.end();
  });

  const ctx: ServerContext = {
    rooms,
    registry: new ConnectionRegistry(),
    connections: new Map(),
    allowedOrigins: options.allowedOrigins ?? [],
  };

  const wss = new WebSocketServer({ server: httpServer });
  wss.on("connection", (ws, request) => {
    if (ctx.allowedOrigins.length > 0) {
      const origin = request.headers.origin;
      if (origin !== undefined && !ctx.allowedOrigins.includes(origin)) {
        ws.close(4003, "origin not allowed");
        return;
      }
    }
    ctx.connections.set(ws, freshConnState());
    ws.on("message", (raw) => handleMessage(ctx, ws, raw));
    ws.on("close", () => handleClose(ctx, ws));
    ws.on("error", (error) => console.error("[server] socket error:", error));
  });

  const sweepInterval = setInterval(() => {
    const removed = rooms.sweepStaleRooms();
    if (removed.length > 0) console.log(`[server] swept ${removed.length} stale room(s): ${removed.join(", ")}`);
  }, options.sweepIntervalMs ?? 10 * 60 * 1000);

  await new Promise<void>((resolve) => httpServer.listen(options.port, resolve));
  const address = httpServer.address();
  const boundPort = typeof address === "object" && address !== null ? address.port : options.port;

  return {
    httpServer,
    wss,
    rooms,
    port: boundPort,
    async close() {
      clearInterval(sweepInterval);
      for (const ws of ctx.connections.keys()) ws.close(1001, "server shutting down");
      await new Promise<void>((resolve) => wss.close(() => resolve()));
      await new Promise<void>((resolve) => httpServer.close(() => resolve()));
    },
  };
}

/** Reads the same env vars `main()` below does, so `play.ts` can reuse the exact logic
 *  rather than re-deriving it (and risking the two drifting apart). */
export function serverOptionsFromEnv(): ServerOptions {
  const port = Number(process.env.PORT ?? 8080);
  const envSecret = process.env.SESSION_SECRET;
  const secret =
    envSecret !== undefined && envSecret.length > 0
      ? envSecret
      : (() => {
          console.warn(
            "[server] SESSION_SECRET is not set; using a random one for this run. " +
              "Reconnect tokens will stop working across a restart. Set SESSION_SECRET in production.",
          );
          return randomBytes(32).toString("hex");
        })();
  const allowedOrigins = (process.env.ALLOWED_ORIGINS ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
  const snapshotDir = process.env.SNAPSHOT_DIR ?? fileURLToPath(new URL("../data/", import.meta.url));

  return { port, secret, snapshotDir, allowedOrigins };
}

async function main(): Promise<void> {
  const options = serverOptionsFromEnv();
  const server = await createServer(options);
  const allowedOrigins = options.allowedOrigins ?? [];
  console.log(
    `[server] listening on :${server.port} (${allowedOrigins.length > 0 ? `origins: ${allowedOrigins.join(", ")}` : "no origin restriction"})`,
  );

  const shutdown = (): void => {
    console.log("[server] shutting down...");
    void server.close().then(() => process.exit(0));
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

const isMain = process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  main().catch((error: unknown) => {
    console.error("[server] fatal:", error);
    process.exit(1);
  });
}
