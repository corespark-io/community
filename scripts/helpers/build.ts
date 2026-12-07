import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync, statSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";

/** Builds the site into a temp dir with the given env and returns that dir. */
export function buildTo(name: string, env: Record<string, string> = {}): string {
  const outDir = join(tmpdir(), `community-test-${name}`);
  rmSync(outDir, { recursive: true, force: true });
  const cleanEnv = { ...process.env };
  delete cleanEnv.PUBLIC_UMAMI_WEBSITE_ID;
  execFileSync("npx", ["astro", "build", "--outDir", outDir], {
    env: { ...cleanEnv, ...env },
    stdio: "pipe",
  });
  return outDir;
}

export function htmlFiles(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) htmlFiles(full, out);
    else if (name.endsWith(".html")) out.push(full);
  }
  return out;
}

export function read(file: string): string {
  return readFileSync(file, "utf8");
}
