import "@fontsource/cinzel/500.css";
import "@fontsource/cinzel/700.css";
import "@fontsource/outfit/400.css";
import "@fontsource/outfit/500.css";
import "@fontsource/outfit/600.css";
import "./style.css";
import { GameApp } from "./game/0-game-app";

const root = document.querySelector('#app');
if (!(root instanceof HTMLElement)) {
    throw new Error('Missing #app');
}

GameApp.boot(root).catch((error: unknown) => {
    root.className = 'boot-error';
    root.textContent = error instanceof Error ? (error.stack ?? error.message) : String(error);
});
