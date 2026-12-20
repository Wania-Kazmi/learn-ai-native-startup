// A file imported with "?raw" comes in as its text (Vite's raw imports), as the golden questions'
// file does in test/eval-golden.spec.ts.
declare module "*?raw" {
	const text: string;
	export default text;
}
