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
.brand,.site-header nav a,.site-footer a,.btn,.prose-action a{text-decoration-thickness:auto}
.brand,.site-header nav a,.btn{text-decoration:none}
.site-header nav a[aria-current="page"]{text-decoration:underline}
.prose a,.faq-list a,.hero-text a,.lede a,.checked a,p a,li a,.item-list a{text-decoration:underline;text-underline-offset:3px}
button,input,select,textarea{font:inherit;color:var(--text)}
button,input,select{min-height:44px}
button:focus-visible,a:focus-visible,input:focus-visible,select:focus-visible,textarea:focus-visible,summary:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.skip{position:absolute;left:12px;top:-80px;background:var(--accent);color:var(--ink);padding:10px 16px;min-height:44px;z-index:5}
.skip:focus{top:8px}
.site-header{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:12px 24px}
.brand{font-family:var(--heading-font);font-weight:700;color:var(--text);text-decoration:none;letter-spacing:-0.03em}
.site-header nav ul{display:flex;gap:4px;align-items:center;justify-content:flex-end;flex-wrap:wrap;list-style:none;margin:0;padding:0}
.site-header nav a{display:inline-block;padding:10px 12px;color:var(--text);text-decoration:none}
.site-header nav a[aria-current="page"]{color:var(--accent)}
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
.record-row{display:flex;flex-wrap:wrap;gap:10px;align-items:center}
.btn{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:8px 14px;border-radius:999px;border:1px solid var(--line);background:transparent;color:var(--text);text-decoration:none;cursor:pointer}
.btn.primary{background:var(--accent);color:var(--ink);border-color:var(--accent);font-weight:700}
.btn.tonal{border-color:var(--accent);color:var(--accent);font-weight:700}
.btn[aria-pressed="true"]{background:var(--accent);color:var(--ink)}
.btn:disabled{opacity:0.6;cursor:not-allowed}
.feature-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}
.feature-grid article,.plan{background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:16px}
.steps{padding-left:1.2rem}
.controls,.take-row{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px;align-items:end}
.controls label,.take-row label{display:grid;gap:4px;font-size:.82rem;color:var(--muted)}
.controls select,.take-row select{min-height:40px}
.take-note{flex-basis:100%;margin:0;font-size:.82rem;color:var(--muted)}
.faq details{padding:10px 0}
.faq summary{cursor:pointer;font-weight:650}
.plan-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}
.plan .price span{font-family:var(--heading-font);font-size:1.8rem;color:var(--accent)}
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
  .feature-grid,.plan-grid{grid-template-columns:1fr}
  .table-wrap table{min-width:540px}
  .keybed{gap:6px}
  .piano{--black-h:42px}
  .key,.key.wide,.key.narrow{min-width:0;min-height:52px;font-size:0.68rem;padding:3px 0}
  .key.black{min-height:38px;font-size:0.6rem;width:92%;max-width:none}
  .key-name{font-size:0.6rem}
  .key-mark{font-size:0.52rem}
  .site-header{flex-wrap:wrap}
}
@media (max-width:640px){
  .site-header{flex-direction:column;gap:4px;padding:10px 12px}
  .site-header nav ul{flex-wrap:wrap;justify-content:center;gap:2px 10px}
  .site-header nav a{padding:8px 10px;font-size:.9rem}
}
@media (prefers-reduced-motion:reduce){*{animation:none;transition:none}}

/* Feedback: a quiet reading column beside one clearly bounded form. */
.feedback-layout{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(260px,.75fr);gap:32px;align-items:start;max-width:1040px;margin:0 auto}
.feedback-form{display:grid;gap:20px;margin:0;padding:28px;border:1px solid var(--line);border-radius:20px;background:#f4f1e6;color:var(--ink);box-shadow:none}
.feedback-field{display:grid;gap:8px;min-width:0}
.feedback-field>label{font-weight:750;color:var(--ink)}
.feedback-field input,.feedback-field select,.feedback-field textarea{width:100%;min-width:0;box-sizing:border-box;border:2px solid #718477;border-radius:10px;background:#fff;color:var(--ink);padding:12px 14px;font:inherit;line-height:1.4;outline:none;transition:border-color .15s,box-shadow .15s}
.feedback-field input{min-height:48px}
.feedback-field textarea{resize:vertical;min-height:150px}
.feedback-field input:hover,.feedback-field select:hover,.feedback-field textarea:hover{border-color:var(--accent)}
.feedback-field input:focus,.feedback-field select:focus,.feedback-field textarea:focus{border-color:var(--accent);box-shadow:0 0 0 3px rgba(34,100,72,.22)}
.feedback-field input:focus-visible,.feedback-field select:focus-visible,.feedback-field textarea:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.feedback-field small{color:var(--ink);line-height:1.5}
.feedback-submit{justify-self:start;min-height:46px;padding:11px 22px}
.feedback-submit:disabled{cursor:wait;opacity:.65}
.feedback-status{min-height:1.5em;margin:0;padding:12px 14px;border-left:3px solid var(--line);background:#fffdf4;line-height:1.5}
.feedback-status[data-state="success"]{border-left-color:var(--accent);color:var(--accent)}
.feedback-status[data-state="error"]{border-left-color:#a83f38;color:#a83f38}
.feedback-guide{margin-top:0;padding:24px;border-radius:16px;background:#fffdf4;color:var(--ink);border:1px solid var(--line)}
.feedback-guide h2{margin:0 0 16px;font-size:1.25rem}
.feedback-guide a{color:var(--ink)}
.feedback-guide ol{margin:0;padding-left:1.4rem;display:grid;gap:14px}
.feedback-guide li{padding-left:4px;line-height:1.55}
.feedback-privacy{margin:18px 0 0;padding-top:18px;border-top:1px solid var(--line);color:var(--muted);line-height:1.6}
.feedback-actions{display:flex;flex-wrap:wrap;gap:18px;margin-top:24px}
@media(max-width:760px){.feedback-layout{grid-template-columns:1fr;gap:24px}.feedback-form{padding:20px}.feedback-guide{padding:20px}.page-head .lede{max-width:65ch}}
@media(max-width:390px){.feedback-form{padding:16px;border-radius:14px}.feedback-submit{width:100%}.feedback-actions{gap:14px}}

.feedback-page .page-head{max-width:1040px;margin-inline:auto}
.feedback-layout{grid-template-columns:minmax(0,3fr) minmax(260px,2fr);gap:clamp(24px,4vw,64px)}
.feedback-form{background:#f4f1e6;border-top:5px solid #304d41;border-radius:6px;padding:clamp(20px,3vw,40px)}
.feedback-field small{font-size:.77em;color:#41584e;font-weight:500;margin-left:.45em}
.feedback-form .feedback-field :is(input,textarea){background:#fff;border:2px solid #526b5b;border-radius:5px;padding:12px 14px;width:100%;min-height:48px;color:#17271f}
.feedback-field input::placeholder{color:#597061}
.feedback-form .feedback-field :is(input,textarea):focus{outline:3px solid #274f40;outline-offset:3px}
.feedback-guide{background:#f4f2e7;color:#12352c;border:0;border-radius:0;padding:24px;border-top:2px solid #526b5b}
.feedback-guide li+li{margin-top:1em}
.feedback-guide strong{display:block}
@media(max-width:760px){.feedback-layout{grid-template-columns:minmax(0,1fr)}}

.feedback-form{padding:clamp(18px,3vw,36px);border:1px solid #a3aa9e;background:#fffdf5;border-radius:12px;display:grid;gap:14px}
.feedback-form label{display:grid;gap:6px;font-weight:650}.feedback-form input,.feedback-form textarea,.feedback-form select{box-sizing:border-box;width:100%;border:2px solid #556858;background:white;color:#16251a;padding:10px 12px;border-radius:6px;min-height:44px}.feedback-form input[name=name]{background:#f1f6ec;border-inline-start:5px solid #3b6249}.feedback-form :focus-visible{outline:3px solid #356246;outline-offset:2px}.feedback-help{align-self:start;padding-block:24px;border-top:3px solid #536a55}.feedback-help li+li{margin-top:16px}

/* Feedback page polish: one card family, a readable measure, heading rhythm. */
@media (min-width:760px){.feedback-layout{grid-template-columns:minmax(0,1.05fr) minmax(340px,1fr)}}
.feedback-form-card{align-self:start;padding:clamp(20px,3vw,36px);background:#fffdf5;border:1px solid #a3aa9e;border-radius:16px}
.feedback-form{padding:0;border:0;background:none;border-radius:0}
.feedback-kicker{margin:0 0 14px;font-size:.78rem;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#41584e}
.feedback-form-card h2,.feedback-guide h2{margin:22px 0 12px;font-size:1.5rem;color:var(--ink)}
.feedback-form-card .feedback-intro{margin:0 0 20px;color:#41584e;max-width:52ch}
.feedback-guide-mark{margin:0 0 14px;font-size:1.4rem;line-height:1;color:#3b6249}
.feedback-guide{align-self:start;padding:24px;background:#fffdf5;border:1px solid #a3aa9e;border-radius:16px}
.feedback-guide ul{margin:0;padding:0;list-style:none}
.feedback-guide li{padding:12px 0 0;border-top:1px solid #d8d9c8}
.feedback-guide li+li{margin-top:12px}
.feedback-other-route{margin:16px 0 0;color:#41584e}
.feedback-return{max-width:1040px;margin:32px auto 0;padding:24px 28px;border:1px solid var(--line);border-radius:16px;background:#fffdf5;color:var(--ink);display:grid;gap:8px;justify-items:start}
.feedback-return h2{margin:0;font-size:1.3rem;color:var(--ink)}
.feedback-return p{margin:0;color:#41584e}
.feedback-return a{color:#12352c}
@media(max-width:760px){.feedback-return{padding:20px}}
.steps-list li+li{margin-top:14px}
@media (max-width:640px){
  .table-wrap{overflow-x:visible}
  .table-wrap table{min-width:0;width:100%}
  .table-wrap th,.table-wrap td{padding:8px 6px;font-size:.82rem;overflow-wrap:break-word}
}
`;
