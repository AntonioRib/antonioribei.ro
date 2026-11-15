import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  cp,
  mkdtemp,
  readFile,
  readdir,
  rm,
  symlink,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));

test("homepage, shared layouts, navigation, and metadata", async (t) => {
  const workspace = await mkdtemp(path.join(tmpdir(), "antonioribeiro-site-"));
  t.after(() => rm(workspace, { recursive: true, force: true }));
  await Promise.all(
    ["src", "astro.config.mjs", "tsconfig.json", "package.json"].map((file) =>
      cp(path.join(root, file), path.join(workspace, file), {
        recursive: true,
      }),
    ),
  );
  await symlink(
    path.join(root, "node_modules"),
    path.join(workspace, "node_modules"),
  );
  await writeFile(
    path.join(workspace, "src/pages/navigation-preview.astro"),
    `---
import BaseLayout from "../layouts/BaseLayout.astro";
import SiteNav from "../components/SiteNav.astro";
---
<BaseLayout title="Navigation preview" description="Test page" name="Test">
  <SiteNav slot="navigation" current="projects" />
  <h1>Navigation preview</h1>
</BaseLayout>
`,
  );
  execFileSync(
    process.execPath,
    [path.join(root, "node_modules/astro/bin/astro.mjs"), "build"],
    {
      cwd: workspace,
      encoding: "utf8",
      stdio: "pipe",
    },
  );
  const page = (file) => readFile(path.join(workspace, "dist", file), "utf8");

  await t.test(
    "blog remains a homepage placeholder without local publishing routes",
    async () => {
      const home = await page("index.html");
      const section = home.match(
        /<section\b[^>]*id="blog"[^>]*>([\s\S]*?)<\/section>/,
      )?.[1];
      assert.ok(section);
      assert.match(section, /A space for notes and ideas\./);
      assert.match(section, /<em[^>]*>Coming soon\.<\/em>/);
      assert.doesNotMatch(section, /<a\b|reading-time|blog-preview/);
      assert.doesNotMatch(home, /href="\/blog(?:\/|")/);
      assert.ok(
        !(await readdir(path.join(workspace, "dist"))).includes("blog"),
      );
    },
  );

  await t.test(
    "homepage retains section navigation and accessible metadata",
    async () => {
      const home = await page("index.html");
      assert.ok(home.includes("<title>António Ribeiro</title>"));
      assert.match(home, /rel="canonical" href="https:\/\/antonioribei\.ro\/"/);
      assert.match(home, /href="#main"[^>]*>Skip to content/);
      assert.match(home, /aria-label="Dark mode"/);
      assert.match(home, /<nav[^>]*data-section-nav/);
      for (const id of ["home", "projects", "blog", "contact"]) {
        assert.match(home, new RegExp(`id="${id}"`));
        assert.match(home, new RegExp(`<button[^>]*data-scroll-to="${id}"`));
      }
      assert.ok(home.includes("Message me on LinkedIn"));
    },
  );

  await t.test(
    "navigation is supplied by pages and links to the blog section",
    async () => {
      const preview = await page("navigation-preview/index.html");
      assert.match(preview, /href="\/#projects" aria-current="location"/);
      assert.match(preview, /href="\/#blog"/);
      assert.doesNotMatch(
        preview,
        /<nav[^>]*data-section-nav|<button[^>]*data-scroll-to=/,
      );
    },
  );

  await t.test(
    "Projects retains the archive layout and curated content",
    async () => {
      const projects = await page("projects/index.html");
      assert.ok(projects.includes("<title>Projects — António Ribeiro</title>"));
      assert.match(projects, /<h1[^>]*>Projects\.<\/h1>/);
      assert.match(
        projects,
        /What I(?:'|&#39;|&#x27;)ve been building and exploring\./,
      );
      assert.ok(projects.includes("QueueTunes"));
      assert.ok(projects.includes("Event Copier"));
      assert.ok(projects.includes("More on GitHub"));
      assert.match(
        projects,
        /rel="canonical" href="https:\/\/antonioribei\.ro\/projects"/,
      );
      assert.doesNotMatch(projects, /aria-label="Main navigation"/);
    },
  );
});
