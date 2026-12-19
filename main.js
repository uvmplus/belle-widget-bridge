const { Plugin, normalizePath } = require("obsidian");

const THEME_TOKEN_KEYS = [
  "--background-primary",
  "--background-secondary",
  "--text-normal",
  "--text-muted",
  "--interactive-accent",
  "--belle-bg",
  "--belle-sidebar",
  "--belle-surface",
  "--belle-border",
  "--belle-border-strong",
  "--belle-text",
  "--belle-muted",
  "--belle-faint",
  "--belle-accent",
  "--belle-seal",
  "--belle-indigo",
  "--belle-bamboo",
  "--belle-plum",
  "--belle-ochre",
  "--belle-code-bg",
  "--belle-code-header",
  "--font-text-theme",
  "--font-monospace-theme"
];

class BelleWidgetBridgePlugin extends Plugin {
  onload() {
    this.registerDomEvent(window, "message", (evt) => this.handleMessage(evt));
    this.registerDomEvent(
      document,
      "load",
      (evt) => {
        if (evt.target instanceof HTMLIFrameElement && this.isBelleIframe(evt.target)) {
          this.syncIframe(evt.target);
        }
      },
      true
    );

    const themeObserver = new MutationObserver(() => this.syncAllIframes());
    themeObserver.observe(document.body, {
      attributes: true,
      attributeFilter: ["class"]
    });
    this.register(() => themeObserver.disconnect());

    const domObserver = new MutationObserver((mutations) => {
      for (const m of mutations) {
        for (const node of m.addedNodes) {
          if (!(node instanceof Element)) continue;
          if (node.matches("iframe[data-belle-src]")) {
            this.hydrateIframe(node);
          } else {
            node.querySelectorAll("iframe[data-belle-src]").forEach((el) => {
              this.hydrateIframe(el);
            });
          }
        }
      }
    });
    domObserver.observe(document.body, { childList: true, subtree: true });
    this.register(() => domObserver.disconnect());

    this.registerMarkdownPostProcessor((el) => {
      el.querySelectorAll("iframe[data-belle-src]").forEach((iframe) => {
        this.hydrateIframe(iframe);
      });
    });

    this.registerEvent(
      this.app.workspace.on("layout-change", () => this.hydrateAndSyncAll())
    );
    this.registerEvent(
      this.app.workspace.on("active-leaf-change", () => this.hydrateAndSyncAll())
    );

    const initTimer = window.setTimeout(() => this.hydrateAndSyncAll(), 200);
    this.register(() => window.clearTimeout(initTimer));
  }

  isBelleIframe(el) {
    return (
      el.classList.contains("belle-iframe") ||
      el.hasAttribute("data-belle-src") ||
      Boolean(el.closest(".belle-embed"))
    );
  }

  escapeHtml(text) {
    return String(text)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  async hydrateIframe(iframe) {
    const rawPath = iframe.getAttribute("data-belle-src");
    if (!rawPath) return;
    const relPath = normalizePath(rawPath.trim());
    if (!relPath || relPath.startsWith("..") || relPath.includes("/../")) return;
    if (iframe.dataset.belleLoaded === relPath) return;
    iframe.dataset.belleLoaded = relPath;

    try {
      const exists = await this.app.vault.adapter.exists(relPath);
      if (!exists) {
        iframe.srcdoc = `<div style="padding:16px;font-family:sans-serif;color:#B5493C;">HTML file not found: ${this.escapeHtml(relPath)}</div>`;
        return;
      }
      const html = await this.app.vault.adapter.read(relPath);
      iframe.srcdoc = html;
    } catch (err) {
      iframe.srcdoc = `<div style="padding:16px;font-family:sans-serif;color:#B5493C;">Failed to load widget: ${this.escapeHtml(err)}</div>`;
    }
  }

  hydrateAndSyncAll() {
    document.querySelectorAll("iframe[data-belle-src]").forEach((iframe) => {
      this.hydrateIframe(iframe);
    });
    this.syncAllIframes();
  }

  readThemePayload() {
    const mode = document.body.classList.contains("theme-dark") ? "dark" : "light";
    const cs = getComputedStyle(document.body);
    const tokens = {};
    for (const key of THEME_TOKEN_KEYS) {
      const val = cs.getPropertyValue(key).trim();
      if (val) tokens[key] = val;
    }
    return { type: "belle-theme", mode, tokens };
  }

  syncIframe(iframe) {
    const payload = this.readThemePayload();
    try {
      const doc = iframe.contentDocument;
      if (doc && doc.documentElement) {
        const root = doc.documentElement;
        root.classList.toggle("theme-dark", payload.mode === "dark");
        root.classList.toggle("theme-light", payload.mode === "light");
        root.dataset.belleTheme = payload.mode;
        for (const [k, v] of Object.entries(payload.tokens)) {
          root.style.setProperty(k, v);
        }
      }
    } catch (_) {}
    try {
      iframe.contentWindow?.postMessage(payload, "*");
    } catch (_) {}
  }

  syncAllIframes() {
    const iframes = document.querySelectorAll(
      ".belle-embed iframe, iframe.belle-iframe, iframe[data-belle-src]"
    );
    for (const iframe of iframes) {
      this.syncIframe(iframe);
    }
  }

  handleMessage(evt) {
    const data = evt.data;
    if (!data || typeof data !== "object") return;
    const iframes = document.querySelectorAll(
      ".belle-embed iframe, iframe.belle-iframe, iframe[data-belle-src]"
    );
    if (data.type === "belle-ready") {
      for (const iframe of iframes) {
        if (iframe.contentWindow === evt.source) {
          this.syncIframe(iframe);
          break;
        }
      }
      return;
    }
    if (data.type === "belle-resize" && typeof data.height === "number") {
      const clamped = Math.max(120, Math.min(2400, Math.ceil(data.height)));
      for (const iframe of iframes) {
        if (iframe.contentWindow === evt.source) {
          iframe.style.height = `${clamped}px`;
          break;
        }
      }
    }
  }
}

module.exports = BelleWidgetBridgePlugin;
