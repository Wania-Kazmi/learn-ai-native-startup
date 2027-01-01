// The HTML of Ledger Desk's four pages (spec.md, sections 13.5, 13.6 and 14): the builder's, our
// reviewer's, and step 21's two below. My co-founder's draft of 28 December 2026. Each is the same file for everyone, signed in or not: it holds no data, and no script
// or style of its own, only links to Ledger Desk's own files (src/pages/pages.ts).

function page(title: string, script: string, who: boolean, style = ""): string {
	return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<meta name="color-scheme" content="light">
<title>${title}</title>
<link rel="stylesheet" href="/app/style.css">
${style === "" ? "" : `<link rel="stylesheet" href="${style}">\n`}<script type="module" src="${script}"></script>
</head>
<body>
<div class="shell">
<header class="bar">
<span class="bar__brand">Ledger Desk</span>
${who ? '<div class="bar__who" id="who"></div>' : ""}
</header>
<main class="page" id="main" tabindex="-1">
<p class="quiet">Opening the page…</p>
</main>
<footer class="foot">Ledger Desk reads and checks. It posts nothing to your books and pays nobody.</footer>
</div>
<noscript><p class="page">This page needs JavaScript to sign you in.</p></noscript>
</body>
</html>
`;
}

// The builder's page: sign in, open a week, answer Ledger Desk's questions, send a receipt photo.
export const APP_HTML = page("Ledger Desk", "/app/app.js", true);

// Our reviewer's page, behind the approval link: sign in, then approve or reject the week.
export const REVIEW_HTML = page("Ledger Desk: decide a week", "/app/review.js", false, "/app/week-screen.css");

// From step 21 (spec.md, section 14): the page that asks whether an AI app may connect, and the page a
// receipt link opens.
export const CONNECT_HTML = page("Ledger Desk: connect an AI app", "/app/connect.js", false);
export const RECEIPT_HTML = page("Ledger Desk: send a receipt", "/app/receipt.js", false);
