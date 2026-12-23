// The `fake` adapter's records and its test controls (src/dsor/adapters/fake.ts; spec.md, section 6).
// It keeps each company's records in memory, shared by every adapter the door makes in this isolate,
// and only the tests may choose it. It is loaded inside each test, so that before the adapter exists
// each test fails on its own.
//
// The controls the door and worker tests rely on (test/contract/fake.spec.ts checks them):
// - writes(company, operation): how many writes of that operation were applied for the company.
// - keysSeen(company, operation): the key of every write call that reached the adapter, in order,
//   applied or not, held or not. A lookup by key isn't a write call, so it isn't listed.
// - pause(operation, "before-write" | "after-write"): holds only the next matching write call, just
//   before or just after it is applied, then disarms. reached() says whether a call is held;
//   release() lets that one call go on.
// - failNext(operation, "before-write" | "after-write"): the next matching write call fails, before
//   it is applied (nothing written) or after (written, but its caller never hears so).
// - cantLookUp(operation): every lookup by key of that operation fails, as when a system can't be
//   reached, until reset().
// - tamper(company, week, line, change): changes a stored bank line, as a bug or a broken system might.
// - reset(): forgets every company's records and every control. A held call is dropped, never let go:
//   after an abort it belongs to an object that no longer exists.
export const loadFake = async () => (await import("../../src/dsor/adapters/fake")).fakeRecords;
