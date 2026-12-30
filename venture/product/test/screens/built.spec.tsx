// @vitest-environment node
import { describe, expect, it } from "vitest";
import { buildScreens } from "../../scripts/screens";
import built from "../../src/generated/screens.json";

describe("the built screen", () => {
	it("is the one built from today's source: if not, run npm run build:screens", async () => {
		expect(await buildScreens()).toEqual(built);
	});
});
