import React from "react";
import { createRoot } from "react-dom/client";
import { ThemeProvider } from "../../../src/contexts/ThemeContext";
import SignatureCoachHarness from "../../../src/pages/__e2e/SignatureCoachHarness";
import "../../../src/index.css";

createRoot(document.getElementById("root")!).render(
  <React.StrictMode><ThemeProvider><SignatureCoachHarness /></ThemeProvider></React.StrictMode>,
);
