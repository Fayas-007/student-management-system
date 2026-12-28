// Starts the fast (production) version of the website on port 3000: npm run site
// It builds first when something has changed since the last build. While you edit pages,
// use "npm run dev" instead: that one shows each change at once, but it is slower.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const stamp = join(root, ".next", "built-from.txt");
const NOT_CODE = new Set(["node_modules", ".next", "scripts", "next-env.d.ts", "tsconfig.tsbuildinfo"]);

// One number for all the code and settings. It changes when any file changes.
function fingerprint() {
  const hash = createHash("sha256");

  function add(folder, prefix) {
    const items = readdirSync(folder, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1));

    for (const item of items) {
      if (!prefix && NOT_CODE.has(item.name)) continue;
      const name = `${prefix}/${item.name}`;

      if (item.isDirectory()) {
        add(join(folder, item.name), name);
      } else if (item.isFile()) {
        hash.update(`${name}\n`).update(readFileSync(join(folder, item.name)));
      }
    }
  }

  add(root, "");
  return hash.digest("hex");
}

function next(...args) {
  const bin = join(root, "node_modules", "next", "dist", "bin", "next");
  return spawnSync(process.execPath, [bin, ...args], { cwd: root, stdio: "inherit" }).status ?? 1;
}

const now = fingerprint();

if (existsSync(stamp) && readFileSync(stamp, "utf8") === now) {
  console.log("Nothing has changed since the last build.");
} else {
  console.log("The code has changed. Building the website, this can take some minutes.");
  // Without the old mark, a build that fails is tried again the next time.
  rmSync(stamp, { force: true });

  if (next("build") !== 0) {
    console.error("\nThe build failed, so the website was not started. The error is above.");
    process.exit(1);
  }

  writeFileSync(stamp, now);
}

process.exit(next("start", "-p", "3000"));
