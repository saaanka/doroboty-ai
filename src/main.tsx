import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./features/prototype/app";
import { startAnalytics } from "./lib/analytics";
import "./app/globals.css";
void startAnalytics();
createRoot(document.getElementById("root")!, {
  // React logs the full error by default; its message may contain text entered by the user.
  onCaughtError: (error, info) =>
    console.error(
      "Screen failed:",
      error instanceof Error ? error.name : "UnknownError",
      info.componentStack,
    ),
}).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
