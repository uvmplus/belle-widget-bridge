# Belle Widget Bridge

Embed standalone interactive HTML + JavaScript files from your [Obsidian](https://obsidian.md) vault into any note via `data-belle-src`, with automatic Light/Dark theme token sync and auto-height resizing.

在 Obsidian 笔记中用一行 HTML 嵌入库内独立 `.html` 交互页面，自动同步浅/深色主题变量并自适应高度（无双滚动条）。

## Usage / 用法

1. Save any interactive `.html` file inside your vault (for example, `Attachments/demo.html`).
2. Embed it in any Markdown note using a vault-relative path:

```html
<div class="belle-embed">
  <iframe class="belle-iframe" data-belle-src="Attachments/demo.html"></iframe>
</div>
```

3. Inside your HTML file, optionally listen for theme updates and report content height:

```js
// Receive Light/Dark mode + CSS variables from Obsidian
window.addEventListener("message", (evt) => {
  if (evt.data?.type === "belle-theme") {
    document.documentElement.classList.toggle("theme-dark", evt.data.mode === "dark");
    for (const [k, v] of Object.entries(evt.data.tokens || {})) {
      document.documentElement.style.setProperty(k, v);
    }
  }
});

// Request initial theme sync and report snug height
window.parent.postMessage({ type: "belle-ready" }, "*");
window.parent.postMessage({ type: "belle-resize", height: document.body.scrollHeight }, "*");
```

## Features / 核心特性

- **Vault-Relative Paths**：Uses `app.vault.adapter.read` + `srcdoc`, portable across macOS, Windows, Linux, and mobile—moving your vault folder never breaks embeds.
- **Automatic Theme Sync**：Syncs `theme-light` / `theme-dark` and live CSS tokens (`--background-primary`, `--text-normal`, `--interactive-accent`, and `--belle-*`) whenever you toggle Obsidian's appearance.
- **Auto-Height Resizing**：Listens for `{ type: "belle-resize", height }` (clamped to `120–2400px`) to eliminate nested scrollbars.
- **Path Safety**：Normalizes paths and blocks directory traversal (`..`) outside the vault.

## Installation / 安装方式

### Manual Installation
1. Download `main.js` and `manifest.json` from the [latest release](https://github.com/uvmplus/belle-widget-bridge/releases/latest).
2. Place them in `<YourVault>/.obsidian/plugins/belle-widget-bridge/`.
3. Reload Obsidian and enable **Belle Widget Bridge** in **Settings → Community plugins**.

## Companion Theme & Plugins
- Theme: [Belle Ink](https://github.com/uvmplus/belle-ink)
- Plugins: [Belle Swipe Nav](https://github.com/uvmplus/belle-swipe-nav) · [Belle Fold Anchor](https://github.com/uvmplus/belle-fold-anchor)

## License

[MIT](LICENSE) © 2026 [uvmplus](https://github.com/uvmplus)
