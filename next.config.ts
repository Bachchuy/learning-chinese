import type { NextConfig } from "next";
import {realpathSync} from "node:fs";
import path from "node:path";

// Only expand the local Turbopack root for a sibling worktree's linked dependencies.
const cwd=process.cwd();
const modulesPath=path.resolve(cwd,"node_modules");
const realModulesPath=realpathSync(modulesPath);
const sharedRoot=path.dirname(cwd);
const rel=path.relative(sharedRoot,realModulesPath);
const linkedInsideWorkspace=path.relative(modulesPath,realModulesPath)!==""&&!rel.startsWith("..")&&!path.isAbsolute(rel);
const nextConfig: NextConfig = {
  devIndicators: false,
  experimental: {
    agentFeedback: true,
    agentUpgrade: "security",
  },
  cacheComponents: true,
  partialPrefetching: true,
  outputFileTracingIncludes: {
    "/learn/hanyu/v79/*/*": ["./src/core/curriculum/v79-data/**/*", "./public/audio/hanyu-v79/**/*"],
  },
  turbopack: {
    ...(linkedInsideWorkspace?{root:sharedRoot}:{}),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
