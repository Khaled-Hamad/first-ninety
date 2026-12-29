import { connect } from "../vendor/firebase-popup.js?v=7";
import { FIREBASE } from "./config.js?v=7";
const signIn = connect(FIREBASE), go = document.getElementById("go"), err = document.getElementById("err");
const WHY = {
  "auth/popup-blocked": "Your browser blocked the Google window. Allow pop-ups for this site and try again.",
  "auth/popup-closed-by-user": "The Google window was closed before you finished. Try again.",
  "auth/cancelled-popup-request": "Another Google window was already open. Try again.",
  "auth/network-request-failed": "Google couldn't be reached. Check your connection and try again.",
  "auth/unauthorized-domain": "This web address isn't on the project's list of authorized domains.",
  "auth/admin-restricted-operation": "New accounts are switched off. Sign in with the owner's account.",
  "auth/user-disabled": "This account has been switched off."
};
try { const t = JSON.parse(localStorage.getItem("manager360.ui") || "{}").theme; if (t === "light" || t === "dark") document.documentElement.setAttribute("data-theme", t); } catch { /* default theme */ }
go.addEventListener("click", async () => {
  err.textContent = ""; go.disabled = true; go.textContent = "Waiting for Google…";
  try { await signIn(); location.replace("app.html"); }
  catch (e) { err.textContent = WHY[e.code] || `Sign-in didn't work (${e.code || "unknown reason"}). Try again.`; go.disabled = false; go.textContent = "Sign in with Google"; }
});
go.focus();
