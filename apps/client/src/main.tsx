import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.js";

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

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
