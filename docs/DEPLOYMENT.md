# Playing with friends: deployment runbook

Two separate things get deployed:

- **The client** — static files, hosted once on GitHub Pages. Doesn't change between sessions.
- **The server** — runs on your PC, exposed for the length of one game session via a
  Cloudflare Tunnel. Its address changes every time you start a new tunnel (see below), so the
  client reads the server address from the link itself rather than having it baked in.

## One-time setup: GitHub Pages

1. Push this repository to a GitHub repo you own (`git init` at the repo root if you haven't
   already, then create a repo on GitHub and push to it).
2. In that repo's **Settings → Pages**, set **Source** to **GitHub Actions**. That's the only
   manual step — `.github/workflows/deploy-client.yml` is already in this repo and runs on
   every push to `main` that touches the client or its dependencies.
3. The workflow builds `apps/client` with `BASE_PATH=/<repo-name>/` (GitHub Pages serves a
   project site from that subpath, not from the domain root) and publishes it. Your client
   will be live at `https://<your-username>.github.io/<repo-name>/`.
4. After the first successful run (check the **Actions** tab), that URL is permanent — you
   don't touch it again unless you rename the repo.

## Every session: one command

```powershell
cloudflared --version   # one-time: winget install Cloudflare.cloudflared, then open a NEW
                         # terminal - an already-open one won't see the updated PATH

$env:SESSION_SECRET = "pick-something-long-and-random"   # optional; see note below
pnpm play
```

`pnpm play` (in `apps/server`, or from the repo root) starts the game server, starts a
Cloudflare **quick tunnel** in front of it, and prints the exact link to send your friends —
copied to your clipboard automatically:

```
Share this link with your friends (copied to your clipboard):
https://zerg009.github.io/splendor-together/?server=wss://random-words-1234.trycloudflare.com
```

A quick tunnel needs no Cloudflare account and no DNS setup, but hands out a **new random
hostname every time it's started** — that's what makes it simple, and it's also why the client
reads the server address from that link's `?server=` param at runtime rather than having one
baked into the one-time Pages build (see `apps/client/src/lib/serverUrl.ts`). It can take ~10-15
seconds after starting before the hostname actually resolves — if the link doesn't connect
immediately, give it a moment.

**Send that whole link to your friends** — the first person to open it can create the room; the
others paste the same link and join with the room code. The `?server=` value is remembered in
each browser's local storage after the first visit, so reloading or rejoining later that session
doesn't need the param again, but a **new session with a new tunnel needs a new link** (the old
one points at a tunnel that no longer exists).

`Ctrl+C` stops both the tunnel and the server together. Nothing is left running or exposed.

Running the server and tunnel as two separate manual commands still works exactly as before, if
you'd rather:

```powershell
cd apps\server
pnpm start                                      # terminal 1
cloudflared tunnel --url http://localhost:8080  # terminal 2
```

### If you want a fixed address instead

A **named tunnel** (`cloudflared tunnel create`, bound to a domain you control in Cloudflare DNS)
gives a stable hostname across restarts, so the client's server address could be baked in at
build time via `VITE_SERVER_URL` and friends would never need the `?server=` link again. That
needs a domain managed through Cloudflare and is out of scope for a casual game night — worth
doing only if these sessions become a regular thing.

## Notes

- `ALLOWED_ORIGINS` (comma-separated) on the server restricts which browser origins may open a
  WebSocket connection. Setting it to your Pages origin
  (`https://<your-username>.github.io`) is good hardening once you know it, but isn't required
  to play — omitted, the server accepts connections from anywhere, same as local dev.
- Snapshot persistence (`apps/server/data/`) means a game survives the host's PC sleeping or
  the server process restarting *within* the same tunnel session — it does not survive the
  tunnel itself changing addresses, since that requires a new link anyway.
- Without `SESSION_SECRET` set, the server still runs but warns and generates a random one at
  startup — fine for a quick one-off, but it means a server restart invalidates everyone's
  reconnect tokens, forcing a fresh join.
- `pnpm play` assumes the Pages URL above; set `PAGES_URL` to override it if you ever rename
  the repo or host the client somewhere else.
