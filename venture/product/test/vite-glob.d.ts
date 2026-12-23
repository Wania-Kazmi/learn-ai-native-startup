// import.meta.glob: Vite's way to import every file that matches a pattern, which Vitest provides.
// test/tools.spec.ts reads the source of every tool with it.
interface ImportMeta {
	glob<T = unknown>(pattern: string, options: { query?: string; import?: string; eager: true }): Record<string, T>;
}
