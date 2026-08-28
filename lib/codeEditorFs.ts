import { readFileSync, statSync, writeFileSync } from "node:fs";
import { readdir } from "node:fs/promises";
import { join, relative, resolve } from "node:path";

const ROOT = process.cwd();
const ALLOWED_DIRS = ["app", "lib", "components"];
const ALLOWED_FILES = ["proxy.ts", "app/globals.css"];
const ALLOWED_EXTENSIONS = new Set([".ts", ".tsx", ".css", ".js", ".mjs", ".json"]);
const SKIP_DIR_NAMES = new Set(["node_modules", ".next", ".git"]);

export class CodeEditorError extends Error {}

function assertSafePath(relPath: string): string {
  const normalized = relPath.replace(/^\/+/, "");
  const abs = resolve(/* turbopackIgnore: true */ ROOT, normalized);
  const rel = relative(ROOT, abs);
  if (rel.startsWith("..") || resolve(/* turbopackIgnore: true */ ROOT, rel) !== abs) {
    throw new CodeEditorError("Đường dẫn không hợp lệ.");
  }
  const withinAllowedDir = ALLOWED_DIRS.some(
    (dir) => rel === dir || rel.startsWith(`${dir}/`),
  );
  const isAllowedFile = ALLOWED_FILES.includes(rel);
  if (!withinAllowedDir && !isAllowedFile) {
    throw new CodeEditorError("Chỉ được sửa file trong app/, lib/, components/ hoặc proxy.ts.");
  }
  return abs;
}

export async function listEditableFiles(): Promise<string[]> {
  const results: string[] = [...ALLOWED_FILES];

  async function walk(dirRel: string) {
    const dirAbs = join(/* turbopackIgnore: true */ ROOT, dirRel);
    let entries;
    try {
      entries = await readdir(/* turbopackIgnore: true */ dirAbs, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      if (SKIP_DIR_NAMES.has(entry.name)) continue;
      const childRel = `${dirRel}/${entry.name}`;
      if (entry.isDirectory()) {
        await walk(childRel);
      } else if (ALLOWED_EXTENSIONS.has(childRel.slice(childRel.lastIndexOf(".")))) {
        results.push(childRel);
      }
    }
  }

  for (const dir of ALLOWED_DIRS) {
    await walk(dir);
  }
  return Array.from(new Set(results)).sort();
}

export function readEditableFile(relPath: string): string {
  const abs = assertSafePath(relPath);
  const stat = statSync(abs);
  if (!stat.isFile()) throw new CodeEditorError("Không phải file hợp lệ.");
  return readFileSync(abs, "utf-8");
}

export function writeEditableFile(relPath: string, content: string): void {
  const abs = assertSafePath(relPath);
  writeFileSync(abs, content, "utf-8");
}
