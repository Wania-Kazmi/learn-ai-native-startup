import { mergeConfig } from "vitest/config";
import base from "../vitest.config.mts";

// `npm run show:waiting`: the tests' own setup (vitest.config.mts: the Workers runtime, the recorded
// test models, the throwaway Postgres, no key and no network), running only the files in show/. They
// show the worker's state; they aren't my tests, so `npm test` never runs them.
// What they print is the point, so it is always shown, with the default reporter.
export default mergeConfig(base, { test: { include: ["show/**/*.show.ts"], silent: false, reporters: ["default"] } });
