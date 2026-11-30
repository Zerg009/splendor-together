import { type ChildProcessWithoutNullStreams, spawn } from "node:child_process";
import { createServer, serverOptionsFromEnv } from "./server.js";

/**
 * One command for a whole play session: starts the server, starts a Cloudflare quick tunnel
 * in front of it, and prints the exact link to send to friends. A quick tunnel needs no
 * Cloudflare account, but hands out a brand-new random hostname every time it's started -
 * that's the whole reason the client reads its server address from a `?server=` link rather
 * than having one baked into the deployed build (see docs/DEPLOYMENT.md).
 */

const TUNNEL_URL_PATTERN = /https:\/\/[a-z0-9-]+\.trycloudflare\.com/;

function defaultPagesUrl(): string {
  return process.env.PAGES_URL ?? "https://zerg009.github.io/splendor-together/";
}

/** Best-effort only: a failed clipboard copy should never stop the link from being usable. */
function tryCopyToClipboard(text: string): void {
  try {
    const platform = process.platform;
    const [cmd, args] =
      platform === "win32"
        ? ["clip", []]
        : platform === "darwin"
          ? ["pbcopy", []]
          : ["xclip", ["-selection", "clipboard"]];
    const proc = spawn(cmd, args, { stdio: ["pipe", "ignore", "ignore"] });
    proc.on("error", () => {
      // no clipboard tool available; the link is still printed, so this is fine to ignore
    });
    proc.stdin.write(text);
    proc.stdin.end();
  } catch {
    // ignore - see above
  }
}

function startTunnel(port: number): ChildProcessWithoutNullStreams {
  const tunnel = spawn("cloudflared", ["tunnel", "--url", `http://localhost:${port}`]);
  let announced = false;

  const onOutput = (chunk: Buffer): void => {
    if (announced) return;
    const match = TUNNEL_URL_PATTERN.exec(chunk.toString());
    if (match === null) return;
    announced = true;

    const wsUrl = match[0].replace(/^https:/, "wss:");
    const link = `${defaultPagesUrl()}?server=${encodeURIComponent(wsUrl)}`;
    tryCopyToClipboard(link);

    console.log("\n" + "=".repeat(Math.min(70, link.length + 4)));
    console.log("Share this link with your friends (copied to your clipboard):");
    console.log(link);
    console.log("=".repeat(Math.min(70, link.length + 4)) + "\n");
  };

  tunnel.stdout.on("data", onOutput);
  // cloudflared logs its own startup banner (including the tunnel URL) to stderr, not stdout
  tunnel.stderr.on("data", onOutput);

  tunnel.on("error", (error: NodeJS.ErrnoException) => {
    if (error.code === "ENOENT") {
      console.error(
        "[play] could not find `cloudflared` on PATH.\n" +
          "  If you just installed it (e.g. via winget), this terminal started before the\n" +
          "  install finished - close it and open a new one, then try again.\n" +
          "  Otherwise see https://github.com/cloudflare/cloudflared/releases to install it.",
      );
      process.exit(1);
    } else {
      console.error("[play] tunnel error:", error);
    }
  });

  return tunnel;
}

async function main(): Promise<void> {
  const options = serverOptionsFromEnv();
  const server = await createServer(options);
  console.log(`[play] server listening on :${server.port}`);
  console.log("[play] starting a Cloudflare quick tunnel...");

  const tunnel = startTunnel(server.port);

  const shutdown = (): void => {
    console.log("\n[play] shutting down...");
    tunnel.kill();
    void server.close().then(() => process.exit(0));
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

main().catch((error: unknown) => {
  console.error("[play] fatal:", error);
  process.exit(1);
});
