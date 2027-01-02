import { createRoot } from "react-dom/client";
import { App } from "./app";
import { DEMO } from "./lib/cloud";
// The order matters, so every style sheet is named here and none in a page that loads later.
import "./more.css";
import "./rp.css";
import "./period.css";
import "./font.css";
import "./style.css";
import "./motion.css";
import "./home.css";
import "./polish.css";
import "./world/world.css";
createRoot(document.getElementById("root")!).render(<App />);
if (!DEMO && import.meta.env.PROD && "serviceWorker" in navigator) void navigator.serviceWorker.register("/sw.js");
