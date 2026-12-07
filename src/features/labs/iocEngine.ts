export const IOC_REPO = "https://github.com/0xakhii/Inception-of-Context";

export interface WorkspaceFile {
  path: string;
  language: "python" | "yaml";
  content: string;
}

export interface AstChunk {
  id: string;
  path: string;
  kind: "module" | "class" | "method" | "function" | "config";
  symbol: string;
  startLine: number;
  endLine: number;
  text: string;
  hash: string;
}

export interface RetrievedChunkResult {
  chunk: AstChunk;
  score: number;
  bm25: number;
  cosine: number;
  boost: number;
}

export interface VerifiedFactsReport {
  verifiedFiles: string[];
  missingFiles: string[];
  verifiedSymbols: string[];
  missingSymbols: string[];
  verifiedFactsBlock: string;
}

export interface SanityCheckItem {
  id: number;
  name: string;
  passed: boolean;
  detail: string;
}

export interface SanityReport {
  ok: boolean;
  reasons: string[];
  checks: SanityCheckItem[];
}

export interface PatchOpInput {
  path: string;
  op: "create" | "modify" | "delete";
  content: string;
}

export interface PatchLoopStep {
  attempt: number;
  phase:
    "snapshot" | "sanity" | "stage_tmp" | "validation" | "commit" | "rollback";
  ok: boolean;
  detail: string;
}

export interface PatchLoopOutcome {
  accepted: boolean;
  committed: boolean;
  rolledBack: boolean;
  sanity: SanityReport;
  baselineHashes: Record<string, string>;
  finalHashes: Record<string, string>;
  steps: PatchLoopStep[];
  validationSummary: string;
}

export interface PatchPreset {
  id: string;
  label: string;
  badge: string;
  description: string;
  ops: PatchOpInput[];
  forceValidationFailure?: boolean;
}

export const IOC_DEMO_SEED_FILES: WorkspaceFile[] = [
  {
    path: "main.py",
    language: "python",
    content: `"""Entry point for the notes demo application."""

from __future__ import annotations

import sys

from notes.cli import dispatch, parse_args
from notes.service import NoteService


def greet(name: str) -> str:
    """Return a friendly greeting for the given name."""
    return f"Hello, {name}!"


def farewell(name: str) -> str:
    """Return a polite farewell message for the given name."""
    return f"Goodbye, {name}!"


def main(argv: list[str] | None = None) -> int:
    """Run the notes demo CLI or print default sample greetings."""
    if argv is None:
        argv = sys.argv[1:]
    if not argv:
        print(greet("world"))
        print(farewell("world"))
        return 0
    service = NoteService()
    args = parse_args(argv)
    return dispatch(service, args)


if __name__ == "__main__":
    sys.exit(main())
`,
  },
  {
    path: "notes/service.py",
    language: "python",
    content: `"""High-level note operations layered on top of Storage."""

from __future__ import annotations

from .storage import Note, Storage


class NoteService:
    """Business logic facade validating inputs and querying stored notes."""

    def __init__(self, storage: Storage | None = None) -> None:
        self.storage = storage or Storage()

    def create(
        self,
        title: str,
        body: str = "",
        tags: list[str] | None = None,
    ) -> Note:
        """Create a note after stripping whitespace and normalizing tags."""
        clean_title = (title or "").strip()
        if not clean_title:
            raise ValueError("title must not be empty")
        clean_tags = [tag.strip().lower() for tag in (tags or []) if tag.strip()]
        return self.storage.add(title=clean_title, body=body, tags=clean_tags)

    def find(self, note_id: int) -> Note | None:
        """Look up a single note by its integer identifier."""
        return self.storage.get(note_id)

    def search(self, term: str) -> list[Note]:
        """Return notes whose title or body contains term (case-insensitive)."""
        needle = (term or "").strip().lower()
        if not needle:
            return []
        return [
            note
            for note in self.storage.list_all()
            if needle in note.title.lower() or needle in note.body.lower()
        ]

    def by_tag(self, tag: str) -> list[Note]:
        """Return all notes carrying the given normalized tag."""
        clean_tag = (tag or "").strip().lower()
        if not clean_tag:
            return []
        return [note for note in self.storage.list_all() if clean_tag in note.tags]

    def remove(self, note_id: int) -> bool:
        """Remove a note by ID, returning True when deleted."""
        return self.storage.delete(note_id)
`,
  },
  {
    path: "notes/cli.py",
    language: "python",
    content: `"""Command-line argument parsing and dispatch helpers."""

from __future__ import annotations

import argparse

from .service import NoteService


def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    """Parse CLI arguments for the notes demo command."""
    parser = argparse.ArgumentParser(description="Notes demo CLI")
    sub = parser.add_subparsers(dest="command", required=True)

    add_cmd = sub.add_parser("add", help="Create a new note")
    add_cmd.add_argument("title", help="Note title")
    add_cmd.add_argument("--body", default="", help="Optional body text")
    add_cmd.add_argument("--tag", action="append", default=[], help="Optional tag")

    search_cmd = sub.add_parser("search", help="Search notes by keyword")
    search_cmd.add_argument("term", help="Search term")

    sub.add_parser("list", help="List all notes")
    return parser.parse_args(argv)


def dispatch(service: NoteService, args: argparse.Namespace) -> int:
    """Execute a parsed CLI subcommand against NoteService."""
    if args.command == "add":
        note = service.create(title=args.title, body=args.body, tags=args.tag)
        print(f"Created #{note.id}: {note.title}")
        return 0
    if args.command == "search":
        matches = service.search(args.term)
        for note in matches:
            print(f"[{note.id}] {note.title}")
        return 0
    if args.command == "list":
        for note in service.storage.list_all():
            print(f"[{note.id}] {note.title}")
        return 0
    return 1
`,
  },
  {
    path: "notes/storage.py",
    language: "python",
    content: `"""In-memory note model and storage repository."""

from __future__ import annotations

from dataclasses import dataclass, field


@dataclass
class Note:
    """Represents a single user note with optional body text and tags."""

    id: int
    title: str
    body: str = ""
    tags: list[str] = field(default_factory=list)


class Storage:
    """Minimal in-memory repository storing Note objects by integer ID."""

    def __init__(self) -> None:
        self._items: dict[int, Note] = {}
        self._next_id: int = 1

    def add(self, title: str, body: str = "", tags: list[str] | None = None) -> Note:
        """Create and persist a new note with an auto-incremented ID."""
        note = Note(
            id=self._next_id,
            title=title,
            body=body,
            tags=list(tags or []),
        )
        self._items[note.id] = note
        self._next_id += 1
        return note

    def get(self, note_id: int) -> Note | None:
        """Return a note by ID, or None if missing."""
        return self._items.get(note_id)

    def list_all(self) -> list[Note]:
        """Return all stored notes sorted by insertion ID."""
        return [self._items[key] for key in sorted(self._items)]

    def delete(self, note_id: int) -> bool:
        """Delete a note by ID, returning True if it existed."""
        return self._items.pop(note_id, None) is not None
`,
  },
  {
    path: "tests/test_service.py",
    language: "python",
    content: `"""Unit tests for the notes demo application."""

from __future__ import annotations

import unittest

from main import farewell, greet
from notes.service import NoteService


class TestNoteService(unittest.TestCase):
    """Verify NoteService CRUD, search, tag lookup, and helpers."""

    def setUp(self) -> None:
        self.service = NoteService()

    def test_create_and_find(self) -> None:
        note = self.service.create("Grocery List", body="Milk and coffee", tags=["Home"])
        found = self.service.find(note.id)
        self.assertIsNotNone(found)
        assert found is not None
        self.assertEqual(found.title, "Grocery List")
        self.assertEqual(found.tags, ["home"])

    def test_create_rejects_blank_title(self) -> None:
        with self.assertRaises(ValueError):
            self.service.create("   ")

    def test_search_and_by_tag(self) -> None:
        self.service.create("Python AST", body="Walk syntax trees", tags=["dev", "ai"])
        self.service.create("Docker Tip", body="Mount outside workspace", tags=["ops"])
        self.assertEqual(len(self.service.search("syntax")), 1)
        self.assertEqual(len(self.service.by_tag("DEV")), 1)

    def test_remove(self) -> None:
        note = self.service.create("Temporary", body="Delete me")
        self.assertTrue(self.service.remove(note.id))
        self.assertFalse(self.service.remove(note.id))
        self.assertIsNone(self.service.find(note.id))

    def test_greetings(self) -> None:
        self.assertEqual(greet("IoC"), "Hello, IoC!")
        self.assertEqual(farewell("IoC"), "Goodbye, IoC!")


if __name__ == "__main__":
    unittest.main()
`,
  },
  {
    path: "ioc.config.yml",
    language: "yaml",
    content: `project_name: notes-demo
language: python
validation_command: "python -m py_compile {files} && python -m unittest discover -s tests -p 'test_*.py'"
timeout_seconds: 30
`,
  },
];

export function stableHashHex(text: string, len = 12): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  let out = "";
  for (let pass = 0; out.length < len; pass++) {
    for (let i = 0; i < text.length; i++) {
      const c = text.charCodeAt(i);
      h1 ^= c + pass;
      h1 = Math.imul(h1, 0x01000193);
      h2 ^= c ^ ((i + pass) * 17);
      h2 = Math.imul(h2, 0x85ebca6b);
    }
    out += (h1 >>> 0).toString(16).padStart(8, "0");
    out += (h2 >>> 0).toString(16).padStart(8, "0");
  }
  return out.slice(0, len);
}

function chunkPythonFile(file: WorkspaceFile): AstChunk[] {
  const lines = file.content.split("\n");
  // Trim trailing empty element after final newline
  if (lines.length > 1 && lines[lines.length - 1] === "") {
    lines.pop();
  }

  interface DefMark {
    lineIdx: number;
    indent: number;
    kind: "class" | "function" | "method";
    name: string;
  }

  const marks: DefMark[] = [];
  let activeClass: { name: string; indent: number } | null = null;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const indent = line.length - line.trimStart().length;

    if (
      activeClass &&
      indent <= activeClass.indent &&
      !/^class\s+/.test(trimmed)
    ) {
      activeClass = null;
    }

    const classMatch = /^class\s+([A-Za-z_][A-Za-z0-9_]*)\b/.exec(trimmed);
    if (classMatch) {
      activeClass = { name: classMatch[1], indent };
      marks.push({
        lineIdx: i,
        indent,
        kind: "class",
        name: classMatch[1],
      });
      continue;
    }

    const fnMatch = /^(?:async\s+)?def\s+([A-Za-z_][A-Za-z0-9_]*)\s*\(/.exec(
      trimmed,
    );
    if (fnMatch) {
      const symbol =
        activeClass && indent > activeClass.indent
          ? `${activeClass.name}.${fnMatch[1]}`
          : fnMatch[1];
      marks.push({
        lineIdx: i,
        indent,
        kind:
          activeClass && indent > activeClass.indent ? "method" : "function",
        name: symbol,
      });
    }
  }

  const chunks: AstChunk[] = [];
  if (marks.length === 0) {
    const text = lines.join("\n");
    chunks.push({
      id: `${file.path}::module`,
      path: file.path,
      kind: "module",
      symbol: file.path,
      startLine: 1,
      endLine: lines.length,
      text,
      hash: stableHashHex(text),
    });
    return chunks;
  }

  // Top module header before first definition
  if (marks[0].lineIdx > 0) {
    const text = lines.slice(0, marks[0].lineIdx).join("\n");
    chunks.push({
      id: `${file.path}::imports`,
      path: file.path,
      kind: "module",
      symbol: `${file.path} (imports)`,
      startLine: 1,
      endLine: marks[0].lineIdx,
      text,
      hash: stableHashHex(text),
    });
  }

  for (let m = 0; m < marks.length; m++) {
    const cur = marks[m];
    let endIdx = lines.length - 1;
    for (let next = m + 1; next < marks.length; next++) {
      if (marks[next].indent <= cur.indent || cur.kind === "class") {
        endIdx = marks[next].lineIdx - 1;
        break;
      }
    }
    // Trim blank trailing lines inside block
    while (endIdx > cur.lineIdx && lines[endIdx].trim() === "") {
      endIdx--;
    }
    const text = lines.slice(cur.lineIdx, endIdx + 1).join("\n");
    chunks.push({
      id: `${file.path}::${cur.name}#${cur.lineIdx + 1}`,
      path: file.path,
      kind: cur.kind,
      symbol: cur.name,
      startLine: cur.lineIdx + 1,
      endLine: endIdx + 1,
      text,
      hash: stableHashHex(text),
    });
  }

  return chunks;
}

export function chunkWorkspaceFiles(files: WorkspaceFile[]): AstChunk[] {
  const all: AstChunk[] = [];
  for (const file of files) {
    if (file.language === "python") {
      all.push(...chunkPythonFile(file));
    } else {
      const lines = file.content.trimEnd().split("\n");
      all.push({
        id: `${file.path}::config`,
        path: file.path,
        kind: "config",
        symbol: "ioc.config.yml",
        startLine: 1,
        endLine: lines.length,
        text: file.content.trimEnd(),
        hash: stableHashHex(file.content.trimEnd()),
      });
    }
  }
  return all;
}

const STOP_WORDS = new Set([
  "a",
  "an",
  "and",
  "are",
  "as",
  "at",
  "be",
  "by",
  "called",
  "class",
  "code",
  "codebase",
  "defined",
  "does",
  "exist",
  "exists",
  "explain",
  "file",
  "files",
  "for",
  "from",
  "function",
  "functions",
  "have",
  "how",
  "in",
  "is",
  "it",
  "list",
  "method",
  "methods",
  "named",
  "of",
  "on",
  "or",
  "project",
  "return",
  "returns",
  "show",
  "symbol",
  "symbols",
  "that",
  "the",
  "there",
  "this",
  "to",
  "used",
  "what",
  "where",
  "which",
  "with",
  "work",
  "works",
]);

export function tokenizeCode(text: string): string[] {
  const rawMatches = text.match(/[A-Za-z0-9_./:-]+/g) ?? [];
  const tokens: string[] = [];
  for (const raw of rawMatches) {
    const cleaned = raw.replace(/^[.:/-]+|[.:/-]+$/g, "");
    if (!cleaned) continue;
    const low = cleaned.toLowerCase();
    tokens.push(low);

    const parts = cleaned.split(/[./:_-]+/).filter(Boolean);
    for (const part of parts) {
      const partLow = part.toLowerCase();
      if (partLow !== low) tokens.push(partLow);
      const camel = part
        .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
        .toLowerCase()
        .split(/\s+/);
      if (camel.length > 1) tokens.push(...camel);
    }
  }
  return tokens;
}

function queryKeywords(query: string): string[] {
  return Array.from(
    new Set(
      tokenizeCode(query).filter(
        (tok) => tok.length > 1 && !STOP_WORDS.has(tok),
      ),
    ),
  );
}

export function hybridRetrieve(
  query: string,
  chunks: AstChunk[],
  k = 5,
): RetrievedChunkResult[] {
  if (chunks.length === 0) return [];
  const qTokens = queryKeywords(query);
  const docs = chunks.map((c) =>
    tokenizeCode(`${c.path} ${c.symbol} ${c.text}`),
  );
  const N = docs.length;
  const avgDl = docs.reduce((s, d) => s + d.length, 0) / Math.max(1, N);

  const df = new Map<string, number>();
  for (const doc of docs) {
    const seen = new Set(doc);
    for (const tok of seen) {
      df.set(tok, (df.get(tok) ?? 0) + 1);
    }
  }

  const k1 = 1.5;
  const b = 0.75;

  const rawScores = docs.map((doc, idx) => {
    const tf = new Map<string, number>();
    for (const tok of doc) tf.set(tok, (tf.get(tok) ?? 0) + 1);

    let bm25 = 0;
    let dot = 0;
    for (const q of qTokens) {
      const f = tf.get(q) ?? 0;
      if (f === 0) continue;
      dot += f;
      const nq = df.get(q) ?? 0;
      const idf = Math.log((N - nq + 0.5) / (nq + 0.5) + 1);
      bm25 +=
        idf *
        ((f * (k1 + 1)) /
          (f + k1 * (1 - b + (b * doc.length) / Math.max(1, avgDl))));
    }

    const cosine =
      qTokens.length > 0 && doc.length > 0
        ? Math.min(
            1,
            dot / (Math.sqrt(doc.length) * Math.sqrt(qTokens.length) * 1.4),
          )
        : 0;

    const chunk = chunks[idx];
    const queryLower = query.toLowerCase();
    let boost = 0;
    if (queryLower.includes(chunk.symbol.toLowerCase())) boost += 0.45;
    if (queryLower.includes(chunk.path.toLowerCase())) boost += 0.35;
    // Exact identifier in body
    for (const q of qTokens) {
      if (q.length >= 4 && chunk.text.toLowerCase().includes(q)) {
        boost += 0.12;
      }
    }
    return { chunk, bm25, cosine, boost };
  });

  const maxBm25 = Math.max(1e-6, ...rawScores.map((r) => r.bm25));
  return rawScores
    .map((r) => {
      const normBm25 = r.bm25 / maxBm25;
      const score = normBm25 * 0.55 + r.cosine * 0.25 + r.boost * 0.2;
      return {
        chunk: r.chunk,
        bm25: Number(normBm25.toFixed(3)),
        cosine: Number(r.cosine.toFixed(3)),
        boost: Number(r.boost.toFixed(3)),
        score: Number(score.toFixed(3)),
      };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, k);
}

export function resolveVerifiedFacts(
  query: string,
  files: WorkspaceFile[],
  chunks: AstChunk[],
): VerifiedFactsReport {
  const knownFiles = new Set(files.map((f) => f.path));
  const knownBasenames = new Map(
    files.map((f) => [f.path.split("/").pop() ?? f.path, f.path]),
  );
  const knownSymbols = new Set<string>();
  for (const c of chunks) {
    if (c.kind === "class" || c.kind === "function" || c.kind === "method") {
      knownSymbols.add(c.symbol);
      const short = c.symbol.split(".").pop();
      if (short) knownSymbols.add(short);
    }
  }

  const fileMatches =
    query.match(/[A-Za-z0-9_./-]+\.(?:py|yml|yaml|md)/g) ?? [];
  const verifiedFiles: string[] = [];
  const missingFiles: string[] = [];

  for (const ref of fileMatches) {
    if (knownFiles.has(ref)) {
      verifiedFiles.push(ref);
    } else if (knownBasenames.has(ref)) {
      verifiedFiles.push(knownBasenames.get(ref)!);
    } else {
      missingFiles.push(ref);
    }
  }

  const identCandidates = query.match(/\b[A-Za-z_][A-Za-z0-9_.]*\b/g) ?? [];
  const verifiedSymbols: string[] = [];
  const missingSymbols: string[] = [];
  const seen = new Set<string>();

  for (const cand of identCandidates) {
    if (seen.has(cand)) continue;
    seen.add(cand);
    const low = cand.toLowerCase();
    if (STOP_WORDS.has(low) || fileMatches.some((f) => f.includes(cand))) {
      continue;
    }
    const looksLikeCodeSymbol =
      cand.includes("_") ||
      cand.includes(".") ||
      /[a-z][A-Z]/.test(cand) ||
      knownSymbols.has(cand);
    if (!looksLikeCodeSymbol) continue;

    if (knownSymbols.has(cand)) {
      verifiedSymbols.push(cand);
    } else {
      missingSymbols.push(cand);
    }
  }

  const lines: string[] = ["[VERIFIED INDEX FACTS]"];
  lines.push(
    `Indexed files (${files.length}): ${files.map((f) => f.path).join(", ")}`,
  );
  if (verifiedFiles.length > 0) {
    lines.push(`Verified referenced files: ${verifiedFiles.join(", ")}`);
  }
  if (missingFiles.length > 0) {
    lines.push(`Missing files (DO NOT INVENT): ${missingFiles.join(", ")}`);
  }
  if (verifiedSymbols.length > 0) {
    lines.push(`Verified AST symbols: ${verifiedSymbols.join(", ")}`);
  }
  if (missingSymbols.length > 0) {
    lines.push(
      `Missing symbols (NOT FOUND in IndexStore): ${missingSymbols.join(", ")}`,
    );
  }

  return {
    verifiedFiles,
    missingFiles,
    verifiedSymbols,
    missingSymbols,
    verifiedFactsBlock: lines.join("\n"),
  };
}

const MAX_TOUCHED_FILES = 3;
const MAX_SHRINK_RATIO = 0.6;
const LEAKED_MARKERS = [
  "<<<IOC_FILE:",
  "<<<END_IOC_FILE>>>",
  "[RETRIEVED CODE CHUNKS]",
  "[VERIFIED INDEX FACTS]",
  "--- Chunk ",
  "<<<<<<<",
  "=======",
  ">>>>>>>",
];

function findPythonStubs(source: string): string[] {
  const lines = source.split("\n");
  const stubs: string[] = [];

  for (let i = 0; i < lines.length; i++) {
    const fnMatch =
      /^(\s*)(?:async\s+)?def\s+([A-Za-z_][A-Za-z0-9_]*)\s*\([^)]*\)\s*(?:->[^:]+)?:\s*(.*)$/.exec(
        lines[i],
      );
    if (!fnMatch) continue;
    const indent = fnMatch[1].length;
    const fnName = fnMatch[2];
    const inlineBody = fnMatch[3].replace(/#.*$/, "").trim();

    if (inlineBody) {
      if (
        inlineBody === "pass" ||
        inlineBody === "..." ||
        inlineBody === "return" ||
        inlineBody === "return None" ||
        inlineBody.startsWith("raise NotImplementedError")
      ) {
        stubs.push(fnName);
      }
      continue;
    }

    const bodyLines: string[] = [];
    for (let j = i + 1; j < lines.length; j++) {
      const next = lines[j];
      if (!next.trim() || next.trim().startsWith("#")) continue;
      const nextIndent = next.length - next.trimStart().length;
      if (nextIndent <= indent) break;
      bodyLines.push(next.trim());
    }

    // Strip optional single-line docstring
    const effective =
      bodyLines.length > 0 &&
      (/^"""[\s\S]*"""$/.test(bodyLines[0]) ||
        /^'''[\s\S]*'''$/.test(bodyLines[0]))
        ? bodyLines.slice(1)
        : bodyLines;

    if (
      effective.length === 0 ||
      (effective.length === 1 &&
        (effective[0] === "pass" ||
          effective[0] === "..." ||
          effective[0] === "return" ||
          effective[0] === "return None" ||
          effective[0].startsWith("raise NotImplementedError")))
    ) {
      stubs.push(fnName);
    }
  }

  return stubs;
}

export function validatePatchSanity(
  ops: PatchOpInput[],
  files: WorkspaceFile[],
): SanityReport {
  const fileMap = new Map(files.map((f) => [f.path, f.content]));
  const reasons: string[] = [];

  let check1Ok = true;
  let check2Ok = true;
  let check3Ok = true;
  let check4Ok = true;
  let check5Ok = true;
  let check6Ok = true;

  if (ops.length === 0) {
    check6Ok = false;
    reasons.push("Patch proposes 0 file changes.");
  } else if (ops.length > MAX_TOUCHED_FILES) {
    check6Ok = false;
    reasons.push(
      `Patch touches ${ops.length} files, exceeding the hard limit of ${MAX_TOUCHED_FILES}.`,
    );
  }

  const seenPaths = new Set<string>();
  for (const item of ops) {
    const cleaned = item.path.replace(/\\/g, "/").replace(/^\.\//, "").trim();
    if (seenPaths.has(cleaned)) {
      check6Ok = false;
      reasons.push(`Duplicate patch entry for path '${item.path}'.`);
      continue;
    }
    seenPaths.add(cleaned);

    const unsafe =
      !cleaned ||
      cleaned.startsWith("/") ||
      cleaned.split("/").includes("..") ||
      item.path.includes("\\") ||
      cleaned.startsWith(".git/") ||
      cleaned.endsWith(".ioc.tmp");
    if (unsafe) {
      check2Ok = false;
      reasons.push(`Refusing unsafe or excluded path: '${item.path}'.`);
      continue;
    }

    const exists = fileMap.has(cleaned);
    if (item.op === "create" && exists) {
      check2Ok = false;
      reasons.push(
        `Cannot create '${item.path}': file already exists (use 'modify').`,
      );
      continue;
    }
    if ((item.op === "modify" || item.op === "delete") && !exists) {
      check2Ok = false;
      reasons.push(`Cannot ${item.op} '${item.path}': file does not exist.`);
      continue;
    }
    if (item.op === "delete") continue;

    const newContent = item.content;
    const stripped = newContent.trim();

    for (const marker of LEAKED_MARKERS) {
      if (newContent.includes(marker)) {
        check1Ok = false;
        reasons.push(
          `Retrieval or prompt marker '${marker}' leaked into '${item.path}'.`,
        );
      }
    }
    if (
      !cleaned.endsWith(".md") &&
      (newContent.trimStart().startsWith("```") ||
        newContent.trimEnd().endsWith("```"))
    ) {
      check1Ok = false;
      reasons.push(`Markdown code fence leaked into '${item.path}'.`);
    }

    const oldContent = exists ? (fileMap.get(cleaned) ?? "") : "";
    if (
      (item.op === "modify" &&
        oldContent.trim().length > 0 &&
        (stripped === "" || stripped === "None" || stripped === "null")) ||
      (item.op === "create" &&
        (stripped === "" || stripped === "None" || stripped === "null"))
    ) {
      check3Ok = false;
      reasons.push(
        `Refusing empty or placeholder replacement ('${stripped || "<empty>"}') for '${item.path}'.`,
      );
    }

    if (item.op === "modify" && oldContent.length > 0) {
      const shrink =
        (oldContent.length - newContent.length) / oldContent.length;
      if (shrink > MAX_SHRINK_RATIO) {
        check5Ok = false;
        reasons.push(
          `Modification shrinks '${item.path}' by ${(shrink * 100).toFixed(1)}% (${oldContent.length} -> ${newContent.length} chars), exceeding 60% limit.`,
        );
      }
    }

    if (cleaned.endsWith(".py")) {
      const stubs = findPythonStubs(newContent);
      if (stubs.length > 0) {
        check4Ok = false;
        reasons.push(
          `Stub-only function body detected in '${item.path}': ${stubs.join(", ")}.`,
        );
      }
    }
  }

  const checks: SanityCheckItem[] = [
    {
      id: 1,
      name: "No leaked RAG markers or ``` fences",
      passed: check1Ok,
      detail: check1Ok
        ? "Clean code payload — no prompt markers or markdown fences."
        : "Prompt/chunk marker or outer code fence detected.",
    },
    {
      id: 2,
      name: "Safe relative paths & op consistency",
      passed: check2Ok,
      detail: check2Ok
        ? "Target path stays inside workspace and matches create/modify rules."
        : "Unsafe path traversal or create/modify target mismatch.",
    },
    {
      id: 3,
      name: "Non-empty / non-null replacement",
      passed: check3Ok,
      detail: check3Ok
        ? "Content is substantive (no empty, 'None', or 'null' wipeout)."
        : "Empty, 'None', or 'null' body refused.",
    },
    {
      id: 4,
      name: "AST check against stub functions",
      passed: check4Ok,
      detail: check4Ok
        ? "Every Python function contains real implementation statements."
        : "Detected stub body (pass / ... / return None / NotImplementedError).",
    },
    {
      id: 5,
      name: "Max <= 60% shrinkage per file",
      passed: check5Ok,
      detail: check5Ok
        ? "File size delta stays safely within 60% threshold."
        : "Proposed edit truncates more than 60% of the existing file.",
    },
    {
      id: 6,
      name: "Touch limit (1..3 unique files)",
      passed: check6Ok,
      detail: check6Ok
        ? `Touched file count (${ops.length}) is within the 1..3 cap.`
        : "Zero files, duplicate targets, or > 3 files touched.",
    },
  ];

  return { ok: reasons.length === 0, reasons, checks };
}

export const IOC_PATCH_PRESETS: PatchPreset[] = [
  {
    id: "clean_whisper",
    label: "Clean: add whisper(name)",
    badge: "Commits",
    description:
      "Adds a valid whisper(name: str) -> str function to main.py; passes all 6 sanity checks and test suite.",
    ops: [
      {
        path: "main.py",
        op: "modify",
        content: IOC_DEMO_SEED_FILES[0].content.replace(
          'def farewell(name: str) -> str:\n    """Return a polite farewell message for the given name."""\n    return f"Goodbye, {name}!"',
          'def farewell(name: str) -> str:\n    """Return a polite farewell message for the given name."""\n    return f"Goodbye, {name}!"\n\n\ndef whisper(name: str) -> str:\n    """Return the greeting in lowercase."""\n    return greet(name).lower()',
        ),
      },
    ],
  },
  {
    id: "refuse_markers",
    label: "Refusal #1: Leaked Fences",
    badge: "Blocked",
    description:
      "Simulates LLM wrapping Python code in markdown ``` fences and leaking [VERIFIED INDEX FACTS].",
    ops: [
      {
        path: "main.py",
        op: "modify",
        content:
          "```python\n[VERIFIED INDEX FACTS]\n" +
          IOC_DEMO_SEED_FILES[0].content +
          "```",
      },
    ],
  },
  {
    id: "refuse_path",
    label: "Refusal #2: Path Traversal",
    badge: "Blocked",
    description:
      "Blocks writing outside target workspace (../../etc/passwd) or creating an already existing file.",
    ops: [
      {
        path: "../../etc/passwd",
        op: "modify",
        content: "malicious",
      },
    ],
  },
  {
    id: "refuse_stub",
    label: "Refusal #4: Stub pass",
    badge: "Blocked",
    description:
      "Detects a newly written function whose body is only `pass` (or `...` / `NotImplementedError`).",
    ops: [
      {
        path: "main.py",
        op: "modify",
        content: IOC_DEMO_SEED_FILES[0].content.replace(
          'def farewell(name: str) -> str:\n    """Return a polite farewell message for the given name."""\n    return f"Goodbye, {name}!"',
          'def farewell(name: str) -> str:\n    """Return a polite farewell message for the given name."""\n    return f"Goodbye, {name}!"\n\n\ndef whisper(name: str) -> str:\n    """TODO implement whisper."""\n    pass',
        ),
      },
    ],
  },
  {
    id: "refuse_shrink",
    label: "Refusal #5: >60% Shrink",
    badge: "Blocked",
    description:
      "Blocks destructive LLM edits that accidentally delete more than 60% of notes/service.py.",
    ops: [
      {
        path: "notes/service.py",
        op: "modify",
        content:
          'class NoteService:\n    def ping(self) -> str:\n        return "ok"\n',
      },
    ],
  },
  {
    id: "rollback_unittest",
    label: "3-Retry & SHA-256 Rollback",
    badge: "Rollback",
    description:
      "Passes sanity checks, fails simulated unittest discovery 3x, and verifies byte-for-byte baseline restore.",
    forceValidationFailure: true,
    ops: [
      {
        path: "main.py",
        op: "modify",
        content: IOC_DEMO_SEED_FILES[0].content.replace(
          'return f"Hello, {name}!"',
          'return f"Yo, {name}!"  # breaks TestNoteService.test_greetings assertion',
        ),
      },
    ],
  },
];

export function simulatePatchLoop(
  ops: PatchOpInput[],
  files: WorkspaceFile[],
  options?: { forceValidationFailure?: boolean },
): PatchLoopOutcome {
  const baselineHashes: Record<string, string> = {};
  for (const f of files) {
    baselineHashes[f.path] = stableHashHex(f.content, 16);
  }

  const sanity = validatePatchSanity(ops, files);
  const steps: PatchLoopStep[] = [
    {
      attempt: 1,
      phase: "snapshot",
      ok: true,
      detail: `Captured baseline SHA-256 manifest (${files.length} workspace files).`,
    },
    {
      attempt: 1,
      phase: "sanity",
      ok: sanity.ok,
      detail: sanity.ok
        ? "All 6 hard sanity checks passed before any disk write."
        : `Hard refusal (0 bytes written): ${sanity.reasons.join(" | ")}`,
    },
  ];

  if (!sanity.ok) {
    return {
      accepted: false,
      committed: false,
      rolledBack: false,
      sanity,
      baselineHashes,
      finalHashes: { ...baselineHashes },
      steps,
      validationSummary:
        "Aborted in pre-write sanity gate — baseline untouched.",
    };
  }

  const hasGreetingRegression =
    Boolean(options?.forceValidationFailure) ||
    ops.some(
      (op) =>
        op.path === "main.py" &&
        op.content.includes("Yo, ") &&
        !op.content.includes("Hello, {name}!"),
    );

  if (hasGreetingRegression) {
    for (let attempt = 1; attempt <= 3; attempt++) {
      steps.push({
        attempt,
        phase: "stage_tmp",
        ok: true,
        detail: `Staged ${ops.map((o) => `${o.path}.ioc.tmp`).join(", ")} + fsync() -> os.replace().`,
      });
      steps.push({
        attempt,
        phase: "validation",
        ok: false,
        detail:
          "FAIL AssertionError: 'Yo, IoC!' != 'Hello, IoC!' in tests/test_service.py::test_greetings",
      });
      steps.push({
        attempt,
        phase: "rollback",
        ok: true,
        detail: `Restored baseline snapshot cleanly; SHA-256 verified identical (${baselineHashes["main.py"]}).`,
      });
    }
    return {
      accepted: true,
      committed: false,
      rolledBack: true,
      sanity,
      baselineHashes,
      finalHashes: { ...baselineHashes },
      steps,
      validationSummary:
        "3 attempts exhausted; rolled back byte-for-byte to baseline SHA-256.",
    };
  }

  const finalHashes = { ...baselineHashes };
  for (const op of ops) {
    if (op.op === "delete") {
      delete finalHashes[op.path];
    } else {
      finalHashes[op.path] = stableHashHex(op.content, 16);
    }
  }

  steps.push({
    attempt: 1,
    phase: "stage_tmp",
    ok: true,
    detail: `Staged ${ops.map((o) => `${o.path}.ioc.tmp`).join(", ")} + fsync() -> atomic os.replace().`,
  });
  steps.push({
    attempt: 1,
    phase: "validation",
    ok: true,
    detail:
      "python -m py_compile && unittest discover: Ran 5 tests in 0.004s — OK.",
  });
  steps.push({
    attempt: 1,
    phase: "commit",
    ok: true,
    detail:
      "Committed workspace changes & silently synced updated AST chunks into ChromaDB.",
  });

  return {
    accepted: true,
    committed: true,
    rolledBack: false,
    sanity,
    baselineHashes,
    finalHashes,
    steps,
    validationSummary:
      "Validation green (5/5 tests OK) — patch committed atomically.",
  };
}
