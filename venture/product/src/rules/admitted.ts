// The admitted rules the Worker was built with: the only file that reads the generated rules
// (spec.md, section 4). scripts/admitted-rules.ts writes them from venture/ksor/ before every build
// (npm run rules), and a test checks they are exactly what the loader makes from the lock today.
// The tests' Worker reads the tests' own made-up rules instead (vitest.config.mts).
import generated from "../generated/admitted-rules.json";
import type { AdmittedRules } from "./load";

export const ADMITTED_RULES = generated as AdmittedRules;
