import test from "node:test";
import assert from "node:assert/strict";
import { collectLoadedMessages, searchLoadedMessages, formatLoadedMessages, fencedCode, safeMarkdownLink, CONVERSATION_LIMITS } from "./conversation-tools.js";

const txt = value => ({ nodeType: 3, textContent: value });
function element(tagName, attributes = {}, ...children) {
  const node = {
    nodeType: 1, tagName: tagName.toUpperCase(), attributes, parentElement: null, isConnected: true,
    childNodes: children.flat().map(child => typeof child === "string" ? txt(child) : child),
    getAttribute(name) { return Object.hasOwn(this.attributes, name) ? this.attributes[name] : null; },
    hasAttribute(name) { return Object.hasOwn(this.attributes, name); },
    get firstElementChild() { return this.childNodes.find(child => child.nodeType === 1) || null; },
    querySelectorAll(selector) {
      const selectors = selector.split(","), found = [];
      const matches = value => selectors.some(part => {
        const match = part.match(/^\[([^=\]]+)(?:="([^"]*)")?\]$/);
        return match && value.hasAttribute(match[1]) && (match[2] === undefined || value.getAttribute(match[1]) === match[2]);
      });
      const walk = parent => { for (const child of parent.childNodes) if (child.nodeType === 1) { if (matches(child)) found.push(child); walk(child); } };
      walk(this); return found;
    },
  };
  for (const child of node.childNodes) child.parentElement = node;
  return node;
}
function documentFixture(...children) {
  const root = element("html", {}, element("body", {}, ...children));
  const doc = { nodeType: 9, baseURI: "https://example.test/chat", defaultView: {
    getComputedStyle(node) { return { display: node.attributes.style === "display:none" ? "none" : "block", visibility: "visible", opacity: "1" }; },
  }, querySelectorAll: selector => root.querySelectorAll(selector) };
  const attach = node => { node.ownerDocument = doc; for (const child of node.childNodes || []) attach(child); };
  attach(root); return doc;
}
const user = (...children) => element("div", { "data-message-author-role": "user" }, element("div", { "data-user-message-bubble": "true" }, ...children));
const assistant = (...children) => element("div", { "data-message-author-role": "assistant" }, ...children);
const response = (...children) => element("div", { "data-response-body": "true" }, ...children);

test("loaded message discovery deduplicates wrappers and omits tools, hidden nodes and settings", () => {
  const doc = documentFixture(
    element("aside", {}, user("sidebar text")),
    element("main", {},
      user("Question [literal].*?"),
      assistant(response(element("p", {}, "Answer one")), element("div", { "data-local-conversation-final-assistant": "true" }, response("Answer two")),
        element("section", { "data-turn-section": "activity" }, response("secret tool output"))),
      element("div", { hidden: "" }, user("hidden user")),
      element("div", { style: "display:none" }, response("hidden answer")),
      element("div", { "data-mcp-app-card": "true" }, response("embedded app"))),
    element("div", { "data-codex-tweaks-prism-root": "" }, assistant(response("settings copy"))),
    element("div", { role: "dialog" }, user("dialog copy")),
    response("unowned outside main"));
  const snapshot = collectLoadedMessages(doc);
  assert.equal(snapshot.messages.length, 2);
  assert.deepEqual(snapshot.messages.map(message => message.role), ["user", "assistant"]);
  assert.equal(snapshot.messages[1].text, "Answer one\nAnswer two");
  assert(!formatLoadedMessages(snapshot).includes("secret"));
  assert(!formatLoadedMessages(snapshot).includes("settings"));
});

test("user text and code use textContent while Markdown retains language and safe links", () => {
  const doc = documentFixture(element("main", {},
    assistant(response(element("p", {}, "Use ", element("strong", {}, "safe"), " links: ",
      element("a", { href: "https://example.test/a(b)?x=1" }, "good"), " / ",
      element("a", { href: "javascript:alert(1)" }, "bad")),
      element("pre", {}, element("code", { class: "language-typescript" }, "const value = `ok`;\n```literal\n")),
      element("button", {}, "Copy code"), element("script", {}, "alert('x')")))));
  const snapshot = collectLoadedMessages(doc), markdown = snapshot.messages[0].markdown;
  assert(markdown.includes("**safe**"));
  assert(markdown.includes("[good](<https://example.test/a(b)?x=1>)"));
  assert(!markdown.includes("javascript:")); assert(markdown.includes("bad"));
  assert(markdown.includes("````typescript\nconst value = `ok`;\n```literal\n````"));
  assert(!markdown.includes("Copy code")); assert(!markdown.includes("alert('x')"));
});

test("literal search does not treat regex characters as patterns and caps displayed matches", () => {
  const snapshot = { messages: Array.from({ length: 65 }, (_, index) => ({ role: "user", text: `Line ${index}: [a].*? ABC`, markdown: "" })) };
  assert.equal(searchLoadedMessages(snapshot, "[a].*?").total, 65);
  assert.equal(searchLoadedMessages(snapshot, "ABC").total, 65);
  assert.equal(searchLoadedMessages(snapshot, "a+b").total, 0);
  assert.equal(searchLoadedMessages(snapshot, "  ").total, 0);
  const results = searchLoadedMessages(snapshot, "abc");
  assert.equal(results.results.length, 50); assert.equal(results.truncated, true);
  assert.equal(searchLoadedMessages(snapshot, "x".repeat(300)).queryTruncated, true);
});

test("read limits disclose truncation without breaking code fences or Unicode pairs", () => {
  const doc = documentFixture(element("main", {}, user("123456789😀tail"), user("second")));
  const snapshot = collectLoadedMessages(doc, { messageChars: 10 });
  assert.equal(snapshot.messages[0].text, "123456789");
  assert.equal(snapshot.truncated, true);
  const exported = formatLoadedMessages(snapshot);
  assert(exported.includes("已达到读取上限")); assert(exported.includes("此消息因读取上限截断"));
  const limited = collectLoadedMessages(doc, { messages: 1 });
  assert.equal(limited.messages.length, 1); assert.equal(limited.truncated, true);
  const bounded = collectLoadedMessages(doc, { messages: Infinity, messageChars: 1e20 });
  assert.equal(bounded.limits.messages, CONVERSATION_LIMITS.messages);
  assert.equal(bounded.limits.messageChars, CONVERSATION_LIMITS.messageChars);
});

test("fences remain balanced for literal backticks and dangerous languages are omitted", () => {
  assert.equal(fencedCode("hello", "js"), "```js\nhello\n```");
  assert.equal(fencedCode("```", "js"), "````js\n```\n````");
  assert.equal(fencedCode("`".repeat(50), "text"), `~~~text\n${"`".repeat(50)}\n~~~`);
  assert.equal(fencedCode("x", "js\n# hacked"), "```\nx\n```");
});

test("links permit only web and email destinations and neutralize angle delimiters", () => {
  for (const value of ["javascript:alert(1)", "file:///c:/secret", "data:text/html,x", "vbscript:x", "https://a.test/\nx", ""]) {
    assert.equal(safeMarkdownLink(value, "https://example.test/"), null);
  }
  assert.equal(safeMarkdownLink("/path", "https://example.test/chat"), "https://example.test/path");
  assert.equal(safeMarkdownLink("mailto:hello@example.test"), "mailto:hello@example.test");
  assert.equal(safeMarkdownLink("https://example.test/<tag>"), "https://example.test/%3Ctag%3E");
});

test("duplicate native message IDs and overly deep bodies are bounded", () => {
  const a = user("once"), b = user("twice");
  a.attributes["data-message-id"] = b.attributes["data-message-id"] = "same";
  let deep = element("span", {}, "too deep");
  for (let i = 0; i < 150; i++) deep = element("span", {}, deep);
  const doc = documentFixture(element("main", {}, a, b, assistant(response("prefix", deep))));
  const snapshot = collectLoadedMessages(doc);
  assert.equal(snapshot.messages.length, 2); assert.equal(snapshot.messages[0].text, "once");
  assert.equal(snapshot.messages[1].truncated, true);
});

test("oversized link destinations degrade to text and disclose truncation", () => {
  const hugeHref = `https://example.test/${"x".repeat(1000000)}`;
  assert.equal(safeMarkdownLink(hugeHref), null);
  const maximumHref = `https://example.test/${"x".repeat(CONVERSATION_LIMITS.linkChars - 21)}`;
  assert.equal(maximumHref.length, CONVERSATION_LIMITS.linkChars);
  assert.equal(safeMarkdownLink(maximumHref), maximumHref);
  assert.equal(safeMarkdownLink(`${maximumHref}x`), null);
  const encodedHref = `https://example.test/${"é".repeat(1000)}`;
  assert(encodedHref.length < CONVERSATION_LIMITS.linkChars);
  assert.equal(safeMarkdownLink(encodedHref), null);
  const snapshot = collectLoadedMessages(documentFixture(element("main", {}, assistant(response(
    element("a", { href: hugeHref }, "Readable label"),
  )))));
  assert.equal(snapshot.messages[0].text, "Readable label");
  assert.equal(snapshot.messages[0].markdown, "Readable label");
  assert.equal(snapshot.messages[0].truncated, true);
  assert.equal(snapshot.truncated, true);
  assert(formatLoadedMessages(snapshot).includes("此消息因读取上限截断"));
});

test("all messages share one traversal budget", () => {
  const messages = Array.from({ length: 5 }, () => assistant(response(
    ...Array.from({ length: 100 }, () => element("em", {}, "x")),
  )));
  const snapshot = collectLoadedMessages(documentFixture(element("main", {}, ...messages)), { treeNodes: 350 });
  assert.equal(snapshot.traversedNodes, 350);
  assert.equal(snapshot.truncated, true);
  assert.equal(snapshot.messages.length, 2);
  assert.equal(snapshot.messages[0].text.length, 100);
  assert(snapshot.messages[1].text.length < 100);
  assert.equal(snapshot.messages[1].truncated, true);
});

test("content-root candidates stop at the shared traversal limit without copying the list", () => {
  const owner = assistant(), doc = documentFixture(element("main", {}, owner));
  let reads = 0;
  owner.querySelectorAll = () => ({
    *[Symbol.iterator]() {
      for (let index = 0; index < 100000; index++) { reads++; yield response("nested"); }
    },
  });
  const snapshot = collectLoadedMessages(doc, { treeNodes: 12 });
  assert.equal(snapshot.truncated, true);
  assert.equal(snapshot.traversedNodes, 12);
  assert(reads <= 12);
});

test("Markdown expansion falls back to a complete bounded plain-text fence", () => {
  const doc = documentFixture(element("main", {}, assistant(response(
    element("a", { href: `https://example.test/${"x".repeat(300)}` }, "label ``` ~~~ 😀"),
    element("pre", {}, element("code", { class: "language-js" }, "const value = 1;")),
  ))));
  const snapshot = collectLoadedMessages(doc, { messageMarkdownChars: 64 });
  const message = snapshot.messages[0];
  assert.equal(message.truncated, true);
  assert(message.markdown.length <= 64);
  assert(message.markdown.startsWith("````\n"));
  assert(message.markdown.endsWith("\n````"));
  assert(!message.markdown.includes("https://"));
});

test("default per-message and total Markdown limits include export framing", () => {
  const linkedBody = () => response(...Array.from({ length: 70 }, () => element("a", {
    href: `https://example.test/${"x".repeat(4000)}`,
  }, "x")));
  const snapshot = collectLoadedMessages(documentFixture(element("main", {}, assistant(linkedBody()))));
  assert.equal(snapshot.messages[0].truncated, true);
  assert(snapshot.messages[0].markdown.length <= 200000);
  const text = "x".repeat(99900), markdown = fencedCode(text);
  const exported = formatLoadedMessages({ messages: Array.from({ length: 50 }, () => ({ role: "assistant", text, markdown })) });
  assert(exported.length <= 4000000);
  assert(exported.includes("已达到导出上限"));
  const fences = exported.split("\n").filter(line => line === "```");
  assert.equal(fences.length % 2, 0);
});
