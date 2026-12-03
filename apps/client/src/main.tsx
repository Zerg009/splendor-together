import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.js";

// Self-hosted via @fontsource rather than a runtime Google Fonts fetch - a blocked or slow
// request there used to silently fall back to the system font, which is how "Alegreya
// everywhere" turned into "system-ui everywhere" for anyone whose network didn't cooperate.
import "@fontsource/alegreya/400.css";
import "@fontsource/alegreya/400-italic.css";
import "@fontsource/alegreya/700.css";
import "@fontsource/alegreya/800.css";
import "@fontsource/alegreya/900.css";
import "@fontsource/alegreya-sans/400.css";
import "@fontsource/alegreya-sans/500.css";
import "@fontsource/alegreya-sans/700.css";
import "@fontsource/alegreya-sans-sc/500.css";
import "@fontsource/alegreya-sans-sc/700.css";
import "./styles.css";

const container = document.getElementById("root");
if (container === null) throw new Error("missing #root element");

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
