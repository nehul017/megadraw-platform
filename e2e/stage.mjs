import {
  copyFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { resolve } from "node:path";

// Next rewrites tsconfig.json and next-env.d.ts for a custom distDir. Keep both
// in a disposable project. Next's route scanner needs real source directories.
const app = "e2e/.app/site";
mkdirSync(app, { recursive: true });
for (const name of ["src", "public"]) {
  const target = `${app}/${name}`;
  rmSync(target, { recursive: true, force: true });
  cpSync(resolve("frontend", name), target, { recursive: true });
}
if (!existsSync(`${app}/node_modules`))
  symlinkSync(resolve("frontend/node_modules"), `${app}/node_modules`, "junction");
for (const name of ["package.json", "tsconfig.json"]) {
  copyFileSync(`frontend/${name}`, `${app}/${name}`);
}
// Turbopack needs to see the linked dependencies inside its workspace.
writeFileSync(
  `${app}/next.config.ts`,
  `import config from "../../../frontend/next.config";
import path from "node:path";
export default {
  ...config,
  turbopack: { ...config.turbopack, root: path.resolve(__dirname, "../../..") },
};
`,
);
