import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import ErrorBoundary from "./components/ErrorBoundary";
import "./index.css";

/* index.html always ships this node, but a null lookup would otherwise fail
   with an opaque error inside react-dom; fail loudly at the source instead. */
const container = document.getElementById("root")
if (!container) throw new Error("portfolio: #root is missing from index.html")

createRoot(container).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>
);
