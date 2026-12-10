// Wrangler's share of the settings. This project has no Vite setup, so cf builds the Worker with
// Wrangler, and this file holds Wrangler's build settings. Written by `npx cf migrate`.
// Cloudflare marks wrangler/experimental-config as experimental: it can change.
import { defineWranglerConfig } from "wrangler/experimental-config";

export default defineWranglerConfig({
	// Upload source maps, so errors in the Worker's logs point at lines in src/, not the bundle.
	uploadSourceMaps: true,
});
