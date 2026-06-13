import "./style.css";

// Slice 0: static walking skeleton — no data yet, just the empty-state screen.
const app = document.querySelector<HTMLElement>("#app");
if (app) {
  app.textContent = "NO FLIGHTS";
}
