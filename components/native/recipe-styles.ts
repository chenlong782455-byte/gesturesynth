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
  --space-section:32px;
}
html,body{background:var(--background);color:var(--text);font-family:var(--font);font-size:18px;line-height:1.55;margin:0}
/* Body line height lives once, here. 1.55 clears the 1.4 floor for Latin and the 1.5 floor for CJK. */
body :where(p, li, dd, figcaption, .plan-note, .results-proof, .offer-terms){line-height:1.55}
main > section + section,
main > .page-head + section,
main > header + section{margin-top:var(--space-section)}
main > section,main > .page-head,main > header.page-head{margin-bottom:0;padding-block:0;min-height:0}
h1,h2,h3{font-family:var(--heading-font);font-weight:650;text-wrap:balance;line-height:1.15}
a{color:var(--accent);text-decoration:underline;text-underline-offset:3px}
a:hover{color:#fff}
a.btn.primary,a.btn.primary:hover,a.ss-primary,a.ss-primary:hover{color:var(--ink)}
.brand,.site-header nav a,.site-footer a,.btn,.prose-action a{text-decoration-thickness:auto}
.brand,.site-header nav a,.btn{text-decoration:none}
.site-header nav a[aria-current="page"]{text-decoration:underline}
.prose a,.faq-list a,.hero-text a,.lede a,.checked a,p a,li a,.item-list a{text-decoration:underline;text-underline-offset:3px}
button,input,select,textarea{font:inherit;color:var(--text)}
button,input,select{min-height:44px}
button,a,summary,[role="button"]{cursor:pointer}
button.text-link{display:inline-flex;align-items:center;background:none;border:0;color:var(--accent);font:inherit;text-decoration:underline;text-underline-offset:3px;padding:2px 0;min-height:44px;min-width:44px;cursor:pointer}
button:focus-visible,a:focus-visible,input:focus-visible,select:focus-visible,textarea:focus-visible,summary:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.skip{position:absolute;left:12px;top:-80px;background:var(--accent);color:var(--ink);padding:10px 16px;min-height:44px;z-index:5}
.skip:focus{top:8px}
.site-header{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 12px;flex-wrap:nowrap;min-height:44px}
.brand{display:inline-flex;align-items:center;gap:6px;font-family:var(--heading-font);font-weight:700;color:var(--text);text-decoration:none;letter-spacing:-0.03em;white-space:nowrap;flex:0 1 auto;min-width:0;max-width:42%;overflow:hidden;text-overflow:ellipsis}
	.brand-logo{width:22px;height:22px;flex:0 0 auto}
	.header-sign-in{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;white-space:nowrap;flex:0 0 auto;min-height:44px;padding:8px 12px;font-size:.82rem;font-weight:650;line-height:1.2;color:var(--ink);background:var(--accent);border-radius:8px;text-decoration:none;position:relative;z-index:2;max-width:58vw}
.header-sign-in:hover,.header-sign-in:focus-visible{color:var(--ink);background:#fff}
.site-header nav{min-width:0;flex:1 1 auto;overflow-x:auto;overflow-y:hidden}
.site-header nav ul{display:flex;gap:0;align-items:center;justify-content:flex-end;flex-wrap:nowrap;list-style:none;margin:0;padding:0}
.site-header nav a{display:inline-flex;align-items:center;box-sizing:border-box;min-height:44px;padding:8px 8px;color:var(--text);text-decoration:none;white-space:nowrap;font-size:.85rem}
.site-header nav a[aria-current="page"]{color:var(--accent)}
.page{max-width:760px;margin:0 auto;padding:0 20px 64px;box-sizing:border-box;min-width:0}
.home-native{max-width:1120px;margin:0 auto;padding:0 20px 64px;box-sizing:border-box;min-width:0}
		.page > *{min-width:0;max-width:100%}
.home-native .page{display:block;max-width:760px;margin:0 auto;padding:0}
/* Home sections sit inside .home-native, so the kit's main > .ss-section
   aside pair never matches them. Use the same placement the kit uses:
   prose beside its aside, or an 80ch column centred when nothing sits beside it. */
.home-native > .ss-section{max-width:none;margin-inline:0;padding-left:0;padding-right:0}
.home-native > .ss-section .ss-container{grid-column:feature;inline-size:auto;margin-inline:0;max-inline-size:none}
.home-native > .ss-section .ss-body:not([data-aside]) > .ss-flow{max-inline-size:48ch;margin-inline:auto}
.ss-section .ss-body > .ss-flow,.ss-section .ss-body > .ss-flow > p,.ss-section .ss-body > .ss-flow > .ss-set,.ss-section .ss-body > .ss-flow > .ss-set p,.ss-section .ss-body > .ss-flow > .ss-set li{max-inline-size:48ch;max-width:48ch;box-sizing:border-box}
.home-native > section > p,
.home-native > section .prose,
.home-native > section .prose p,
.home-native > section .lede,
.home-native > section .lede p,
.home-native .home-section p,
.home-native .home-section .prose,
.home-native .home-section .prose p,
.home-native .home-hero-copy,
.home-native .home-hero-copy p,
.home-native .item-list,
.home-native .item-list li,
.home-native .steps-list,
.home-native .steps-list li{display:block;width:auto;max-width:48ch;min-width:0;box-sizing:border-box;overflow-wrap:break-word;white-space:normal}
.page-wide{max-width:1120px}
.page-wide > section > p,.page-wide .prose p,.page-wide .faq-list p,.page-wide .lede,.page-wide .lede p{max-width:48ch;width:auto;box-sizing:border-box}
.pricing-page .prose p,.pricing-page .lede,.pricing-page .lede p,.pricing-page .faq-list p,.pricing-page section > p,.pricing-page .results-proof{display:block;width:auto;max-width:48ch;min-width:0;box-sizing:border-box}
.pricing-page .plan-note,.pricing-page .plan p{display:block;width:auto;max-width:48ch;min-width:0;box-sizing:border-box;overflow-wrap:anywhere;white-space:normal}
		.pricing-page .offer-terms{display:block;width:auto;max-width:48ch;min-width:0;box-sizing:border-box;overflow-wrap:anywhere;white-space:normal;margin:12px 0}
	.pricing-page .plan-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;justify-content:stretch;max-width:none;min-width:0;width:100%}
	.pricing-page .plan{max-width:none;min-width:0;overflow:visible}
.page-head{margin:0;padding:0;min-height:0}
.page-head h1{font-size:clamp(2rem,4vw,3.2rem);margin:0 0 8px}
/* Home hero: the display step of the type scale, not body size. The hero is a
   single column above the instrument, so the title and its copy share the
   reading measure of 45–75 characters. */
.home-native .home-hero{display:block;margin:0 0 16px}
.home-hero h1,.home-native .home-hero h1,.home-native .page-head h1{font-size:var(--text-display);line-height:1.1;margin:0 0 8px;max-width:22ch}
.home-native .home-hero .home-hero-copy{max-width:48ch}
.home-native .home-hero .home-hero-copy p{max-width:48ch;width:auto}
.pricing-page{padding-top:0;padding-bottom:32px}
.pricing-page .page-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:0}
.pricing-page .page-head h1{font-size:1.55rem;line-height:1.1;margin:0;flex:1 1 auto}
.pricing-page .page-head .lede{display:none}
.pricing-page .ss-plan-periods{display:flex;flex:0 0 auto;gap:8px;margin:0}
.pricing-page .ss-plan-periods label{display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:6px 12px;border:1px solid var(--line);border-radius:999px;font-size:.9rem;cursor:pointer}
.pricing-page .ss-plan-periods label:has(input:checked){background:var(--accent);color:var(--ink);border-color:var(--accent)}
.pricing-page .ss-plan-periods input{width:16px;height:16px;min-height:0;margin:0}
.pricing-page #plans{margin-top:12px}
/* Paragraph gap from the spacing scale (0.75em, above the 0.5em floor). Margin on
   the following block, so a later margin:0 cannot collapse this pair to 0. */
.pricing-page .offer-terms,
	.pricing-page .results-proof,
	.pricing-page > p,
	.pricing-page > section > p,
	.pricing-page .faq-list p{display:block;width:min(100%,48ch);max-width:48ch;margin-block:0 0.75em;box-sizing:border-box}
.pricing-page .offer-terms + *,
.pricing-page .results-proof + *,
.pricing-page > p + *{display:block;margin-block-start:0.75em}
.pricing-page > p:last-child{margin-block-end:0}
.pricing-page .plan-grid{gap:16px;margin:0}
.pricing-page .plan{padding:14px 16px 16px}
.pricing-page .section-media{display:none}
.pricing-page .plan h3{margin:0;font-size:1.2rem;line-height:1.15}
.pricing-page .plan .price{margin:4px 0 0;line-height:1.1;font-size:1rem}
.pricing-page .plan .price span{font-size:2rem;line-height:1}
.pricing-page .plan ul{margin:8px 0 10px;padding-left:1.15rem;font-size:1rem}
.pricing-page .plan li{margin:0}
.pricing-page .plan .plan-note{margin:4px 0 0;font-size:1rem;line-height:1.55}
.pricing-page .plan .mark{margin:0 0 4px;font-size:.78rem;line-height:1.2}
.pricing-page .plan .btn,.pricing-page .plan .btn.primary{min-height:44px;padding:8px 14px;font-size:.95rem}
.visually-hidden{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
.lede{font-size:1.15rem;color:var(--muted);margin:0}
main.page > .page-head + section,main.page > section + section,.home-native > section + section,.page > section + section{margin-top:var(--space-section)}
.prose p,.lede p,.play-copy p,.home-section p,.home-section .prose,.home-section .prose p,section > p,p.offer-terms,.item-list,.item-list li,.license-credit{max-width:65ch}
.prose p + p,.prose .prose-action + p,.lede p + p,.play-copy p + p,.home-section p + p,section > p + p{margin-top:0.75em}
.prose-action{margin:8px 0 16px}
.prose-action a{display:inline-flex;align-items:center;min-height:44px;text-decoration:underline;text-underline-offset:3px}
section{margin:0;padding-block:0;min-height:0}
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
		.key.black{pointer-events:auto;width:88%;max-width:64px;min-width:0;min-height:var(--black-h);height:auto;background:#0e241e;border-color:#0e241e;color:#f4efe4;padding:2px 0 3px;border-radius:0 0 7px 7px;z-index:2;font-size:0.7rem;justify-content:flex-end}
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
.record-row,.instrument-actions{display:flex;flex-wrap:wrap;gap:10px;align-items:center}
.instrument-actions .btn[data-action="export-take"]{min-height:44px}
.btn{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:8px 14px;border-radius:999px;border:1px solid var(--line);background:transparent;color:var(--text);text-decoration:none;cursor:pointer}
.btn.primary,.ss-primary{background:var(--accent);color:var(--ink);border-color:var(--accent);font-weight:700}
.btn.tonal{border-color:var(--accent);color:var(--accent);font-weight:700}
.btn[aria-pressed="true"]{background:var(--accent);color:var(--ink)}
.btn:disabled{opacity:0.6;cursor:not-allowed}
.feature-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}
.feature-grid article,.plan{background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:16px}
.steps{padding-left:1.2rem}
.controls{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px;align-items:end}
	.controls label,.take-row label{display:grid;gap:4px;font-size:.82rem;color:var(--muted)}
	.controls select,.take-row select{min-height:40px}
	.take-row{display:flex;flex-direction:column;align-items:stretch;gap:12px;width:100%;box-sizing:border-box;padding:16px;background:var(--surface-2);border:1px solid var(--line);border-radius:14px}
				.take-row .btn.tonal{align-self:stretch;min-height:44px}
			.take-row [data-tool-output],.take-row .take-note{max-width:48ch;margin:0}
		.take-note{margin:0;font-size:.82rem;color:var(--muted)}
.home-close{display:grid;gap:12px;margin:0;padding:0;min-height:0;border-top:0}
	.home-close p{margin:0 0 0.75em;max-width:48ch}
	.home-close .btn{justify-self:start;min-width:160px}
	.faq details{padding:10px 0}
.faq summary{cursor:pointer;font-weight:650}
.plan-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;max-width:none;justify-content:stretch;margin-inline:0}
.plan .price span{font-family:var(--heading-font);font-size:32px;color:var(--accent)}
.plan .price-aside{display:inline;margin-left:10px;font-size:0.95rem;font-weight:650;color:var(--text);letter-spacing:0;text-transform:none;vertical-align:middle}
.plan.recommended{outline:2px solid var(--accent)}
.mark{color:var(--accent);font-size:0.8rem;letter-spacing:0.04em;text-transform:uppercase;margin:0}
.table-wrap{display:block;width:100%;max-width:100%;overflow-x:auto;box-sizing:border-box}
table{width:100%;max-width:100%;border-collapse:collapse;table-layout:fixed}
th,td{text-align:left;padding:8px;border-bottom:1px solid var(--line);overflow-wrap:anywhere;word-break:break-word;max-width:100%;vertical-align:top}
form[data-shipsite-contact]{display:grid;gap:8px;max-width:36rem}
textarea{min-height:140px}
.hp{position:absolute;left:-9999px;height:1px;width:1px;overflow:hidden}
.site-footer{padding:28px 24px 40px;display:flex;flex-wrap:wrap;gap:12px 20px;justify-content:space-between;color:var(--muted);background:#0e2a23}
	.license-credit{flex-basis:100%;margin:8px 0 0;font-size:0.85rem;max-width:110ch}
.site-footer nav{display:flex;flex-wrap:wrap;gap:12px 16px}
.site-footer nav ul{display:flex;flex-wrap:wrap;gap:6px 16px;list-style:none;margin:0;padding:0}
.site-footer nav a{display:inline-block;padding:4px 0}
.site-footer a{color:var(--muted);text-decoration:none}
@media (max-width:800px){
					  .feature-grid{grid-template-columns:1fr}
					  .plan-grid,.pricing-page .plan-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
					  .pricing-page .plan p,.pricing-page .prose p,.pricing-page .lede p{width:auto;max-width:100%;min-width:0}
  .instrument-actions .btn{min-width:0}
  .table-wrap table{min-width:540px}
  .keybed{gap:6px}
  .piano{--black-h:42px}
  .key,.key.wide,.key.narrow{min-width:0;min-height:52px;font-size:0.68rem;padding:3px 0}
  .key.black{min-height:38px;font-size:0.6rem;width:92%;max-width:none}
  .key-name{font-size:0.6rem}
  .key-mark{font-size:0.52rem}
  .site-header{flex-wrap:nowrap}
	}
@media (max-width:640px){
  .site-header{flex-direction:row;flex-wrap:nowrap;align-items:center;gap:8px;padding:6px 12px}
  .site-header nav{flex:1 1 auto;min-width:0;overflow-x:auto}
  .site-header nav ul{flex-wrap:nowrap;justify-content:flex-start;gap:0}
  .site-header nav a{padding:6px 8px;font-size:.82rem;white-space:nowrap}
  .home-native{padding:0 12px}
  .home-native .home-hero{padding:0;gap:4px;margin:0}
  .home-native .home-hero h1{font-size:var(--text-display, var(--step-3, 1.6rem));margin:0;line-height:1.05}
  .home-native .home-hero .eyebrow{display:none}
  .home-native .home-hero .home-hero-copy p{font-size:.85rem;line-height:1.2;margin:2px 0 0}
  .home-native .home-hero .hero-ctas,.home-native .home-hero .checked{display:none}
  .home-native .play-stage{order:1}
  .home-native .home-hero-copy{order:0}
  .home-native .instrument{padding:6px;gap:6px;margin:0}
  .home-native .instrument-head{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:0}
  .home-native .instrument-head h2{font-size:.95rem;margin:0}
  .home-native .instrument-head .hint{display:none}
  .home-native .instrument-start{min-height:40px;padding:6px 12px}
}
@media (prefers-reduced-motion:reduce){*{animation:none;transition:none}}

/* Feedback: two matching cards on one shared line — the form and its quiet
   green guide panel — closed by one quiet band in the same card language.
   Guide items sit as tidy rows separated by one hairline rule; every column
   keeps a 45–75 character measure. The page-head and the return band share
   the cards' text inset, so every block on the page reads from one edge; at
   desktop widths the painted band's border-box itself sits on that shared
   edge, so its box and every block's text start on one line. */
.feedback-page .page-head{max-width:1080px;margin-inline:auto;padding-inline:calc(clamp(22px,3vw,36px) + 1px)}
.feedback-layout{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,0.9fr);gap:clamp(24px,4vw,56px);align-items:stretch;max-width:1080px;margin:0 auto}
.feedback-form-card{display:flex;flex-direction:column;padding:clamp(22px,3vw,36px);background:var(--surface-2);border:1px solid var(--line);border-radius:18px}
form.feedback-form{display:grid;gap:18px;margin:0;max-width:none}
.feedback-form-card h2{margin:0;font-size:1.5rem;color:var(--text)}
.feedback-form-card .feedback-intro{margin:8px 0 20px;color:var(--muted);max-width:60ch}
.feedback-field{display:grid;gap:7px;min-width:0}
.feedback-field>label{font-weight:700;color:var(--text)}
.feedback-field>label small{font-size:.76em;font-weight:600;color:var(--muted);margin-left:.45em}
.feedback-field>small{font-size:.85em;color:var(--muted);line-height:1.5}
.feedback-field :is(input,textarea){width:100%;min-width:0;box-sizing:border-box;background:#fff;border:2px solid #d7eadb;border-radius:6px;padding:12px 14px;min-height:48px;color:#17271f;font:inherit;line-height:1.45}
	.feedback-field textarea{resize:vertical;min-height:150px}
	.feedback-field :is(input,textarea)::placeholder{color:#597061}
	.feedback-field :is(input,textarea):focus-visible{outline:3px solid #356246;outline-offset:2px}
.feedback-field #feedback-name{background-color:#fff4bf;border-color:#c98512;border-left-color:#c98512;border-left-width:8px;padding-left:8px}
.feedback-field #feedback-name:focus-visible{outline:3px solid #c98512;outline-offset:2px}
.feedback-field #feedback-name:focus-visible:placeholder-shown{background-color:#fff4bf;border-color:#c98512;border-left-color:#c98512;border-left-width:8px;outline:3px solid #c98512;outline-offset:2px}
.feedback-submit{justify-self:start;min-height:48px;padding:12px 26px}
.feedback-submit:disabled{cursor:wait;opacity:.65}
.feedback-submit-row{display:flex;flex-wrap:wrap;align-items:center;gap:12px 18px}
.form-status{margin:0;color:var(--muted);line-height:1.5;max-width:44ch}
.form-status.is-sent{color:var(--accent);font-weight:650}
.feedback-guide{display:flex;flex-direction:column;padding:clamp(22px,3vw,36px);background:var(--surface-2);border:1px solid var(--line);color:var(--muted);border-radius:18px}
.feedback-guide h2{margin:0;font-size:1.35rem;color:var(--text)}
.feedback-guide p{margin:14px 0 0;color:var(--muted);max-width:60ch}
.feedback-guide ul{margin:16px 0 0;padding:0;list-style:none;display:grid;gap:.5em;flex:0 0 auto}
.feedback-guide li{line-height:1.45;color:var(--muted);padding:0;max-width:52ch}
.feedback-guide li+li{border-top:0;margin-top:0}
.feedback-guide li strong{display:block;color:var(--text);margin-bottom:2px}
.feedback-guide li span{display:block;max-width:60ch}
.feedback-other-route{margin:auto 0 0;padding-top:16px;border-top:1px solid var(--line);color:var(--muted)}
.feedback-return{max-width:1080px;margin:44px auto 0;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:14px 28px;padding:24px clamp(22px,3vw,36px);background:var(--surface);border:1px solid var(--line);border-radius:18px;box-sizing:border-box}
.feedback-return-copy{display:grid;gap:6px}
.feedback-return h2{margin:0;font-size:1.3rem;color:var(--text)}
.feedback-return p{margin:0 0 0.75em;color:var(--muted);max-width:60ch}
.feedback-return .btn.tonal{border-color:var(--accent);color:var(--accent);font-weight:700}
/* A painted block is read at its border-box, so inset the band's box onto the
   shared text edge at desktop widths (the same inset the cards' text keeps).
   On phones the band stays on the page edge and its text keeps the inset. */
@media(min-width:761px){.feedback-page .feedback-return{margin-inline:calc(clamp(22px,3vw,36px) + 1px)}}
@media(max-width:760px){.feedback-layout{grid-template-columns:minmax(0,1fr);gap:28px}.feedback-return{margin-top:32px;padding:20px clamp(22px,3vw,36px)}}
@media(max-width:390px){.feedback-form-card{padding:18px;border-radius:14px}.feedback-guide{padding:18px;border-radius:14px}.feedback-submit{width:100%}.feedback-return{padding:20px 18px}.feedback-page .page-head{padding-inline:19px}}
.steps-list li+li{margin-top:14px}
.steps-scan{display:grid;grid-template-columns:1fr 1fr;gap:14px 28px;list-style:none;padding:0;margin:0}
.steps-scan li+li{margin-top:0}
.steps-scan li{padding:12px 14px;border:1px solid var(--line);background:var(--paper-2)}
.steps-scan .step-title{display:block}
.item-list{display:grid;gap:.5em;grid-template-columns:minmax(0,1fr);margin:0;padding:0;list-style:none;max-width:48ch;width:min(100%,48ch)}
.item-list li{margin:0 0 0.75em;line-height:1.5;padding:10px 12px 10px;border:1px solid var(--line);border-radius:var(--radius);background:var(--surface);max-width:48ch;box-sizing:border-box}
.key-map,.hand-map,.stay-map{margin:var(--space) 0 0;max-width:420px}
.key-map svg,.hand-map svg,.stay-map svg{width:100%;height:auto;display:block}
.key-map rect,.hand-map circle,.stay-map rect{fill:var(--surface);stroke:var(--line);stroke-width:2}
.key-map text,.hand-map text,.stay-map text{fill:var(--text);font-size:13px;text-anchor:middle;font-family:inherit}
.key-map figcaption,.hand-map figcaption,.stay-map figcaption{margin-top:6px;color:var(--muted);font-size:.9rem}
.home-under-tool{margin:8px 0 0;color:var(--muted);font-size:.95rem;line-height:1.45}
.home-hero-copy,.home-hero-copy .prose,.home-hero-copy p{max-width:48ch}
.home-hero-copy p,.home-native .prose p,.page .prose p{max-width:48ch}
.home-native .prose p,.page .prose p,.home-hero-copy p,.lede p{margin:0 0 0.75em;max-width:48ch}
/* Home sections sit in a full-width column. Cap every reading paragraph,
   including the camera note, so a line stays inside 45–75 characters. */
.home-native .home-section,
.home-native .home-section p,
.home-native .home-section .prose,
.home-native .home-section .prose p,
.home-native .home-section .item-list,
.home-native .home-section .item-list li,
.home-native .item-list li,
.home-native .home-hero .home-hero-copy,
.home-native .home-hero .home-hero-copy p{max-width:48ch}
.license-credit{max-width:48ch;width:min(100%,48ch)}
.home-native .ss-section{max-width:none;width:100%;margin-inline:0}
.home-native .ss-section .ss-container{max-width:none;width:100%}
.home-native .prose p + p,.page .prose p + p,.home-hero-copy p + p,.lede p + p{margin-top:0.75em}
.steps-list li + li{margin-top:0.75em}
.section-media{margin:var(--space-section) 0 0;max-width:52ch}
.section-media img{display:block;width:100%;height:auto;border-radius:12px}
.section-media figcaption{margin-top:8px;color:var(--muted);font-size:.9rem;max-width:52ch}
.section-media-quiet{max-width:280px}
.item-list li strong{display:block;margin:0 0 2px}
.item-list li+li{margin-top:0}
.steps-scan{display:grid;grid-template-columns:repeat(2,minmax(28rem,1fr));gap:var(--space);margin:var(--space) 0;max-width:none}
.steps-scan li{margin:0;padding:10px 12px;border:1px solid var(--line);border-radius:var(--radius)}
.steps-scan li+li{margin-top:0}
.path-map{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:var(--space);margin:0 0 var(--space);padding:0}
.path-map div{display:grid;gap:4px;padding:12px;border:1px solid var(--line);border-radius:var(--radius);background:var(--surface)}
.path-map span{color:var(--muted);font-size:.92rem;line-height:1.4}
button,a,[role="button"]{cursor:pointer}
button.text-link{background:none;border:0;color:var(--muted);font:inherit;text-decoration:underline;text-underline-offset:3px;padding:2px 0;min-height:44px;cursor:pointer}
@media (min-width:801px){
  .pricing-page .plan-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
}
@media (max-width:640px){
  .controls > button.text-link{min-height:44px;padding:10px 16px;font-weight:650}
  .feature-grid{grid-template-columns:minmax(0,1fr)}
  .pricing-page .plan-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
  /* On a narrow screen the column name sits above its value, so a two-word
     header such as "This instrument" is not squeezed onto two lines. */
  .table-wrap{overflow-x:visible}
  .table-wrap table,.table-wrap thead,.table-wrap tbody,.table-wrap tr,.table-wrap th,.table-wrap td{display:block;width:100%;min-width:0;max-width:100%}
  .table-wrap thead{display:none}
  .table-wrap tr{padding:8px 0;border-bottom:1px solid var(--line)}
  .table-wrap th,.table-wrap td{padding:2px 0;font-size:.82rem;overflow-wrap:break-word;border-bottom:0;white-space:normal}
  .table-wrap th[scope="row"]{font-weight:650;padding-top:4px}
  .table-wrap td[data-term]::before{content:attr(data-term);display:block;font-weight:650;color:var(--muted);margin-bottom:2px}
}
`;
