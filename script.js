const markdownInput = document.getElementById("markdownInput");
const lineNumbers = document.getElementById("lineNumbers");
const preview = document.getElementById("preview");
const visualizeBtn = document.getElementById("visualizeBtn");
const downloadBtn = document.getElementById("downloadBtn");
const openBtn = document.getElementById("openBtn");
const fileInput = document.getElementById("fileInput");

function escapeHtml(text) {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function updateLineNumbers() {
  const lineCount = markdownInput.value.split("\n").length;
  const numbers = Array.from({ length: lineCount }, (_, index) => index + 1).join("\n");
  lineNumbers.textContent = numbers;
}

function syncScroll() {
  lineNumbers.scrollTop = markdownInput.scrollTop;
}

function escapeAttribute(text) {
  return escapeHtml(text).replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

function parseInline(text) {
  // Process original text once: never run formatting over generated HTML.
  const pattern = /`([^`]+)`|\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|\*\*([^*]+)\*\*|__([^_]+)__|\*([^*]+)\*|_([^_]+)_|~~([^~]+)~~/g;
  let html = "";
  let offset = 0;
  for (const match of text.matchAll(pattern)) {
    html += escapeHtml(text.slice(offset, match.index));
    if (match[1] !== undefined) html += "<code>" + escapeHtml(match[1]) + "</code>";
    else if (match[2] !== undefined) html += '<a href="' + escapeAttribute(match[3]) + '" target="_blank" rel="noopener noreferrer">' + escapeHtml(match[2]) + "</a>";
    else if (match[4] !== undefined || match[5] !== undefined) html += "<strong>" + escapeHtml(match[4] ?? match[5]) + "</strong>";
    else if (match[6] !== undefined || match[7] !== undefined) html += "<em>" + escapeHtml(match[6] ?? match[7]) + "</em>";
    else html += "<del>" + escapeHtml(match[8]) + "</del>";
    offset = match.index + match[0].length;
  }
  return html + escapeHtml(text.slice(offset));
}

function parseMarkdown(markdown) {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  let html = "";
  let inCodeBlock = false;
  let codeBuffer = [];
  let inUl = false;
  let inOl = false;
  let inBlockquote = false;
  let paragraphBuffer = [];
  let tableMode = false;
  let tableHeader = [];
  let tableRows = [];

  function flushParagraph() {
    if (paragraphBuffer.length > 0) {
      html += `<p>${parseInline(paragraphBuffer.join(" "))}</p>`;
      paragraphBuffer = [];
    }
  }

  function flushLists() {
    if (inUl) {
      html += "</ul>";
      inUl = false;
    }
    if (inOl) {
      html += "</ol>";
      inOl = false;
    }
  }

  function flushBlockquote() {
    if (inBlockquote) {
      html += "</blockquote>";
      inBlockquote = false;
    }
  }

  function flushTable() {
    if (tableMode) {
      html += "<table><thead><tr>";
      for (const cell of tableHeader) {
        html += `<th>${parseInline(cell.trim())}</th>`;
      }
      html += "</tr></thead><tbody>";

      for (const row of tableRows) {
        html += "<tr>";
        for (const cell of row) {
          html += `<td>${parseInline(cell.trim())}</td>`;
        }
        html += "</tr>";
      }

      html += "</tbody></table>";
      tableMode = false;
      tableHeader = [];
      tableRows = [];
    }
  }

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    if (line.trim().startsWith("```")) {
      flushParagraph();
      flushLists();
      flushBlockquote();
      flushTable();

      if (!inCodeBlock) {
        inCodeBlock = true;
        codeBuffer = [];
      } else {
        html += `<pre><code>${escapeHtml(codeBuffer.join("\n"))}</code></pre>`;
        inCodeBlock = false;
        codeBuffer = [];
      }
      continue;
    }

    if (inCodeBlock) {
      codeBuffer.push(line);
      continue;
    }

    const trimmed = line.trim();

    if (trimmed === "") {
      flushParagraph();
      flushLists();
      flushBlockquote();
      flushTable();
      continue;
    }

    const isTableCandidate =
      trimmed.includes("|") &&
      i + 1 < lines.length &&
      /^\s*\|?[\-\s:|]+\|?\s*$/.test(lines[i + 1]);

    if (isTableCandidate) {
      flushParagraph();
      flushLists();
      flushBlockquote();

      tableMode = true;
      tableHeader = trimmed
        .split("|")
        .map((cell) => cell.trim())
        .filter((cell, index, arr) => !(cell === "" && (index === 0 || index === arr.length - 1)));

      i += 2;

      while (i < lines.length && lines[i].trim().includes("|")) {
        const row = lines[i]
          .trim()
          .split("|")
          .map((cell) => cell.trim())
          .filter((cell, index, arr) => !(cell === "" && (index === 0 || index === arr.length - 1)));

        if (row.length > 0) {
          tableRows.push(row);
        }
        i++;
      }

      i--;
      flushTable();
      continue;
    }

    if (/^#{1,6}\s/.test(trimmed)) {
      flushParagraph();
      flushLists();
      flushBlockquote();
      flushTable();

      const level = trimmed.match(/^#+/)[0].length;
      const content = trimmed.slice(level).trim();
      html += `<h${level}>${parseInline(content)}</h${level}>`;
      continue;
    }

    if (/^>\s?/.test(trimmed)) {
      flushParagraph();
      flushLists();
      flushTable();

      if (!inBlockquote) {
        html += "<blockquote>";
        inBlockquote = true;
      }

      html += `<p>${parseInline(trimmed.replace(/^>\s?/, ""))}</p>`;
      continue;
    } else {
      flushBlockquote();
    }

    if (/^[-*]\s+/.test(trimmed)) {
      flushParagraph();
      flushTable();

      if (inOl) {
        html += "</ol>";
        inOl = false;
      }

      if (!inUl) {
        html += "<ul>";
        inUl = true;
      }

      html += `<li>${parseInline(trimmed.replace(/^[-*]\s+/, ""))}</li>`;
      continue;
    }

    if (/^\d+\.\s+/.test(trimmed)) {
      flushParagraph();
      flushTable();

      if (inUl) {
        html += "</ul>";
        inUl = false;
      }

      if (!inOl) {
        html += "<ol>";
        inOl = true;
      }

      html += `<li>${parseInline(trimmed.replace(/^\d+\.\s+/, ""))}</li>`;
      continue;
    }

    if (/^---+$/.test(trimmed) || /^\*\*\*+$/.test(trimmed)) {
      flushParagraph();
      flushLists();
      flushBlockquote();
      flushTable();
      html += "<hr>";
      continue;
    }

    if (/^!\[([^\]]*)\]\((https?:\/\/[^\s)]+)\)$/.test(trimmed)) {
      flushParagraph();
      flushLists();
      flushBlockquote();
      flushTable();

      const match = trimmed.match(/^!\[([^\]]*)\]\((https?:\/\/[^\s)]+)\)$/);
      const alt = escapeAttribute(match[1]);
      const src = escapeAttribute(match[2]);
      html += `<p><img src="${src}" alt="${alt}"></p>`;
      continue;
    }

    paragraphBuffer.push(trimmed);
  }

  if (inCodeBlock) {
    html += `<pre><code>${escapeHtml(codeBuffer.join("\n"))}</code></pre>`;
  }

  flushParagraph();
  flushLists();
  flushBlockquote();
  flushTable();

  return html.trim();
}

function renderMarkdown() {
  const content = markdownInput.value.trim();

  if (!content) {
    preview.innerHTML = `
      <div class="preview-placeholder">
        Your rendered markdown will appear here.
      </div>
    `;
    return;
  }

  preview.innerHTML = parseMarkdown(content);
}

function downloadMarkdownFile() {
  const content = markdownInput.value;
  const blob = new Blob([content], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = "file.md";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function openMarkdownFile() {
  fileInput.click();
}

function handleFileSelection(event) {
  const file = event.target.files[0];
  if (!file) {
    return;
  }

  const reader = new FileReader();

  reader.onload = function (e) {
    const content = e.target.result;
    markdownInput.value = content;
    updateEditor();
  };

  reader.readAsText(file);
  fileInput.value = "";
}

const storageKey = "shiro.markdown.draft.v1";
const status = document.getElementById("editorStatus");
let previewTimer;

function updateEditor() {
  updateLineNumbers();
  const content = markdownInput.value;
  const words = content.trim() ? content.trim().split(/\s+/).length : 0;
  let saved = true;
  try {
    localStorage.setItem(storageKey, content);
  } catch {
    saved = false;
  }
  status.textContent = words + " words · " + content.length + " chars · " + (saved ? "Saved locally" : "Storage unavailable");
  clearTimeout(previewTimer);
  previewTimer = setTimeout(renderMarkdown, 120);
}

try {
  markdownInput.value = localStorage.getItem(storageKey) ?? "";
} catch {
  // The editor remains usable when storage is disabled.
}

markdownInput.addEventListener("input", updateEditor);
document.getElementById("printBtn").addEventListener("click", () => {
  renderMarkdown();
  window.print();
});
document.addEventListener("keydown", event => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
    event.preventDefault();
    downloadMarkdownFile();
  }
});
markdownInput.addEventListener("scroll", syncScroll);
visualizeBtn.addEventListener("click", renderMarkdown);
downloadBtn.addEventListener("click", downloadMarkdownFile);
openBtn.addEventListener("click", openMarkdownFile);
fileInput.addEventListener("change", handleFileSelection);

updateEditor();
renderMarkdown();