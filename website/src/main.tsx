import { createRoot } from "react-dom/client";
import { App } from "./app";
import { DEMO } from "./lib/cloud";
import "./font.css";
import "./style.css";
import "./motion.css";
import "./polish.css";
createRoot(document.getElementById("root")!).render(<App />);
if (!DEMO && import.meta.env.PROD && "serviceWorker" in navigator) void navigator.serviceWorker.register("/sw.js");
