import React from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/noto-kufi-arabic/700.css";
import "@fontsource/noto-naskh-arabic/500.css";
import "./styles.css";
import { App } from "./App";

createRoot(document.getElementById("root")!).render(<App />);
