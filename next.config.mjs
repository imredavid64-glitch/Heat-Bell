import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // A stray lockfile higher up the tree confuses root detection; pin it to this folder.
  turbopack: { root: dirname(fileURLToPath(import.meta.url)) },
};

export default nextConfig;
