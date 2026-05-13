# Arkive

A desktop knowledge graph and canvas workspace. Free-form drawing, markdown notes, interactive HTML, web previews, and Mermaid diagrams — all on an infinite canvas.

## Features

- **Infinite canvas** with pan, zoom, lasso select
- **Shape nodes** — rectangle, rounded, circle, diamond, hexagon, pill
- **Rough.js sketch mode** — hand-drawn style borders
- **Markdown notes** with LaTeX math ($...$, $$...$$) and syntax-highlighted code blocks
- **Interactive HTML** nodes rendered in sandboxed iframes
- **Web preview** nodes — embed any URL
- **Mermaid import** — flowchart, mindmap, state diagram parsed into editable shapes
- **Edge styling** — straight/bezier/step, dash patterns, colors, arrows, labels
- **Force-directed layout** toggle
- **Properties panel** — fill, border, opacity, shape, font, font size, sketch mode
- **File vault** — read/write markdown and HTML from local folders
- **Auto-save** with debounce
- **Dark mode** (follows system)
- **Floating toolbar** (Excalidraw-style)

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Desktop | Tauri v2 (Rust) |
| Frontend | React 18 + TypeScript |
| Canvas | @xyflow/react |
| State | Zustand |
| Markdown | react-markdown + remark-math + rehype-katex + rehype-highlight |
| Sketch | Rough.js |
| Diagrams | Mermaid |
| Styling | Tailwind CSS + CSS variables |
| Build | Vite |

## Getting Started

```bash
# Install dependencies
npm install

# Development (opens Tauri window with hot-reload)
npx tauri dev

# Build production app
npx tauri build
```

## Vault Structure

```
~/MyVault/
├── .arkive/
│   └── graph.json       # node positions, edges, viewport
├── notes/
│   ├── topic.md
│   └── ideas.md
├── html/
│   └── widget.html
└── assets/
    └── images/
```

## Keyboard Shortcuts

| Key | Action |
|-----|--------|
| V | Select tool |
| L | Lasso select |
| H | Hand (pan) |
| C | Line / Arrow tool |
| R | Rectangle |
| O | Circle |
| D | Diamond |
| T | Text |
| Delete/Backspace | Delete selected |
| Double-click node | Open modal editor |

## License

MIT
