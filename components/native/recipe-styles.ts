export const recipeStyles: string = `
:root{
  --background:#12352C;
  --surface:#1C463C;
  --surface-2:#245447;
  --text:#F4F1E6;
  --muted:#C9D4C4;
  --accent:#E6F15A;
  --ink:#12352C;
  --line:#3D6A5C;
  --heading-font:Syne,sans-serif;
  --font:Figtree,sans-serif;
  --space:8px;
}
html,body{background:var(--background);color:var(--text);font-family:var(--font);font-size:18px;line-height:1.55;margin:0}
h1,h2,h3{font-family:var(--heading-font);font-weight:650;text-wrap:balance;line-height:1.15}
a{color:var(--accent);text-decoration:underline;text-underline-offset:3px}
a:hover{color:#fff}
.brand,.nav a,.site-footer a,.btn,.prose-action a{text-decoration-thickness:auto}
.brand,.nav a,.btn{text-decoration:none}
.nav a[aria-current="page"]{text-decoration:underline}
.prose a,.faq-list a,.hero-text a,.lede a,.checked a,p a,li a,.item-list a{text-decoration:underline;text-underline-offset:3px}
button,input,select,textarea{font:inherit;color:var(--text)}
button,input,select{min-height:44px}
button:focus-visible,a:focus-visible,input:focus-visible,select:focus-visible,textarea:focus-visible,summary:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.skip{position:absolute;left:12px;top:-80px;background:var(--accent);color:var(--ink);padding:10px 16px;min-height:44px;z-index:5}
.skip:focus{top:8px}
.site-header{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:12px 24px}
.brand{font-family:var(--heading-font);font-weight:700;color:var(--text);text-decoration:none;letter-spacing:-0.03em}
.nav{display:flex;gap:16px;align-items:center;justify-content:flex-end;flex-wrap:wrap}
.nav a{color:var(--text);text-decoration:none}
.nav a[aria-current="page"]{color:var(--accent)}
.page{max-width:760px;margin:0 auto;padding:28px 20px 64px;box-sizing:border-box;overflow-x:clip}
.page-wide{max-width:1120px}
.page-head h1{font-size:clamp(2rem,4vw,3.2rem);margin:0 0 8px}
.lede{font-size:1.15rem;color:var(--muted);margin:0 0 20px}
.prose-action{margin:8px 0 16px}
.prose-action a{display:inline-flex;align-items:center;min-height:44px;text-decoration:underline;text-underline-offset:3px}
section{margin:28px 0}
h2{font-size:1.45rem;margin:0 0 8px}
.play-stage{display:grid;gap:16px}
.play-copy p{color:var(--muted)}
.instrument{background:var(--surface);border:1px solid var(--line);border-radius:16px;padding:14px;display:grid;gap:12px}
.instrument-bar{display:flex;flex-wrap:wrap;gap:12px;align-items:end;justify-content:space-between}
.instrument-controls{display:flex;flex-wrap:wrap;gap:10px;align-items:end}
.instrument-controls label,.record-row label{display:grid;gap:4px;font-size:0.85rem;color:var(--muted)}
select,input[type="email"],textarea{background:#062019;border:2px solid #d7eadb;border-radius:8px;padding:8px 10px;color:var(--text)}
.now-playing{margin:0;min-height:1.4em}
.now-playing strong{color:var(--accent)}
.keybed{display:grid;gap:8px}
		.keybed-hint{margin:0}
		.piano{position:relative;width:100%;--whites:7;--black-h:48px;padding-top:calc(var(--black-h) - 12px)}
		.piano-whites{display:flex;gap:3px;align-items:stretch}
		.piano-whites>.key{flex:1 1 0;min-width:0;min-height:72px}
		.piano-blacks{position:absolute;left:0;right:0;top:0;height:var(--black-h);pointer-events:none}
		.black-slot{position:absolute;top:0;width:calc(100% / var(--whites));left:calc((var(--after) - 0.5) * (100% / var(--whites)));display:flex;justify-content:center;pointer-events:none}
		.key.black{pointer-events:auto;width:88%;max-width:64px;min-width:0;min-height:var(--black-h);height:auto;background:#0e241e;border-color:#0e241e;color:#f4efe4;padding:2px 0 3px;border-radius:0 0 7px 7px;box-shadow:0 3px 0 rgba(8,16,12,0.35);z-index:2;font-size:0.7rem;justify-content:flex-end}
		.melody-octaves{display:grid;gap:8px}
		.key{position:relative;border:1px solid var(--line);border-radius:10px;background:var(--surface-2);color:var(--text);cursor:pointer;padding:6px 2px 6px;display:inline-flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:1px;min-width:36px;min-height:52px;box-sizing:border-box;font:inherit;line-height:1.05;overflow:visible}
		.key.wide{font-weight:650}
		.key.narrow{min-height:64px;background:#17382f}
		.key.narrow.black{background:#0e241e}
		.key-name{display:block;max-width:100%;text-align:center;line-height:1.05;white-space:nowrap}
		.key-mark{display:block;font-size:0.62rem;font-weight:650;letter-spacing:0;opacity:0.85;line-height:1}
		.key[aria-pressed="true"]{background:var(--accent);color:var(--ink);border-color:var(--accent)}
		.key.black[aria-pressed="true"]{background:var(--accent);color:var(--ink)}
.hero-ctas{display:flex;flex-wrap:wrap;gap:10px;margin:12px 0}
.hint{margin:0;color:var(--muted);font-size:0.9rem}
.record-row{display:flex;flex-wrap:wrap;gap:10px;align-items:center}
.btn{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:8px 14px;border-radius:999px;border:1px solid var(--line);background:transparent;color:var(--text);text-decoration:none;cursor:pointer}
.btn.primary{background:var(--accent);color:var(--ink);border-color:var(--accent);font-weight:700}
.btn[aria-pressed="true"]{background:var(--accent);color:var(--ink)}
.btn:disabled{opacity:0.6;cursor:not-allowed}
.feature-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}
.feature-grid article,.plan{background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:16px}
.steps{padding-left:1.2rem}
.controls,.take-row{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px;align-items:end}
.controls label,.take-row label{display:grid;gap:4px;font-size:.82rem;color:var(--muted)}
.controls select,.take-row select{min-height:40px}
.faq details{padding:10px 0}
.faq summary{cursor:pointer;font-weight:650}
.plan-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}
.plan .price span{font-family:var(--heading-font);font-size:1.8rem;color:var(--accent)}
.plan.recommended{outline:2px solid var(--accent)}
.mark{color:var(--accent);font-size:0.8rem;letter-spacing:0.04em;text-transform:uppercase;margin:0}
.table-wrap{display:block;width:100%;max-width:100%;overflow-x:clip;box-sizing:border-box}
table{width:100%;max-width:100%;border-collapse:collapse;table-layout:fixed}
th,td{text-align:left;padding:8px;border-bottom:1px solid var(--line);overflow-wrap:anywhere;word-break:break-word;max-width:100%;vertical-align:top}
form[data-shipsite-contact]{display:grid;gap:8px;max-width:36rem}
textarea{min-height:140px}
.hp{position:absolute;left:-9999px;height:1px;width:1px;overflow:hidden}
.site-footer{padding:28px 24px 40px;display:flex;flex-wrap:wrap;gap:12px 20px;justify-content:space-between;color:var(--muted);background:#0e2a23}
	.license-credit{flex-basis:100%;margin:8px 0 0;font-size:0.85rem}
.site-footer nav{display:flex;flex-wrap:wrap;gap:12px 16px}
.site-footer a{color:var(--muted);text-decoration:none}
@media (max-width:800px){
  .feature-grid,.plan-grid{grid-template-columns:1fr}
  .keybed{gap:6px}
  .piano{--black-h:42px}
  .key,.key.wide,.key.narrow{min-width:0;min-height:52px;font-size:0.68rem;padding:3px 0}
  .key.black{min-height:0;font-size:0.6rem;width:92%;max-width:none}
  .key-name{font-size:0.6rem}
  .key-mark{font-size:0.52rem}
  .site-header{flex-wrap:wrap}
}
@media (prefers-reduced-motion:reduce){*{animation:none;transition:none}}
`;
