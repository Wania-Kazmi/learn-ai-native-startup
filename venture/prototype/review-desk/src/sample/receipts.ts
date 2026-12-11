// What each of the fourteen made-up photos says, typed by hand from the sample records.
// The drawn pictures in public/receipts/ are made from these same records.
// Nothing here says what a payment was for, which site it belongs to or which
// category it is: a reading only repeats what is on the paper.
//
// When the AI readings are recorded from a real model run, they go in their own
// file and a test compares them with this one, part by part.
import type { PaperKind, Read, ReceiptItem, ReceiptReading } from "../core/types.ts";

const clear = <T>(value: T): Read<T> => ({ value, state: "clear" });
const absent = <T>(): Read<T> => ({ value: null, state: "absent" });
const unsure = <T>(value: T): Read<T> => ({ value, state: "unsure" });

type Paper = {
  id: string;
  title: string;
  kind: PaperKind;
  supplier: string;
  number?: string;
  date: string;
  total: number;
  paidBefore?: number;
  balance?: number;
  paidInCash?: boolean;
  againstNumber?: string;
  sites?: Read<string[]>;
  items: ReceiptItem[];
  unreadableNotes?: string[];
};

function paper(p: Paper): ReceiptReading {
  return {
    id: p.id,
    image: `${p.id}.svg`,
    readBy: "typed",
    title: clear(p.title),
    kind: clear(p.kind),
    supplier: clear(p.supplier),
    number: p.number === undefined ? absent() : clear(p.number),
    date: clear(p.date),
    totalMinor: clear(p.total),
    paidBeforeMinor: p.paidBefore === undefined ? absent() : clear(p.paidBefore),
    balanceMinor: p.balance === undefined ? absent() : clear(p.balance),
    paidInCash: p.paidInCash ? clear(true) : absent(),
    againstNumber: p.againstNumber === undefined ? absent() : clear(p.againstNumber),
    sites: p.sites ?? absent(),
    items: clear(p.items),
    unreadableNotes: p.unreadableNotes ?? [],
  };
}

// Amounts are whole numbers of the smallest unit: 142,500.00 is 14_250_000.
const STEEL_INVOICE: Omit<Paper, "id"> = {
  title: "Invoice",
  kind: "goods",
  supplier: "Ironline Steel Traders",
  number: "2231",
  date: "2026-11-23",
  total: 14_250_000,
  sites: clear(["Deliver to: Plot 14"]),
  items: [
    { text: "Steel bar 1/2 inch, 380 kg", amountMinor: 9_500_000 },
    { text: "Steel bar 3/8 inch, 190 kg", amountMinor: 4_750_000 },
  ],
};

const SAND_AND_CRUSH: ReceiptItem[] = [
  { text: "Sand, 1 trolley", amountMinor: 750_000 },
  { text: "Crush, 1 trolley", amountMinor: 1_125_000 },
];

export const SAMPLE_RECEIPTS: ReceiptReading[] = [
  paper({ id: "R01", ...STEEL_INVOICE }),
  // The same invoice, photographed a second time by someone else.
  paper({ id: "R02", ...STEEL_INVOICE }),
  paper({
    id: "R03",
    title: "Invoice",
    kind: "goods",
    supplier: "Sunrise Cement Depot",
    number: "4417",
    date: "2026-11-24",
    total: 8_500_000,
    // "Deliver to" is printed on the invoice and left empty.
    items: [
      { text: "OPC cement, 40 bags", amountMinor: 5_000_000 },
      { text: "SRC cement, 25 bags", amountMinor: 3_500_000 },
    ],
  }),
  paper({
    id: "R04",
    title: "Kiln slip",
    kind: "goods",
    supplier: "Redclay Brick Kiln",
    number: "0586",
    date: "2026-11-23",
    total: 6_400_000,
    // Handwritten "Plot 1", then a dark mark where the next digit would be.
    sites: unsure(["Plot 1"]),
    items: [{ text: "Bricks, 4,000", amountMinor: 6_400_000 }],
    unreadableNotes: ['Site: a dark mark hides what comes after "Plot 1".'],
  }),
  paper({
    id: "R05",
    title: "Delivery slip",
    kind: "goods",
    supplier: "Riverbed Sand and Gravel",
    number: "3312",
    date: "2026-11-23",
    total: 1_875_000,
    sites: clear(["Plot 19"]),
    items: SAND_AND_CRUSH,
  }),
  paper({
    id: "R06",
    title: "Delivery slip",
    kind: "goods",
    supplier: "Riverbed Sand and Gravel",
    number: "3318",
    date: "2026-11-25",
    total: 1_875_000,
    sites: clear(["Plot 14"]),
    items: SAND_AND_CRUSH,
  }),
  paper({
    id: "R07",
    title: "Cash memo",
    kind: "goods",
    supplier: "City Hardware Mart",
    number: "7731",
    date: "2026-11-25",
    total: 354_000,
    paidInCash: true,
    items: [
      { text: "Polythene sheet, 20 m", amountMinor: 120_000 },
      { text: "Wire nails, 5 kg", amountMinor: 140_000 },
      { text: "Cotton gloves, 8 pairs", amountMinor: 48_000 },
      { text: "String, 4 rolls", amountMinor: 46_000 },
    ],
  }),
  paper({
    id: "R08",
    title: "Hire slip",
    kind: "hire",
    supplier: "Mixmaster Equipment Hire",
    number: "2290",
    date: "2026-11-25",
    total: 650_000,
    sites: clear(["Site: Plot 14"]),
    items: [{ text: "Concrete mixer hire, 1 week", amountMinor: 650_000 }],
  }),
  paper({
    id: "R09",
    title: "Pump slip",
    kind: "goods",
    supplier: "Quickfuel Station",
    date: "2026-11-25",
    total: 185_000,
    // A faded thermal slip: the word and the total are clear, the litres and rate are not.
    items: [{ text: "Diesel" }],
    unreadableNotes: ["The litres and the rate are too faded to read."],
  }),
  paper({
    id: "R10",
    title: "Bill",
    kind: "work",
    supplier: "Brightwire Electrical Services",
    number: "114",
    date: "2026-11-26",
    total: 4_730_000,
    paidBefore: 2_000_000,
    balance: 2_730_000,
    sites: clear(["Site: House 2"]),
    items: [
      { text: "Wiring, 38 points", amountMinor: 3_420_000 },
      { text: "Wiring, 2 main switch boxes", amountMinor: 500_000 },
      { text: "Wiring, main cable", amountMinor: 810_000 },
    ],
  }),
  paper({
    id: "R11",
    title: "Bill",
    kind: "work",
    supplier: "Clearflow Plumbing Works",
    number: "58",
    date: "2026-11-24",
    total: 1_980_000,
    sites: clear(["Site: House 1"]),
    items: [
      { text: "Plumbing, 3 bathrooms", amountMinor: 1_650_000 },
      { text: "Plumbing, kitchen sink and geyser connection", amountMinor: 330_000 },
    ],
  }),
  paper({
    id: "R12",
    title: "Invoice",
    kind: "hire",
    supplier: "Skyframe Scaffold Rental",
    number: "SR-271",
    date: "2026-11-02",
    total: 1_200_000,
    sites: clear(["Site: Plot 19"]),
    items: [{ text: "Scaffolding hire, November 2026", amountMinor: 1_200_000 }],
  }),
  paper({
    id: "R13",
    title: "Credit note",
    kind: "money_back",
    supplier: "Sunrise Cement Depot",
    number: "CN-118",
    date: "2026-11-27",
    total: 500_000,
    againstNumber: "4417",
    items: [{ text: "OPC cement returned, 4 bags", amountMinor: 500_000 }],
  }),
  paper({
    id: "R14",
    title: "Labour sheet",
    kind: "work",
    supplier: "Crew contractor",
    date: "2026-11-28",
    total: 3_800_000,
    // The sheet has two headings: one over Monday to Wednesday, one over Thursday to Saturday.
    sites: clear(["House 2", "Plot 14"]),
    items: [
      { text: "Crew labour: mason, 6 days", amountMinor: 1_200_000 },
      { text: "Crew labour: mason, 6 days", amountMinor: 1_200_000 },
      { text: "Crew labour: helper, 6 days", amountMinor: 840_000 },
      { text: "Crew labour: helper, 4 days", amountMinor: 560_000 },
    ],
  }),
];
