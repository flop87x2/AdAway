import { createServer } from "node:http";
import { joinSession, createCanvas } from "@microsoft/copilot-sdk/extension";
import manifest from "./extension.json" with { type: "json" };

const servers = new Map();

function renderHtml() {
    return `<!doctype html>
<html lang="pl">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Lila i magiczny naszyjnik</title>
    <style>
      :root { --status-bar-color: var(--background-color-default, #fff); }
      * { box-sizing: border-box; }
      body {
        min-height: 100vh;
        margin: 0;
        padding: 2rem 1rem;
        background: var(--background-color-default, #fff);
        color: var(--text-color-default, #1f2328);
        font-family: var(--font-sans, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif);
        font-size: var(--text-body-medium, 14px);
        line-height: var(--leading-body-medium, 20px);
      }
      main { width: min(100%, 680px); margin: 0 auto; }
      .eyebrow {
        margin: 0 0 .4rem;
        color: var(--text-color-muted, #656d76);
        font-size: .85rem;
        font-weight: 600;
        letter-spacing: .08em;
        text-transform: uppercase;
      }
      h1 {
        margin: 0;
        font-family: var(--font-sans-display, var(--font-sans, sans-serif));
        font-size: clamp(1.8rem, 5vw, 2.5rem);
        line-height: 1.15;
      }
      .subtitle { margin: .65rem 0 1.5rem; color: var(--text-color-muted, #656d76); }
      .book {
        overflow: hidden;
        border: 1px solid var(--border-color-default, #d1d9e0);
        border-radius: 18px;
        background: var(--background-color-default, #fff);
        box-shadow: 0 8px 28px rgb(31 35 40 / 8%);
      }
      .scene-art {
        display: grid;
        min-height: 150px;
        place-items: center;
        background: var(--true-color-blue-muted, #ddf4ff);
        font-size: 4rem;
      }
      .scene-content { padding: clamp(1.25rem, 5vw, 2rem); }
      .scene-count { margin: 0 0 .5rem; color: var(--text-color-muted, #656d76); font-size: .9rem; }
      h2 { margin: 0 0 .75rem; font-size: 1.45rem; line-height: 1.3; }
      .scene-text { min-height: 5.5rem; margin: 0; font-size: 1.05rem; line-height: 1.7; }
      .progress { height: 6px; background: var(--border-color-default, #d1d9e0); }
      .progress-fill {
        width: 20%;
        height: 100%;
        background: var(--true-color-blue, #0969da);
        transition: width 180ms ease;
      }
      .controls { display: flex; justify-content: space-between; gap: 1rem; margin-top: 1rem; }
      button {
        min-height: 44px;
        padding: .65rem 1rem;
        border: 1px solid var(--border-color-default, #d1d9e0);
        border-radius: 10px;
        background: var(--background-color-default, #fff);
        color: var(--text-color-default, #1f2328);
        font: inherit;
        font-weight: 600;
        cursor: pointer;
      }
      button:hover:not(:disabled) { background: var(--background-color-muted, #f6f8fa); }
      button:focus-visible {
        outline: 3px solid var(--color-focus-outline, #0969da);
        outline-offset: 2px;
      }
      button:disabled { color: var(--text-color-muted, #656d76); cursor: not-allowed; opacity: .65; }
      .reminder {
        margin: 1.25rem 0 0;
        padding: .9rem 1rem;
        border-left: 4px solid var(--true-color-blue, #0969da);
        border-radius: 4px;
        background: var(--background-color-muted, #f6f8fa);
        color: var(--text-color-muted, #656d76);
        font-size: .92rem;
      }
      @media (prefers-reduced-motion: reduce) {
        *, *::before, *::after { scroll-behavior: auto !important; transition-duration: .01ms !important; }
      }
    </style>
  </head>
  <body>
    <main>
      <p class="eyebrow">Opowieść w pięciu scenach</p>
      <h1>Lila i magiczny naszyjnik</h1>
      <p class="subtitle">Czytaj po kolei, używając przycisków pod opowieścią.</p>
      <article class="book" aria-live="polite" aria-atomic="true">
        <div class="scene-art" id="scene-art" aria-hidden="true">🎒</div>
        <div class="scene-content">
          <p class="scene-count" id="scene-count"></p>
          <h2 id="scene-title"></h2>
          <p class="scene-text" id="scene-text"></p>
        </div>
        <div class="progress" role="progressbar" aria-label="Postęp opowieści"
             aria-valuemin="1" aria-valuemax="5" aria-valuenow="1">
          <div class="progress-fill" id="progress-fill"></div>
        </div>
      </article>
      <nav class="controls" aria-label="Nawigacja po opowieści">
        <button id="previous" type="button" disabled>Wstecz</button>
        <button id="next" type="button">Dalej</button>
      </nav>
      <p class="reminder">W prawdziwym basenie zawsze słuchamy nauczyciela i ratownika. Nigdy nie popychamy nikogo do wody.</p>
    </main>
    <script>
      const scenes = [
        {
          icon: "🎒",
          title: "Nowa szkoła",
          text: "To był pierwszy dzień Lili w pierwszej klasie. Wokół niej dzieci rozmawiały i wybierały, z kim będą się bawić. Lila nikogo jeszcze nie znała i stała sama."
        },
        {
          icon: "👭",
          title: "Zaproszenie do zabawy",
          text: "Wtedy podeszła do niej Mia. Obok Mii stała Kaja. — Pobawimy się razem na przerwie? — zapytała Kaja. Lila uśmiechnęła się i zgodziła."
        },
        {
          icon: "🏊",
          title: "Tajemnica Lili",
          text: "Na drugiej lekcji klasa poszła na basen. Lila wyglądała na przestraszoną. Nagle bardzo niecierpliwy kolega popchnął ją do wody. Wtedy Lila zamieniła się w syrenę."
        },
        {
          icon: "🧜‍♀️",
          title: "Kaja zostaje",
          text: "Mia, Kaja i kilka dziewczynek podpłynęły do Lili. Gdy zobaczyły syreni ogon, przestraszyły się i uciekły z basenu. Kaja została przy Lili."
        },
        {
          icon: "💎",
          title: "Magiczna przyjaźń",
          text: "Kaja też miała supermoce. Wyjęła magiczny naszyjnik i przeniosła siebie oraz Lilę nad brzeg jeziora. Dziewczynki porozmawiały i odkryły, że wiele je łączy. Od tamtej pory były przyjaciółkami."
        }
      ];

      let currentScene = 0;
      const art = document.getElementById("scene-art");
      const count = document.getElementById("scene-count");
      const title = document.getElementById("scene-title");
      const text = document.getElementById("scene-text");
      const previous = document.getElementById("previous");
      const next = document.getElementById("next");
      const progress = document.querySelector('[role="progressbar"]');
      const progressFill = document.getElementById("progress-fill");

      function showScene() {
        const scene = scenes[currentScene];
        art.textContent = scene.icon;
        count.textContent = "Scena " + (currentScene + 1) + " z " + scenes.length;
        title.textContent = scene.title;
        text.textContent = scene.text;
        previous.disabled = currentScene === 0;
        next.textContent = currentScene === scenes.length - 1 ? "Przeczytaj jeszcze raz" : "Dalej";
        progress.setAttribute("aria-valuenow", String(currentScene + 1));
        progressFill.style.width = ((currentScene + 1) / scenes.length * 100) + "%";
      }

      previous.addEventListener("click", () => {
        if (currentScene > 0) {
          currentScene -= 1;
          showScene();
        }
      });

      next.addEventListener("click", () => {
        currentScene = currentScene === scenes.length - 1 ? 0 : currentScene + 1;
        showScene();
      });

      showScene();
    </script>
  </body>
</html>`;
}

async function startServer() {
    const server = createServer((req, res) => {
        if (req.method !== "GET" || req.url !== "/") {
            res.writeHead(404);
            res.end("Not found");
            return;
        }
        res.setHeader("Content-Type", "text/html; charset=utf-8");
        res.end(renderHtml());
    });
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    const address = server.address();
    const port = typeof address === "object" && address ? address.port : 0;
    return { server, url: `http://127.0.0.1:${port}/` };
}

const [declaration] = manifest.canvases;

await joinSession({
    canvases: { definitions: [
        createCanvas({
            ...declaration,
            open: async ({ instanceId }) => {
                let entry = servers.get(instanceId);
                if (!entry) {
                    entry = await startServer();
                    servers.set(instanceId, entry);
                }
                return { title: declaration.displayName, url: entry.url };
            },
            onClose: async ({ instanceId }) => {
                const entry = servers.get(instanceId);
                if (entry) {
                    servers.delete(instanceId);
                    await new Promise((resolve) => entry.server.close(() => resolve()));
                }
            },
        }),
    ] },
});
