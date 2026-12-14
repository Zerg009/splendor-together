import { MotionConfig } from "motion/react";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.js";
import { SeedBoard } from "./dev/SeedBoard.js";

// Self-hosted via @fontsource rather than a runtime Google Fonts fetch - a blocked or slow
// request there used to silently fall back to the system font, which is how "Alegreya
// everywhere" turned into "system-ui everywhere" for anyone whose network didn't cooperate.
// Weights follow Design_Details/DESIGN.md -> Type: Alegreya 500/700/800/900, Alegreya Sans
// 400/500/700/800 + italic (400/500), Alegreya Sans SC 500/700/800 (small-caps labels only).
import "@fontsource/alegreya/400.css";
import "@fontsource/alegreya/400-italic.css";
import "@fontsource/alegreya/500.css";
import "@fontsource/alegreya/700.css";
import "@fontsource/alegreya/800.css";
import "@fontsource/alegreya/900.css";
import "@fontsource/alegreya-sans/400.css";
import "@fontsource/alegreya-sans/400-italic.css";
import "@fontsource/alegreya-sans/500.css";
import "@fontsource/alegreya-sans/500-italic.css";
import "@fontsource/alegreya-sans/700.css";
import "@fontsource/alegreya-sans/800.css";
import "@fontsource/alegreya-sans-sc/500.css";
import "@fontsource/alegreya-sans-sc/700.css";
import "@fontsource/alegreya-sans-sc/800.css";
import "./styles.css";

const container = document.getElementById("root");
if (container === null) throw new Error("missing #root element");

// `?seed=<name>` loads one of the committed test games (`src/dev/seeds/*.json`,
// `scripts/gen-seeds.ts`) directly, no server or room needed - see `SeedBoard.tsx`.
const seedName = new URLSearchParams(location.search).get("seed");

createRoot(container).render(
  <StrictMode>
    {/* specs/11's reduced-motion note ("tokens.css already neutralises the keyframes; the
        flights need to be handled in the animation code") turned out to undersell the gap: the
        global CSS rule in styles.css only ever covered plain CSS @keyframes (`.turn-pop`,
        `candle`, `urgent`, `choose`) - every Motion-driven animation in the app (dialogs'
        fade/scale-in, DevCard's flip, the side drawer's slide, AnimatePresence exits) runs on
        inline style interpolation, which that CSS rule never touches. `reducedMotion="user"`
        makes every motion/react animation in the tree respect the OS setting on its own,
        without visiting each component individually. FlightLayer.tsx still needs its own
        handling on top of this - it skips creating a flight at all under reduced motion, which
        this wouldn't fix, since there is no animation left to reduce once none exists. */}
    <MotionConfig reducedMotion="user">{seedName !== null ? <SeedBoard name={seedName} /> : <App />}</MotionConfig>
  </StrictMode>,
);
