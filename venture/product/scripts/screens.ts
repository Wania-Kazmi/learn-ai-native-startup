// Writes src/generated/screens.json from screens/ (docs/screens.md): the week's screen as one page with
// its script and style inside, for Claude and ChatGPT, and the same component as a script and a style for
// our reviewer's page. Run with Node 24 (npm run build:screens) after screens/ changes. A test says when
// it is due.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const product = fileURLToPath(new URL("..", import.meta.url));

async function bundle(entry: string): Promise<string> {
	const { outputFiles } = await build({
		absWorkingDir: product,
		entryPoints: [entry],
		bundle: true,
		write: false,
		format: "esm",
		platform: "browser",
		target: "es2022",
		jsx: "automatic",
		minify: true,
		legalComments: "none",
		define: { "process.env.NODE_ENV": '"production"' },
	});
	const text = outputFiles[0]?.text;
	if (text === undefined) throw new Error(`${entry} gave no script.`);
	return text;
}

export async function buildScreens(): Promise<{ week: string; pageScript: string; style: string }> {
	const [app, page] = await Promise.all([bundle("screens/week/app.tsx"), bundle("screens/week/page.tsx")]);
	const style = readFileSync(join(product, "screens", "week", "style.css"), "utf8");
	// Inside a page, a script ends at the first "</script" and "<!--" changes how it is read.
	const inside = app.replaceAll(/<\/(script)/gi, "<\\/$1").replaceAll("<!--", "<\\!--");
	const week = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Ledger Desk: the week's questions</title>
<style>
:root { color-scheme: light dark; }
body { margin: 0; }
${style}</style>
</head>
<body>
<div id="root"></div>
<script type="module">${inside}</script>
</body>
</html>
`;
	return { week, pageScript: page, style };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
	const built = await buildScreens();
	writeFileSync(join(product, "src", "generated", "screens.json"), `${JSON.stringify(built, null, "\t")}\n`);
	console.log(`Screens written: the week's page is ${Math.round(built.week.length / 1024)} KB, the reviewer's script ${Math.round(built.pageScript.length / 1024)} KB.`);
}
