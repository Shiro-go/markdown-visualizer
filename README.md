# Neon Markdown Visualizer

A lightweight, dependency-free Markdown editor with a responsive neon glass interface.

[Open the live editor](https://shiro-go.github.io/markdown-visualizer/)

## Features

- Live preview with debounced rendering and synchronized line numbers.
- Browser-local draft recovery, word and character counts.
- Open and download Markdown files; Ctrl/Cmd+S downloads the draft.
- Print the preview or save it as PDF using your browser.
- Handwritten Markdown parser: headings, lists, tables, blockquotes, code, emphasis, strikethrough, HTTP(S) links and standalone images.
- Raw HTML is escaped, including attribute values; inline code remains literal.

## Run locally

Open `index.html` in a browser, or serve this directory with `python3 -m http.server`.

The draft is stored in this browser only. Clearing browser data removes it; use Download for a durable copy. External images still load from their original hosts. This is a deliberately limited Markdown subset, not a CommonMark-compliant parser.

## Structure

`index.html` — editor layout; `style.css` — responsive UI and print style; `script.js` — parser, editor and file handling.

## Author

[Shiro](https://github.com/Shiro-go) · [Portfolio](https://shiro-go.github.io/Portfolio/)

Free to use and modify.
