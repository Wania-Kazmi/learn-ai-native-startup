// The made-up builder's setup: three houses, the ten categories and who is who in the chat.
// Everything here is invented. The categories are a copy of the list in
// venture/toolkit/tiny-worker/src/tool.ts (a test checks the two stay the same).
// That list is Claude's practice draft: no accountant has checked it.
import type { Profile } from "../core/types.ts";

export const SAMPLE_PROFILE: Profile = {
  builderId: "demo-builder",
  builderName: "Demo Builder (made-up sample)",
  sites: [
    { id: "house-1", name: "House 1", names: ["House 1", "Plot 7"] },
    { id: "house-2", name: "House 2", names: ["House 2", "Plot 19"] },
    { id: "house-3", name: "House 3", names: ["House 3", "Plot 14"] },
  ],
  categories: [
    { code: "5010", name: "Materials: cement and steel", use: "Cement, steel bars and binding wire bought for a house" },
    { code: "5020", name: "Materials: bricks, sand and gravel", use: "Bricks, blocks, sand, gravel and crush" },
    { code: "5030", name: "Labour contractor payments", use: "Weekly payments to labour contractors for their crews" },
    { code: "5040", name: "Subcontractors", use: "Electricians, plumbers, tile fixers and other specialists" },
    { code: "5050", name: "Equipment hire", use: "Mixers, scaffolding and shuttering hired by the day or month" },
    { code: "5060", name: "Permits and fees", use: "Approval, map, inspection and connection fees" },
    { code: "6010", name: "Site petty cash", use: "Small daily site buys, such as nails, fuel and transport" },
    { code: "6020", name: "Office and admin", use: "Office rent, phone and stationery" },
    { code: "1210", name: "Advances to contractors", use: "Money paid to a contractor before their work is done" },
    { code: "2010", name: "Client advances", use: "Money a client paid before the work it pays for is done" },
  ],
  // People appear by role only, never by name.
  senders: {
    Owner: "owner",
    "Site supervisor": "site_supervisor",
    "Cement depot": "supplier",
  },
};

export const SAMPLE_WEEK_LABEL = "Mon 23 to Sun 29 Nov 2026";
