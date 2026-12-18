const { copyFileSync, existsSync } = require("node:fs");
const { resolve } = require("node:path");

// Keep these as classic scripts because app.js and v3.js share browser globals.
// Vite leaves classic script tags external, so copy them into dist explicitly.
module.exports = {
  server: {
    host: "0.0.0.0",
    port: 3000,
    allowedHosts: true
  },
  preview: {
    host: "0.0.0.0",
    port: 3000,
    allowedHosts: true
  },
  plugins: [
    {
      name: "copy-versefinder-classic-scripts",
      closeBundle() {
        const root = process.cwd();
        const output = resolve(root, "dist");
        const staticFiles = [
          "app.js",
          "v3.js",
          "reader-study.js",
          "study.js",
          "notebook.js",
          "platform.js",
          "sw.js",
          "styles.css",
          "manifest.webmanifest",
          "icon.svg",
          "versefinder-wordmark.svg",
          "versefinder-golden-horizon.svg",
          "versefinder-golden-horizon-dark.svg"
        ];
        for (const file of staticFiles) {
          const src = resolve(root, file);
          if (existsSync(src)) {
            copyFileSync(src, resolve(output, file));
          }
        }
      }
    }
  ]
};
