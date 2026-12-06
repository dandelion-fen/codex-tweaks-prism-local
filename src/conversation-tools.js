/* Renderer-only loaded-message utilities. No history, file, account or network API.
 * Native selector evidence: Codex 26.1201.5006.0 webview.asar,
 * async/367745.5a723ea0ce.js, 407859.53f2d155f9.js, 313360.9a6f8e568a.js.
 */
import { createElement, Search, RefreshCw, Download } from "lucide";
import { prefersReducedMotion } from "./motion.js";

export const CONVERSATION_LIMITS = Object.freeze({
  messages: 500, candidates: 2500, messageChars: 100000, totalChars: 2000000,
  treeNodes: 30000, linkChars: 4096, messageMarkdownChars: 200000, totalMarkdownChars: 4000000,
  searchResults: 50, queryChars: 256,
});
const ROLE_SELECTOR = '[data-message-author-role="user"],[data-message-author-role="assistant"]';
const BODY_SELECTOR = '[data-user-message-bubble],[data-response-body],[data-local-conversation-final-assistant]';
const CANDIDATE_SELECTOR = `${ROLE_SELECTOR},${BODY_SELECTOR}`;
const IGNORED_TAGS = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEMPLATE", "SVG", "CANVAS", "BUTTON", "INPUT", "TEXTAREA", "SELECT", "IFRAME", "IMG", "VIDEO", "AUDIO"]);
const BLOCK_TAGS = new Set(["P", "DIV", "SECTION", "ARTICLE", "HEADER", "FOOTER", "MAIN", "DD", "DT", "FIGCAPTION"]);
const attr = (node, name) => node?.getAttribute?.(name);
const has = (node, name) => node?.hasAttribute?.(name) ?? attr(node, name) != null;
const roleOf = node => ["user", "assistant"].includes(attr(node, "data-message-author-role")) ? attr(node, "data-message-author-role") : null;
const bodyRole = node => has(node, "data-user-message-bubble") ? "user" :
  has(node, "data-response-body") || has(node, "data-local-conversation-final-assistant") ? "assistant" : null;
const tagOf = node => String(node?.tagName || "").toUpperCase();

function excluded(node) {
  const tag = tagOf(node), role = attr(node, "role");
  return IGNORED_TAGS.has(tag) || ["ASIDE", "NAV", "DIALOG"].includes(tag) || ["dialog", "navigation", "menu", "toolbar"].includes(role) ||
    has(node, "data-codex-tweaks-prism-root") || has(node, "data-prism-conversation-tools") || has(node, "data-app-shell-left-panel") ||
    has(node, "data-app-shell-left-panel-appearance") || has(node, "data-history-section") || has(node, "data-mcp-app-card") ||
    has(node, "data-tool-call") || attr(node, "data-turn-section") === "activity" || attr(node, "data-prism-surface") === "tool" ||
    attr(node, "data-message-author-role") === "tool";
}

function hidden(node, view) {
  if (has(node, "hidden") || attr(node, "aria-hidden") === "true" || (tagOf(node) === "DETAILS" && !has(node, "open"))) return true;
  try {
    const style = view?.getComputedStyle?.(node);
    return style?.display === "none" || ["hidden", "collapse"].includes(style?.visibility) || style?.opacity === "0";
  } catch { return false; }
}

function readable(node, view) {
  if (!node || node.isConnected === false) return false;
  for (let parent = node, depth = 0; parent && depth < 100; parent = parent.parentElement, depth++) {
    if (excluded(parent) || hidden(parent, view)) return false;
  }
  return true;
}

function within(node, owner) {
  for (let current = node; current; current = current.parentElement) if (current === owner) return true;
  return false;
}

function inspectMarkdownLink(value, baseURI, maximum) {
  if (typeof value !== "string") return { url: null, truncated: false };
  if (value.length > maximum) return { url: null, truncated: true };
  if (!value.trim() || /[\u0000-\u001f\u007f]/.test(value)) return { url: null, truncated: false };
  try {
    const url = new URL(value, baseURI);
    if (!["https:", "http:", "mailto:"].includes(url.protocol)) return { url: null, truncated: false };
    const href = url.href.replace(/</g, "%3C").replace(/>/g, "%3E");
    return href.length > maximum ? { url: null, truncated: true } : { url: href, truncated: false };
  } catch { return { url: null, truncated: false }; }
}

export function safeMarkdownLink(value, baseURI) {
  return inspectMarkdownLink(value, baseURI, CONVERSATION_LIMITS.linkChars).url;
}

const escapeMarkdown = value => value.replace(/[\\`*_[\]<>!#~|]/g, "\\$&");
function longestRun(value, character) {
  let longest = 0, run = 0;
  for (const letter of value) { run = letter === character ? run + 1 : 0; longest = Math.max(longest, run); }
  return longest;
}

export function fencedCode(value, language = "") {
  const code = String(value ?? ""), ticks = longestRun(code, "`"), tildes = longestRun(code, "~");
  const character = ticks <= 8 || ticks <= tildes ? "`" : "~";
  const fence = character.repeat(Math.max(3, (character === "`" ? ticks : tildes) + 1));
  const safeLanguage = /^[a-z\d_+.#-]{1,32}$/i.test(language) ? language : "";
  return `${fence}${safeLanguage}\n${code}${code.endsWith("\n") ? "" : "\n"}${fence}`;
}

function inlineCode(value) {
  const code = value.replace(/\r?\n/g, " "), fence = "`".repeat(longestRun(code, "`") + 1);
  const padded = /^[` ]|[` ]$/.test(code) ? ` ${code} ` : code;
  return `${fence}${padded}${fence}`;
}

function consume(value, budget) {
  const source = String(value || "");
  if (source.length <= budget.remaining) { budget.remaining -= source.length; return source; }
  let size = budget.remaining;
  if (size > 0 && /[\uD800-\uDBFF]/.test(source[size - 1])) size--;
  budget.remaining = 0; budget.truncated = true;
  return source.slice(0, size);
}

function sliceText(value, maximum) {
  let size = Math.min(value.length, Math.max(0, maximum));
  if (size < value.length && size > 0 && /[\uD800-\uDBFF]/.test(value[size - 1])) size--;
  return value.slice(0, size);
}

function boundedPlainCode(value, maximum) {
  if (maximum < 8) return "";
  let text = sliceText(value, maximum), markdown = fencedCode(text);
  while (markdown.length > maximum) {
    text = sliceText(text, text.length - (markdown.length - maximum));
    markdown = fencedCode(text);
  }
  return markdown;
}

function accountMarkdown(result, budget, previous = 0) {
  if (!budget) return result;
  const added = Math.max(0, result.markdown.length - previous);
  if (budget.markdownTruncated || added > budget.markdownRemaining) {
    budget.truncated = budget.markdownTruncated = true;
    return { ...result, markdown: "" };
  }
  budget.markdownRemaining -= added;
  return result;
}

function visitNode(traversal) {
  if (traversal.remaining <= 0) { traversal.truncated = true; return false; }
  traversal.remaining--;
  return true;
}

function combine(parts, budget) {
  let text = "", markdown = "", priorBlock = false;
  let previous = 0;
  for (const part of parts) {
    if (!part.text && !part.markdown) continue;
    const separator = markdown && (part.block || priorBlock) ? "\n\n" : "";
    text += text && (part.block || priorBlock) ? `\n${part.text}` : part.text;
    markdown += separator + part.markdown;
    previous += part.markdown.length;
    priorBlock = part.block;
  }
  return accountMarkdown({ text, markdown, block: false }, budget, previous);
}

function languageOf(node) {
  const code = tagOf(node.firstElementChild) === "CODE" ? node.firstElementChild : node;
  const explicit = attr(code, "data-language") || attr(node, "data-language") || attr(code, "data-lang");
  if (explicit) return explicit;
  const token = String(attr(code, "class") || "").split(/\s+/).find(value => /^(language|lang)-/.test(value));
  return token ? token.replace(/^(language|lang)-/, "") : "";
}

function serializeNode(node, budget, view, baseURI, plainOnly = false, depth = 0) {
  if (depth > 100) { budget.truncated = true; return { text: "", markdown: "", block: false }; }
  if (budget.remaining <= 0 || budget.markdownTruncated || !visitNode(budget.traversal)) { budget.truncated = true; return { text: "", markdown: "", block: false }; }
  if (node.nodeType === 3) {
    const raw = consume(node.textContent, budget), text = plainOnly ? raw : raw.replace(/[\t\r\n ]+/g, " ");
    return accountMarkdown({ text, markdown: plainOnly ? text : escapeMarkdown(text), block: false }, budget);
  }
  if (node.nodeType !== 1 || excluded(node) || hidden(node, view)) return { text: "", markdown: "", block: false };
  const tag = tagOf(node);
  if (tag === "BR") return accountMarkdown({ text: "\n", markdown: plainOnly ? "\n" : "  \n", block: false }, budget);
  const codeBlock = tag === "PRE", inline = tag === "CODE";
  const parts = [];
  for (const child of node.childNodes || []) {
    if (budget.remaining <= 0 || budget.traversal.remaining <= 0 || budget.markdownTruncated) { budget.truncated = true; break; }
    parts.push(serializeNode(child, budget, view, baseURI, plainOnly || codeBlock || inline, depth + 1));
  }
  const result = combine(parts, budget);
  if (plainOnly || budget.markdownTruncated) return result;
  const finish = next => accountMarkdown(next, budget, result.markdown.length);
  if (codeBlock) return finish({ text: result.text, markdown: fencedCode(result.text, languageOf(node)), block: true });
  if (inline) return finish({ text: result.text, markdown: inlineCode(result.text), block: false });
  if (tag === "HR") return finish({ text: "\n", markdown: "---", block: true });
  if (tag === "A") {
    const { url, truncated } = inspectMarkdownLink(attr(node, "href"), baseURI, budget.linkChars);
    budget.truncated ||= truncated;
    return finish({ ...result, markdown: url && result.markdown ? `[${result.markdown}](<${url}>)` : result.markdown });
  }
  if (["STRONG", "B", "EM", "I", "DEL", "S"].includes(tag) && result.markdown.trim()) {
    const marker = ["STRONG", "B"].includes(tag) ? "**" : ["DEL", "S"].includes(tag) ? "~~" : "*";
    return finish({ ...result, markdown: `${marker}${result.markdown.trim()}${marker}` });
  }
  if (/^H[1-6]$/.test(tag)) return finish({ ...result, markdown: `${"#".repeat(Number(tag[1]))} ${result.markdown.trim()}`, block: true });
  if (tag === "BLOCKQUOTE") return finish({ ...result, markdown: result.markdown.trim().split("\n").map(line => `> ${line}`).join("\n"), block: true });
  if (tag === "LI") return finish({ ...result, markdown: result.markdown.trim(), block: true });
  if (tag === "UL" || tag === "OL") {
    let index = Number.parseInt(attr(node, "start"), 10);
    if (!Number.isFinite(index) || index < 1 || index > 1000000) index = 1;
    const items = parts.filter(part => part.markdown.trim()).map(part => {
      const prefix = tag === "OL" ? `${index++}. ` : "- ";
      return prefix + part.markdown.trim().replace(/\n/g, `\n${" ".repeat(prefix.length)}`);
    });
    return finish({ text: result.text, markdown: items.join("\n"), block: true });
  }
  if (tag === "TD" || tag === "TH") return finish({ ...result, text: result.text.trim(), markdown: result.markdown.trim().replace(/\|/g, "\\|").replace(/\n/g, "<br>"), block: false });
  if (tag === "TR") return finish({ text: parts.map(part => part.text).join("\t"), markdown: `| ${parts.filter(part => part.markdown.trim()).map(part => part.markdown).join(" | ")} |`, block: true });
  if (tag === "TABLE") {
    const rows = result.markdown.split("\n").filter(line => line.startsWith("| "));
    if (rows.length) rows.splice(1, 0, `| ${Array.from({ length: Math.max(1, rows[0].slice(2, -2).split(" | ").length) }, () => "---").join(" | ")} |`);
    return finish({ text: result.text, markdown: rows.join("\n"), block: true });
  }
  return finish({ ...result, block: BLOCK_TAGS.has(tag) || ["THEAD", "TBODY", "TFOOT"].includes(tag),
    markdown: BLOCK_TAGS.has(tag) ? result.markdown.trim() : result.markdown });
}

function contentRoots(owner, role, view, traversal, maximum) {
  if (bodyRole(owner)) return [owner];
  const candidates = owner.querySelectorAll?.(BODY_SELECTOR) || [], selected = [];
  let scanned = 0;
  for (const candidate of candidates) {
    if (++scanned > maximum || !visitNode(traversal)) { traversal.truncated = true; break; }
    if (bodyRole(candidate) !== role || !readable(candidate, view)) continue;
    if (selected.some(parent => within(candidate, parent))) continue;
    selected.push(candidate);
  }
  return selected.length ? selected : [owner];
}

/** Mounted and not hidden is intentional: scroll-offscreen messages remain loaded. */
export function collectLoadedMessages(root, options = {}) {
  const limits = {};
  for (const [key, maximum] of Object.entries(CONVERSATION_LIMITS)) {
    limits[key] = typeof options[key] === "number" && Number.isFinite(options[key]) ? Math.max(1, Math.min(maximum, Math.floor(options[key]))) : maximum;
  }
  const doc = root?.nodeType === 9 ? root : root?.ownerDocument, view = doc?.defaultView;
  const selected = [], messages = [], ids = new Set(), traversal = { remaining: limits.treeNodes, truncated: false };
  let scanned = 0, textSize = 0, markdownSize = 0, truncated = false;
  const nodes = root?.querySelectorAll?.(CANDIDATE_SELECTOR) || [];
  function* candidateNodes() {
    if (root?.nodeType === 1 && (roleOf(root) || bodyRole(root))) yield root;
    yield* nodes;
  }
  const candidates = candidateNodes();
  for (const node of candidates) {
    if (++scanned > limits.candidates || messages.length >= limits.messages || textSize >= limits.totalChars ||
        markdownSize >= limits.totalMarkdownChars || !visitNode(traversal)) { truncated = true; break; }
    if (!readable(node, view) || selected.some(owner => within(node, owner))) continue;
    const role = roleOf(node) || bodyRole(node);
    if (!role) continue;
    // Unowned response markers must belong to conversation content, not arbitrary UI.
    if (!roleOf(node)) {
      let inConversation = root?.nodeType === 1;
      for (let parent = node.parentElement; parent && !inConversation; parent = parent.parentElement) {
        inConversation = Boolean(roleOf(parent) || has(parent, "data-turn-transcript") || tagOf(parent) === "MAIN" || has(parent, "data-app-shell-main-surface"));
      }
      if (!inConversation) continue;
    }
    const messageId = attr(node, "data-message-id"), identity = messageId ? `${role}:${messageId}` : null;
    if (identity && ids.has(identity)) { selected.push(node); continue; }
    const textMaximum = Math.min(limits.messageChars, limits.totalChars - textSize);
    const markdownMaximum = Math.min(limits.messageMarkdownChars, limits.totalMarkdownChars - markdownSize);
    const budget = { remaining: textMaximum, traversal, linkChars: limits.linkChars,
      markdownRemaining: markdownMaximum, markdownTruncated: false, truncated: false };
    const parts = [];
    for (const content of contentRoots(node, role, view, traversal, limits.candidates)) {
      if (budget.remaining <= 0 || traversal.remaining <= 0 || budget.markdownTruncated) { budget.truncated = true; break; }
      parts.push({ ...serializeNode(content, budget, view, doc?.baseURI), block: true });
    }
    const rendered = combine(parts, budget), rawText = rendered.text.trim(), text = sliceText(rawText, textMaximum);
    budget.truncated ||= text.length < rawText.length;
    const markdown = budget.markdownTruncated || text.length < rawText.length ? boundedPlainCode(text, markdownMaximum) : rendered.markdown.trim();
    truncated ||= budget.truncated;
    if (!text && !markdown) continue;
    messages.push({ role, text, markdown, node, truncated: budget.truncated });
    selected.push(node); if (identity) ids.add(identity);
    textSize += text.length; markdownSize += markdown.length; truncated ||= budget.truncated;
  }
  return { messages, truncated: truncated || traversal.truncated, textSize, markdownSize, traversedNodes: limits.treeNodes - traversal.remaining, limits };
}

export function searchLoadedMessages(snapshot, query) {
  const raw = String(query ?? "").trim(), limit = snapshot?.limits?.queryChars || CONVERSATION_LIMITS.queryChars;
  const needle = raw.slice(0, limit).toLowerCase(), results = [];
  let total = 0;
  if (needle) for (const [index, message] of (snapshot?.messages || []).entries()) {
    const position = message.text.toLowerCase().indexOf(needle);
    if (position < 0) continue;
    total++;
    if (results.length >= (snapshot?.limits?.searchResults || CONVERSATION_LIMITS.searchResults)) continue;
    const start = Math.max(0, position - 45), end = Math.min(message.text.length, position + needle.length + 100);
    results.push({ message, index, position, snippet: `${start ? "..." : ""}${message.text.slice(start, end).replace(/\s+/g, " ")}${end < message.text.length ? "..." : ""}` });
  }
  return { results, total, truncated: results.length < total, queryTruncated: raw.length > limit };
}

export function formatLoadedMessages(snapshot) {
  const limit = (key) => {
    const value = snapshot?.limits?.[key], maximum = CONVERSATION_LIMITS[key];
    return typeof value === "number" && Number.isFinite(value) ? Math.max(1, Math.min(maximum, Math.floor(value))) : maximum;
  };
  const maximum = limit("totalMarkdownChars"), messageMaximum = limit("messageMarkdownChars");
  const exportNote = "> 已达到导出上限，部分内容已截断或省略。\n";
  const messageNote = "> 此消息因读取上限截断。\n\n";
  let output = "# Codex 已加载消息\n\n> 仅包含当前页面已加载且未隐藏的用户与助手消息，不包含未加载历史、工具输出或附件文件。\n\n";
  if (snapshot?.truncated) output += "> 已达到读取上限，以下内容可能截断。\n\n";
  if (output.length + exportNote.length > maximum) return sliceText(output, maximum);
  let exportTruncated = false;
  for (const message of snapshot?.messages || []) {
    const heading = `## ${message.role === "user" ? "用户" : "助手"}\n\n`;
    const suffix = `\n\n${message.truncated ? messageNote : ""}`;
    const available = Math.min(messageMaximum, maximum - output.length - heading.length - suffix.length - exportNote.length);
    if (available < 8) { exportTruncated = true; break; }
    const source = message.markdown || escapeMarkdown(message.text || "");
    const overLimit = source.length > available;
    const body = overLimit ? boundedPlainCode(String(message.text || ""), available) : source;
    output += heading + body + suffix;
    exportTruncated ||= overLimit;
  }
  if (exportTruncated) output += exportNote;
  return output;
}

export function createConversationTools({ root, notify = () => {}, closeDialog = () => {} } = {}) {
  const doc = root?.nodeType === 9 ? root : root?.ownerDocument, view = doc?.defaultView;
  let disposed = false, section = null, input = null, results = null, count = null;
  let snapshot = null, found = [], searchTimer = 0, highlightTimer = 0, highlight = null, ownsHighlight = false;
  const listeners = [], downloads = new Map();
  const el = (tag, className, text) => {
    const node = doc.createElement(tag); if (className) node.className = className;
    if (text !== undefined) node.textContent = text; return node;
  };
  const on = (node, type, callback) => { node.addEventListener(type, callback); listeners.push(() => node.removeEventListener(type, callback)); };
  function clearHighlight() {
    if (highlightTimer) view?.clearTimeout?.(highlightTimer);
    highlightTimer = 0;
    if (ownsHighlight) highlight?.classList?.remove("pl-message-target");
    highlight = null; ownsHighlight = false;
  }
  function refresh() {
    if (disposed || !section) return;
    snapshot = collectLoadedMessages(root);
    const search = searchLoadedMessages(snapshot, input.value);
    found = search.results; results.replaceChildren();
    for (const [index, match] of found.entries()) {
      const button = el("button", "pl-search-result", `${match.message.role === "user" ? "用户" : "助手"} · ${match.snippet}`);
      button.type = "button"; button.dataset.resultIndex = String(index); results.append(button);
    }
    const scope = `已加载 ${snapshot.messages.length} 条消息`;
    count.textContent = input.value.trim() ? `${scope}；匹配 ${search.total} 条${search.truncated ? "，仅显示前 50 条" : ""}` : scope;
    if (snapshot.truncated) count.textContent += "；读取已达上限，内容可能截断";
  }
  function exportMessages() {
    refresh();
    if (!snapshot?.messages.length) { notify("当前没有可导出的已加载消息。", true); return; }
    let url, anchor;
    try {
      url = view.URL.createObjectURL(new view.Blob([formatLoadedMessages(snapshot)], { type: "text/markdown;charset=utf-8" }));
      anchor = el("a"); anchor.href = url;
      anchor.download = `codex-loaded-messages-${new Date().toISOString().replace(/[:.]/g, "-")}.md`;
      anchor.hidden = true; section.append(anchor); anchor.click(); anchor.remove();
      const timer = view.setTimeout(() => { view.URL.revokeObjectURL(url); downloads.delete(url); }, 1000);
      downloads.set(url, timer);
      notify(`已导出 ${snapshot.messages.length} 条已加载消息${snapshot.truncated ? "（内容已按上限截断）" : ""}。`);
    } catch {
      anchor?.remove(); if (url) view.URL.revokeObjectURL(url);
      notify("导出失败：浏览器无法创建本地下载。", true);
    }
  }
  function navigate(index) {
    const node = found[index]?.message.node;
    if (!node || node.isConnected === false) { notify("该消息已离开当前页面，请刷新搜索。", true); return; }
    closeDialog();
    if (disposed || node.isConnected === false) return;
    clearHighlight(); highlight = node; ownsHighlight = !node.classList.contains("pl-message-target");
    if (ownsHighlight) node.classList.add("pl-message-target");
    node.scrollIntoView?.({ behavior: prefersReducedMotion(doc) ? "auto" : "smooth", block: "center" });
    highlightTimer = view.setTimeout(clearHighlight, 1800);
  }
  function unmount() {
    if (searchTimer) view?.clearTimeout?.(searchTimer); searchTimer = 0;
    for (const remove of listeners.splice(0)) remove();
    clearHighlight(); section?.remove(); section = input = results = count = snapshot = null; found = [];
  }
  return {
    mount(container) {
      if (disposed || !doc || !container) return null;
      unmount(); section = el("div", "pl-conversation-tools");
      section.setAttribute("data-prism-conversation-tools", "");
      const label = el("label", "pl-field");
      label.append(el("span", "pl-field-title", "搜索已加载消息"));
      input = el("input", "pl-search-input"); input.type = "search"; input.maxLength = CONVERSATION_LIMITS.queryChars;
      input.setAttribute("aria-label", "搜索已加载消息"); label.append(input);
      const actions = el("div", "pl-action-row");
      const makeButton = (icon, title, handler, text) => {
        const button = el("button", "pl-icon"); button.type = "button"; button.title = title;
        button.setAttribute("aria-label", title); button.dataset.tip = title;
        button.append(createElement(icon, { width: 18, height: 18, "aria-hidden": "true" }));
        if (text) button.append(el("span", "", text));
        on(button, "click", handler); actions.append(button);
      };
      makeButton(Search, "搜索已加载消息", refresh);
      makeButton(RefreshCw, "刷新已加载消息", refresh);
      makeButton(Download, "导出已加载消息为 Markdown", exportMessages, "导出已加载消息");
      count = el("p", "pl-search-count"); count.setAttribute("role", "status"); count.setAttribute("aria-live", "polite");
      results = el("div", "pl-search-results"); results.setAttribute("aria-label", "已加载消息搜索结果");
      section.append(label, actions, count, results); container.append(section);
      on(input, "input", () => { if (searchTimer) view.clearTimeout(searchTimer); searchTimer = view.setTimeout(() => { searchTimer = 0; refresh(); }, 150); });
      on(input, "keydown", event => { if (event.key === "Enter") { event.preventDefault(); if (searchTimer) view.clearTimeout(searchTimer); searchTimer = 0; refresh(); } });
      on(results, "click", event => {
        const button = event.target?.closest?.("button[data-result-index]");
        if (button && results.contains(button)) navigate(Number(button.dataset.resultIndex));
      });
      refresh(); return section;
    },
    unmount,
    dispose() {
      if (disposed) return;
      disposed = true; unmount();
      for (const [url, timer] of downloads) { view?.clearTimeout?.(timer); view?.URL?.revokeObjectURL?.(url); }
      downloads.clear();
    },
  };
}
