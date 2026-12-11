import type { Plugin } from "vite";
import { defineConfig } from "vitest/config";

// The built page is told by the browser itself that it may not send anything
// anywhere: no request to another site, and none back to its own. That is what
// lets the page say "your files stay in this browser". The rule is added only
// to the built page, because the development server needs a connection to
// reload the page while the code changes.
const noNetwork: Plugin = {
  name: "no-network",
  apply: "build",
  transformIndexHtml(html) {
    const policy = [
      "default-src 'self'",
      "img-src 'self' data: blob:",
      "style-src 'self' 'unsafe-inline'",
      "connect-src 'none'",
      "form-action 'none'",
      "base-uri 'none'",
    ].join("; ");
    return html.replace("<head>", `<head>\n    <meta http-equiv="Content-Security-Policy" content="${policy}" />`);
  },
};

export default defineConfig({
  // Relative paths, so the built folder works from any address.
  base: "./",
  plugins: [noNetwork],
  build: { target: "es2023" },
  test: { include: ["test/**/*.test.ts"] },
});
