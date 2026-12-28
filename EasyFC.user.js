// ==UserScript==
// @name         EasyFC
// @namespace    easyfc
// @version      1.10.0
// @description  Fill SBCs with your club and Concepts. You buy and submit yourself.
// @match        https://www.ea.com/ea-sports-fc/ultimate-team/web-app*
// @match        https://www.ea.com/*/ea-sports-fc/ultimate-team/web-app*
// @match        https://easyfc.byjoris.de/*
// @match        https://jarogoated.github.io/easyfc/*
// @icon         data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA1MTIgNTEyIj48cmVjdCB3aWR0aD0iNTEyIiBoZWlnaHQ9IjUxMiIgcng9IjExMiIgZmlsbD0iIzEyMTYxYyIvPjxnIGZpbGw9IiNmZmM2MmYiIHN0cm9rZT0iI2ZmYzYyZiIgc3Ryb2tlLXdpZHRoPSIxNCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoMzAgMCkgc2tld1goLTYuNykiPjxwYXRoIGQ9Ik04MCAxMzBIMjIyVjE4NkgxNDBWMjI4SDI2OEwyMzEgMjg0SDE0MFYzMjZIMjAyVjM4Mkg4MFoiLz48cGF0aCBkPSJNMjU4IDEzMEg0MzJWMTg0TDMzOCAzMjZINDMyVjM4MkgyMzhWMzI4TDMzMiAxODZIMjU4WiIvPjwvZz48L3N2Zz4=
// @run-at       document-end
// @inject-into  page
// @updateURL    https://jarogoated.github.io/easyfc/EasyFC.user.js
// @downloadURL  https://jarogoated.github.io/easyfc/EasyFC.user.js
// @grant        none
// @noframes
// ==/UserScript==
(() => {
'use strict';
// On its own website EasyFC only says which version is installed, so that the update note can go away.
if (['easyfc.byjoris.de', 'jarogoated.github.io'].includes(location.hostname)) {
  document.documentElement.dataset.easyfc = '1.10.0';
  document.dispatchEvent(new Event('easyfc'));
  return;
}
if (window !== window.top || window.__easyFC) return;
// Browser storage with the few functions the extension uses. Everything stays on this phone.
const store = (() => {
  const listeners = [];
  const open = new Promise((done, fail) => {
    const ask = indexedDB.open('easyfc', 1);
    ask.onupgradeneeded = () => ask.result.createObjectStore('data');
    ask.onsuccess = () => done(ask.result);
    ask.onerror = () => fail(ask.error);
  });
  open.catch(() => {});
  const run = async (mode, work) => {
    const db = await open;
    return new Promise((done, fail) => {
      const t = db.transaction('data', mode), result = work(t.objectStore('data'));
      t.oncomplete = () => done(result);
      t.onerror = t.onabort = () => fail(t.error);
    });
  };
  const get = async keys => {
    const all = {};
    await run('readonly', s => { s.openCursor().onsuccess = e => { const c = e.target.result; if (c) { all[c.key] = c.value; c.continue(); } }; });
    if (keys == null) return all;
    return Object.fromEntries([keys].flat().filter(k => k in all).map(k => [k, all[k]]));
  };
  const tell = changes => { for (const f of listeners) setTimeout(() => { try { f(structuredClone(changes), 'local'); } catch {} }); };
  const onChanged = {addListener: f => { listeners.push(f); }};
  const local = {
    get, onChanged,
    async set(values) { await run('readwrite', s => { for (const [k, v] of Object.entries(values)) s.put(v, k); }); tell(Object.fromEntries(Object.entries(values).map(([k, v]) => [k, {newValue: v}]))); },
    async remove(keys) { keys = [keys].flat(); await run('readwrite', s => { for (const k of keys) s.delete(k); }); tell(Object.fromEntries(keys.map(k => [k, {}]))); }
  };
  return {local, onChanged};
})();
const chrome = window.__easyFC = {storage: store, runtime: {getURL: f => location.origin + '/' + f}};
const PAGE = "<!doctype html>\n<html lang=\"en\">\n<head>\n  <meta charset=\"utf-8\">\n  <meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">\n  <title>EasyFC · SBC-Planer</title>\n  <style>:root {\n  color-scheme: dark;\n  --bg: var(--efc-1,#151d29);\n  --tile: var(--efc-4,#202c3d);\n  --line: rgba(222,222,216,.15);\n  --text: #fcfcfc;\n  --muted: #b9bdbd;\n  --green: var(--efc-8,#ffc62f);\n  font: 14px/1.45 UltimateTeam,\"Segoe UI\", system-ui, sans-serif;\n  background: #090c10;\n  color: var(--text);\n  font-variant-numeric: tabular-nums;\n}\n* { box-sizing: border-box }\n[hidden], :empty:is(#notice,#report) { display:none !important }\nbody { margin:0 }\nbody.popup { width:432px; max-height:595px; overflow-y:auto }\nbody.standalone { padding: clamp(0px,4vw,36px) 0; background:radial-gradient(ellipse at 50% 20%,#263138,transparent 65%); min-height:100vh }\n.standalone main { border:1px solid var(--line); border-radius:20px; box-shadow:0 24px 80px #0006; min-height:700px }\nmain { margin:auto; padding:0 20px 19px; background:var(--bg); max-width:480px; min-height:100vh }\nheader,nav,.line,.toggle,.score,.guard,.switch,.row,.coins,h1,.bar,#detected {\n  display:flex; align-items:center; gap:9px\n}\nheader,.line,.toggle,#detected { justify-content:space-between }\nheader { height:64px }\nh1 { margin:0 auto 0 0; font-size:23px; font-weight:900; letter-spacing:-1.3px; font-style:italic; gap:4px }\nh1 span { color:var(--green) }\n.crest { display:block; width:27px; height:23px; margin:0 6px 0 3px; transform:skew(-19deg); background:var(--green);\n  clip-path:polygon(0 0,100% 0,85% 22%,0 22%,0 39%,80% 39%,65% 61%,0 61%,0 78%,58% 78%,42% 100%,0 100%) }\np { font-size:13px; color:var(--muted); line-height:1.55; margin:10px 0 }\nh2 { font-size:18px; letter-spacing:-.4px; margin:17px 0 12px }\nh3 { margin:24px 0 14px; font-size:14px }\nbutton,select,input { font:inherit; font-size:13px; color:inherit; border:1px solid var(--line); border-radius:9px; padding:9px 11px; background:var(--tile); min-width:0 }\nbutton,select,summary,input[type=checkbox] { cursor:pointer }\nbutton { font-weight:650; transition:background .15s, color .15s }\nbutton:disabled { opacity:.55; cursor:default }\nbutton:hover:enabled, select:hover { background:#28303b; border-color:#586578 }\n:focus-visible { outline:2px solid #91c6ff; outline-offset:2px }\ninput[type=number] { appearance:textfield; font-weight:650; font-size:15px }\ninput::-webkit-inner-spin-button { appearance:none }\ninput[type=search],input[type=file] { width:100% }\ninput[type=checkbox] { appearance:none; padding:0; width:34px; min-width:34px; height:20px; border-radius:20px; background:#434c59 }\ninput[type=checkbox]::before { content:\"\"; display:block; height:14px; width:14px; margin:2px; border-radius:50%; background:#fff }\ninput:checked { background:var(--green); border-color:var(--green) }\ninput:checked::before { transform:translateX(14px); background:#172009 }\n#dataset { border-radius:22px; background:#232b34; padding:5px 10px; font-size:12px; color:#d5dde6 }\n#close { border:0; font-size:22px; padding:0 5px; background:none }\nnav { border-bottom:1px solid var(--line); gap:18px; margin:0 0 18px }\nnav button { padding:7px 0 13px; color:var(--muted); border:0; border-radius:0; background:none; border-bottom:2px solid transparent }\nnav button[aria-pressed=true] { border-color:var(--green); color:var(--green) }\n#amount { font-size:11px; padding:2px 6px; border-radius:6px; background:#2a303b }\n.switch { padding:4px; border:1px solid #292e37; background:#0b0e13; border-radius:12px; gap:3px }\n.switch button { flex:1; padding:8px 2px; color:var(--muted); border:1px solid transparent; background:transparent }\n.switch [aria-pressed=true] { color:white; background:#28303b; border-color:#39414c }\n.sources [aria-pressed=true] { color:var(--green); background:#233020; border-color:#45602a }\n.hero { position:relative; isolation:isolate; overflow:hidden; background:linear-gradient(115deg,#273734,#1d3530 52%,#294431); border-radius:15px; margin:15px 0 3px; border:1px solid #3c5446 }\n.hero-inner { padding:15px 17px; width:74%; background:linear-gradient(100deg,#1c312f 45%,transparent) }\n.field { z-index:-1; position:absolute; width:156px; height:212px; right:-8px; top:-46px; color:#b5ed753d; border:2px solid; transform:rotate(31deg) skewY(-6deg); background:repeating-linear-gradient(#a6ea6f0a 0 23px,transparent 23px 46px) }\n.field::before,.field::after,.field i,.field b,.field em { position:absolute; content:\"\"; display:block }\n.field::before { left:0; top:50%; width:100%; border-bottom:2px solid }\n.field::after { top:50%; left:50%; transform:translate(-50%,-50%); height:58px; width:58px; border-radius:50%; border:2px solid }\n.field i { right:24px; top:0; width:104px; height:44px; border:2px solid }\n.field b { left:71px; top:99px; height:10px; width:10px; border-radius:100%; background:#ceff70; box-shadow: -32px 38px #cfed98ac, 28px 50px #cfed98ac, 43px -32px #cfed98ac, -45px -17px #cfed98ac }\n.field em { left:77px; top:105px; height:50px; border-right:2px dashed var(--efc-8,#ffc62f)88; transform-origin:top; transform:rotate(40deg) }\n#hero-label { font-weight:600; color:#c6dfd1; font-size:13px }\n.score { margin:3px 0; gap:6px }\n.score input { font:italic 900 34px/1.12 \"Segoe UI\",sans-serif; letter-spacing:-1.4px; background:none; text-align:center; border:none; width:4.3em; padding:0; color:white }\n.score button { background:#ffffff0b; border-color:#ffffff30; width:29px; height:29px; padding:0; font-size:18px; line-height:1; border-radius:50% }\n#range { color:var(--green); font-size:12px; font-weight:650 }\n.line { padding:10px 0; min-height:51px }\n#points-inputs { border-bottom:1px solid var(--line) }\n.duo { display:grid; grid-template-columns:1fr 1fr; gap:12px; margin:9px 0 }\n.duo label { min-width:0; color:var(--muted); font-size:12px }\n.duo input { display:block; color:white; margin-top:5px; width:100% }\n.coins { position:relative }\n.coins input { width:137px; text-align:right; padding-right:34px }\n.coins i { position:absolute; right:12px; width:15px; height:15px; background:#f7ce59; border:2px solid #ffe59b; border-radius:50%; box-shadow:inset 0 0 0 2px #c28a2a; pointer-events:none }\ndetails { border-block:1px solid var(--line); padding:2px 0; margin:2px 0 8px }\nsummary { padding:11px 0; font-weight:600; font-size:13px }\n#filter-info { float:right; color:var(--muted); font-size:12px }\n.toggle { padding:5px 0; font-size:13px }\n.guard { color:#b8c5c6; margin:13px 0; font-size:12px }\n.guard i { background:var(--green); width:15px; height:17px; clip-path:polygon(50% 0,100% 18%,92% 70%,50% 100%,8% 70%,0 18%) }\n.primary { display:block; width:100%; border:none; background:var(--green); color:#152109; font-size:15px; padding:13px; font-weight:750; border-radius:11px }\n.primary:hover:enabled { background:#fff }\n.primary span { float:right; font-size:20px; line-height:1 }\n#notice,#detected { background:#223244; color:#d7eaff; padding:10px; margin-bottom:12px; border-radius:10px; font-size:13px }\n.stats { display:grid; grid-template-columns:repeat(3,1fr); gap:6px }\n.stats div { background:#1b222d; padding:10px; border-radius:10px; font-size:12px; color:var(--muted); overflow-wrap:anywhere }\n.stats strong { display:block; font-size:18px; color:var(--green); letter-spacing:-.4px }\n.row { padding:10px 0; border-bottom:1px solid var(--line) }\n.row .name { flex:1; min-width:0; font-weight:600; overflow-wrap:anywhere }\n.row small { display:block; color:var(--muted); font-size:12px; font-weight:400 }\n.row button { padding:6px 9px; font-size:12px }\n.row button[aria-pressed=true] { color:#ffd58b }\n.row .scorecard { width:36px; text-align:center; flex:none; padding:8px 0; background:linear-gradient(135deg,#fff1bc,#dfbb64); color:#211c10; font-size:16px; font-weight:800; border-radius:9px 4px; transform:skew(-5deg) }\n.scorecard.bronze { background:linear-gradient(135deg,#ffdab6,#c78655) }\n.scorecard.silver { background:linear-gradient(135deg,#eef2f6,#8594a6) }\ncode { display:block; font-size:12px; color:var(--green); overflow-wrap:anywhere }\n#margin { width:75px }\n.bar { margin:10px 0 }\n.bar span { flex:0 0 68px; color:var(--muted); font-size:12px }\n.bar div { height:7px; background:#28303a; border-radius:8px; flex:1 }\n.bar i { display:block; height:100%; background:var(--green); border-radius:8px }\n.bar strong { width:38px; text-align:right }\n#next { margin-top:12px }\ndialog { color:inherit; border:1px solid #495564; border-radius:17px; width:min(394px,94%); background:var(--bg); padding:18px; box-shadow:0 12px 64px #0009 }\ndialog::backdrop { background:#040609b8; backdrop-filter:blur(4px) }\ndialog .line, dialog h2 { margin:0; padding:0 }\ndialog select, #player { display:block; margin-top:5px; width:100%; height:42px }\ndialog .toggle { gap:16px }\n#remove-card,#verify-no { width:100%; margin-top:10px }\n#remove-card, .warning { color:#ffb598 }\n#add-card { padding:9px; font-size:13px; margin:4px 0 14px }\n#blend-row { margin-bottom:12px }\n#shopping { margin-bottom:14px }\n#review { border-top:1px solid var(--line); padding-top:14px }\n#review label { display:flex; align-items:center; justify-content:space-between }\n#safe { flex:1 }\n#detected span { flex:1 }\n#back { margin:0 0 4px }\n#selection .row:last-child { margin-bottom:8px }\n#report { color:#cfe4bf }\n#split { margin:16px 0 }\n#split-track { height:6px; border-radius:8px; overflow:hidden; background:#89b6ff }\n#split-track i { display:block; height:100%; background:var(--green) }\n#split-label { color:var(--muted); font-size:12px; margin-top:7px; word-spacing:2px }\n#insights { display:none }\n.overline { font-weight:750; font-size:11px; color:var(--green); letter-spacing:1.6px }\n@media(min-width:920px) {\n  .standalone main { max-width:956px; padding:0 28px 28px }\n  .standalone header { height:75px }\n  .standalone h1 { font-size:27px }\n  .standalone nav { gap:28px; margin-bottom:22px }\n  .standalone nav button { font-size:14px }\n  .standalone #solver { display:grid; grid-template-columns:1fr 1fr; gap:30px }\n  .standalone #solver > * { min-width:0 }\n  .standalone #plan[hidden] { display:block!important }\n  .standalone #solver:has(#preview[hidden]) #insights { display:block }\n  .standalone #insights,.standalone #preview { background:#151b23; border:1px solid #2e3743; border-radius:16px; padding:20px; align-self:start }\n  .standalone #insights h2 { font-size:24px; margin:4px 0 16px }\n  .standalone #back { float:right }\n  .standalone #result-title { margin:6px 0 20px }\n  .standalone #totals { clear:both }\n  .standalone #club,.standalone #analysis { max-width:660px; margin:auto }\n  .standalone #club .row,.standalone #analysis .row { gap:14px }\n  .standalone #manage { border:0; color:var(--green); padding-left:0; background:none }\n}\n#filter-info { max-width:55% }\n#schema { user-select:all }\n.row button:disabled { opacity:1; color:#e4ba80; background:#2b2722 }\ninput:invalid { border-color:#d97d5c }\n@media(max-height:630px) {\n  header { height:50px }\n  nav { margin-bottom:12px }\n  .hero { margin-top:10px }\n  .hero-inner { padding-block:10px }\n  h2 { margin:12px 0 8px }\n  .line { padding-block:7px; min-height:45px }\n  .guard { margin:10px 0 }\n}\n@media(max-width:370px) {\n  main { padding-inline:11px }\n  .switch button { font-size:12px }\n  nav { gap:12px }\n  .stats strong { font-size:15px }\n  .hero-inner { width:86% }\n  .row { gap:5px }\n}\n\n.tag { display:inline-block; margin-left:4px; padding:2px 7px; border-radius:6px; font-size:11px; font-weight:700; background:#26313a; color:#c9d4dc; vertical-align:1px }\n.tag.markt { background:var(--efc-8,#ffc62f); color:#152109 }\n#sync { padding:10px 12px; margin:10px 0; border:1px solid var(--line); border-radius:10px; font-size:13px }\n#sync strong { display:block; margin-bottom:2px }\n#sync span { color:var(--muted) }\n\n.embedded nav,.embedded #dataset,.embedded #detected,.embedded #insights,.embedded #plan>.switch:first-child { display:none }\n#rules-list,#checks { list-style:none; padding:0; margin:8px 0; font-size:13px }\n#rules-list li,#checks li { padding:4px 0 }\n#checks .ok { color:var(--efc-8,#ffc62f) }\n#checks .open { color:#ffd58b }\n[hidden] { display:none!important }\n\n#ban-row select { min-width:0 }\n#ban-row #ban-name { flex:1 }\n.chip { margin:0 6px 6px 0; padding:5px 10px; font-size:12px; border-radius:14px }\n#reset-filters { margin-top:8px }\n\nhtml.frame { scrollbar-width:none; background:var(--efc-1,#151d29) }\nhtml.frame::-webkit-scrollbar { display:none }\n.embedded #plan #solve { position:sticky; bottom:12px; z-index:2; border-radius:14px; box-shadow:0 0 0 12px var(--efc-1,#151d29) }\n.embedded #sync { border-radius:14px }\n#prices-now { display:block; margin-top:8px; font-size:12px; padding:6px 10px }\n\n.embedded #sync,.embedded #rules h2,.embedded #points-inputs,.embedded #range,.embedded .guard,.embedded #plan>h2,.embedded #totals,.embedded #split,\n.embedded #review,.embedded #check,.embedded #preview>.line,.embedded .foot,.embedded #filter-info,.embedded #result-title { display:none!important }\n.embedded .sources { margin:16px 0 8px }\n.embedded #report { font-size:17px; font-weight:750; color:var(--green); margin:12px 0 }\n.embedded #preview #go { position:sticky; bottom:12px; margin-top:14px; border-radius:14px; box-shadow:0 0 0 12px var(--efc-1,#151d29) }\n.embedded #back { border:0; background:none; padding:4px 0; color:var(--muted) }\n.row .buy { background:var(--green); color:#152109; border-color:var(--green) }\n.row .buy:hover { background:#fff }\n.done { color:var(--green); font-size:13px; font-weight:700 }\n\n/* Same look as the web app: flat tiles, thin lines, its light main button */\nh1,h2,h3,button,summary,.row .name,#report,.tag { font-weight:500 }\nh1 { font-size:20px; font-style:normal; letter-spacing:0; gap:5px }\n.crest { display:none }\nbutton,select,input { border-radius:8px; font-size:14px }\nbutton { font-weight:400 }\nbutton:hover:enabled,select:hover { background:var(--efc-6,#353f51); border-color:var(--line) }\n.switch { background:none; border:0; padding:0; gap:8px }\n.switch button { padding:10px 4px; color:#deded8; background:var(--efc-2,#1d272f); border:1px solid var(--line); border-radius:10px }\n.switch [aria-pressed=true],.sources [aria-pressed=true] { color:#fcfcfc; background:var(--efc-2,#1d272f); border-color:var(--green) }\n.hero { background:linear-gradient(135deg,var(--efc-5,#23505a),var(--efc-6,#353f51) 63%,var(--efc-3,#233144)); border:1px solid var(--line); border-radius:16px }\n.hero-inner { width:auto; background:none; padding:16px }\n.field { display:none }\n#hero-label { color:#deded8; font-weight:400; font-size:14px }\n.score { justify-content:space-between }\n.score input { font:500 32px/1.2 UltimateTeam,\"Segoe UI\",sans-serif; letter-spacing:0 }\n.score button { width:36px; height:36px; border-radius:8px; background:var(--efc-4,#202c3d); border-color:var(--line) }\n.primary,.row .buy { background:linear-gradient(90deg,#c9fbff,#e6dbfb); color:#0f0f0f; border:0; border-radius:8px; font-weight:400 }\n.primary { font-size:17px }\n.primary span { display:none }\n.primary:hover:enabled,.row .buy:hover:enabled { background:#fff }\n.primary:disabled { background:#4f504c; color:#b5b5af; opacity:1 }\ninput[type=checkbox] { background:var(--efc-6,#4b5766) }\ninput:checked { background:var(--green) }\ninput:checked::before { background:#0f0f0f }\n#notice,#detected { background:var(--efc-3,#233144); color:#fcfcfc; border:1px solid var(--line) }\n.row .scorecard { width:38px; height:46px; padding:9px 0 0; font-size:17px; font-weight:500; line-height:1.2; border-radius:0; transform:none; clip-path:polygon(50% 0,100% 9%,100% 82%,50% 100%,0 82%,0 9%) }\n.tag { background:var(--efc-3,#233144); color:#deded8 }\n.tag.markt { background:none; color:var(--green); border:1px solid var(--green); padding:1px 6px }\n#look { padding:6px 11px }\n#themes { display:grid; grid-template-columns:repeat(3,1fr); gap:8px; margin:0 0 14px }\n#themes button { display:flex; align-items:center; gap:8px; padding:8px; font-size:13px; background:var(--efc-2,#1d272f) }\n#themes [aria-pressed=true] { border-color:var(--green) }\n#themes i { flex:none; width:22px; height:22px; border-radius:6px; border:1px solid var(--line) }\n.embedded main { min-height:0; max-width:none }\n.embedded #report { font-weight:500; color:var(--text) }\n\n/* Web app view: one compact options window and one wide preview */\n.embedded { overflow-y:auto }\n.embedded main { padding:0 20px 20px }\n.embedded header { height:62px; justify-content:center }\n.embedded header button { display:none }\n.embedded h1 { margin:0; font-size:17px; font-weight:500; text-align:center }\n.embedded #progress { margin:0 0 10px; font-size:15px; color:#b9bdbd }\n.embedded .hero { background:none; border:0; border-radius:0; margin:0; border-bottom:1px solid var(--line) }\n.embedded .hero-inner { display:flex; align-items:center; justify-content:space-between; padding:6px 0 }\n.embedded #hero-label,.embedded .toggle,.embedded .pick,.embedded summary { font-size:14px; font-weight:500; color:var(--text) }\n.embedded .score { gap:4px; margin:0 }\n.embedded .score input { width:86px; height:30px; font-size:14px; border:1px solid var(--green); border-radius:7px; background:var(--efc-2,#1d272f) }\n.embedded .score button { width:30px; height:30px; border-radius:7px }\n.embedded .toggle { padding:7px 0; border-bottom:1px solid var(--line) }\n.embedded .pick { min-height:0; padding:6px 0; border-bottom:1px solid var(--line); gap:10px }\n.embedded .sources { margin:0; gap:0; border:1px solid var(--line); border-radius:9px; padding:2px }\n.embedded .sources button { flex:none; padding:4px 8px; font-size:13px; border:0; border-radius:7px; background:none }\n.embedded .sources [aria-pressed=true] { background:var(--green); color:#16130a }\n.embedded details { border:0; margin:0 0 6px }\n.embedded summary { display:flex; align-items:center; gap:6px; list-style:none }\n.embedded summary::after { content:\"\"; margin:-4px 5px 0 auto; width:7px; height:7px; border:solid; border-width:0 2px 2px 0; transform:rotate(45deg) }\n.embedded details[open] summary::after { margin-top:4px; transform:rotate(225deg) }\n.embedded #filter-info { display:inline!important; float:none; max-width:none; color:var(--green); font-size:12px }\n.embedded #reset-filters { margin:0; padding:0; border:0; background:none; font-size:12px; text-decoration:underline }\n.embedded #reset-filters:disabled { visibility:hidden }\n.section { display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:8px; padding:8px 0 }\n.section h3,.embedded #solve-by-row label,.embedded #prefer-row label,.embedded #more>h3 { flex-basis:100%; margin:0; font-size:12px; font-weight:500; text-transform:uppercase; color:#b9bdbd }\n.section label { font-size:13px; color:var(--muted) }\n.section input[type=number] { width:62px; padding:5px; text-align:center; margin-left:5px }\n.section #budget { width:120px; margin:0 }\n.section .slider { flex-basis:100% }\n.embedded #solve-by-row,.embedded #prefer-row { flex-wrap:wrap; gap:6px; min-height:0; padding:8px 0 }\n.embedded #solve-by-row select,.embedded #prefer-row select { width:100% }\n.slider { position:relative; height:18px; margin:2px 0 }\n.slider::before { content:\"\"; position:absolute; left:0; right:0; top:8px; height:3px; border-radius:3px; background:var(--efc-6,#353f51) }\n.slider i { position:absolute; top:8px; height:3px; background:var(--green) }\n.slider input { position:absolute; inset:0; width:100%; height:18px; margin:0; padding:0; border:0; background:none; appearance:none; pointer-events:none }\n.slider input::-webkit-slider-runnable-track { background:none }\n.slider input::-webkit-slider-thumb { appearance:none; width:15px; height:15px; border-radius:50%; background:var(--green); pointer-events:auto; cursor:pointer }\n.actions { position:sticky; bottom:0; z-index:2; display:flex; flex-direction:column; gap:10px; padding:10px 0 20px; margin-bottom:-20px; background:var(--bg) }\n.embedded .actions button { width:100%; margin:0; padding:9px 14px; font-size:14px; border:1px solid var(--line); border-radius:8px; background:var(--tile); color:var(--text) }\n.embedded #plan .actions #solve,.embedded #preview .actions #go { position:static; box-shadow:none; font-weight:500; color:var(--green); background:color-mix(in srgb,var(--green) 14%,var(--bg)); border-color:color-mix(in srgb,var(--green) 55%,transparent) }\n.embedded .actions button:hover:enabled { border-color:var(--green) }\n.embedded .actions button:disabled { opacity:.6 }\n.embedded #preview .actions { flex-direction:row }\n.embedded #preview .actions button { width:auto }\n.embedded #report { margin:0 0 14px; font-size:14px; font-weight:400 }\n#sheet { display:flex; justify-content:space-between; gap:14px; padding:10px 12px; font-size:14px; background:var(--tile); border:1px solid var(--line); border-radius:4px 4px 0 0 }\n#sheet strong { font-weight:500 }\n.embedded #selection .row { gap:12px; padding:6px 12px; margin:0; border:1px solid var(--line); border-top:0; background:var(--efc-2,#1d272f) }\n.embedded .row .scorecard { width:30px; height:36px; padding:7px 0 0; font-size:14px }\n.embedded .price { flex:0 0 100px; text-align:right; font-size:14px }\n.embedded .row .buy { color:var(--green); background:none; border:1px solid var(--green) }\n.embedded .row .buy:hover:enabled { background:color-mix(in srgb,var(--green) 14%,var(--bg)) }\n.embedded .done { flex:0 0 auto }\n#bought { padding:12px 0 2px; font-size:13px; color:#b9bdbd }\n#bought div { height:6px; margin-top:6px; border-radius:6px; overflow:hidden; background:var(--efc-6,#353f51) }\n#bought i { display:block; height:100%; background:var(--green) }\n.embedded #checks .ok { display:none }\n@media (max-width:620px) { .embedded .price { flex-basis:auto } .embedded #selection .row { flex-wrap:wrap } }\n.embedded #preview .actions #back { width:auto; padding:9px 14px; font-size:14px; color:var(--text); background:var(--tile); border:1px solid var(--line) }\n.embedded #selection .buy { width:62px; flex:none }\n.embedded #selection .row:not(:has(.buy,.done)) .price:nth-of-type(3) { margin-right:74px }\n.embedded #preview .actions #go,.embedded #preview .actions :is(#back,#swap) { margin:0; border-radius:8px }\n.embedded #rules-list { margin:0 0 8px; padding:4px 12px; border-radius:10px; background:var(--efc-2,#1d272f); border:1px solid var(--line) }\n.embedded #rules-list li { padding:5px 0; color:#deded8 }\n.embedded #rules-list li + li { border-top:1px solid var(--line) }\n.embedded #selection .row:hover { background:var(--efc-4,#202c3d) }\n.embedded #selection .row:last-child { border-radius:0 0 8px 8px }\n#sheet { border-radius:8px 8px 0 0 }\n.embedded button { transition:background .15s,border-color .15s,color .15s }\n.cheap { display:flex; gap:12px; padding:6px 2px; font-size:14px; border-bottom:1px solid var(--line) }\n.cheap strong { width:26px; font-weight:500; color:var(--green) }\n.cheap span:last-child { margin-left:auto }\n.logo { width:26px; height:26px; flex:none; margin-right:5px }\nh1 { display:flex; align-items:center }\n.embedded h1 { justify-content:center }\n/* Phones: larger targets, and 16 px inputs so that Safari does not zoom in */\n@media (max-width:599px) {\n  .embedded main { padding:0 14px 14px }\n  .embedded input:not([type=checkbox]):not([type=range]),.embedded select { font-size:16px }\n  .embedded .toggle { padding:10px 0 }\n  .embedded .price:empty { display:none }\n  .embedded #selection .row:not(:has(.buy,.done)) .price:nth-of-type(3) { margin-right:0 }\n  .embedded #selection .row button { min-height:36px }\n  .embedded .sources button { padding:8px 10px }\n  .embedded .actions button { padding:12px 14px; font-size:15px; min-height:46px }\n  .embedded header { height:auto; min-height:62px; padding:14px 0 }\n  .embedded h1 { line-height:1.3 }\n  .embedded .score input { font-size:16px; height:36px }\n  .embedded .sources button { min-height:40px }\n  .embedded #preview .actions #go { flex:1 }\n  .embedded #selection .row { gap:10px; padding:8px 10px }\n  .embedded #selection .row button { min-width:42px; min-height:42px; font-size:17px }\n  .embedded #selection .row .buy { width:auto; padding-inline:12px; font-size:14px }\n  .embedded .row .tag { margin-left:0; font-size:12px }\n  #sheet { display:grid; grid-template-columns:1fr auto; gap:6px 14px }\n  #sheet strong { grid-column:1/-1 }\n  #sheet span:last-child { text-align:right }\n  #themes { flex-basis:100%; grid-template-columns:repeat(2,1fr) }\n  .embedded #plan .actions { flex-direction:row }\n  .embedded #plan .actions button { width:auto }\n  .embedded #plan .actions #solve { flex:1 }\n  .embedded #more > h3 { margin-top:16px }\n  /* Cards to buy: the name gets a line of its own, price and buttons follow below */\n  .embedded #selection .row:has(.buy,.done) .name { flex-basis:calc(100% - 40px) }\n  .embedded #selection .row:has(.buy,.done) { column-gap:8px }\n  .embedded #selection .row:has(.buy,.done) .price { font-size:13px }\n  .embedded #selection .row :is(.buy,.done) { margin-left:auto }\n  #themes button { min-height:44px; font-size:14px }\n  .section { padding:14px 0 8px }\n  .section input[type=number] { width:72px; min-height:40px }\n  .section label:has(> input:only-child) input { margin-left:0 }\n  #ban-row button { min-height:42px }\n  #forget { margin-bottom:12px }\n  .embedded .score button { width:36px; height:36px }\n  .slider input::-webkit-slider-thumb { width:22px; height:22px }\n  .slider input::-moz-range-thumb { width:22px; height:22px; border:0; border-radius:50%; background:var(--green); pointer-events:auto }\n}\n</style><script>globalThis.easyMobile=true;globalThis.chrome=parent.__easyFC;<\/script>\n  \n  \n  \n  \n  \n</head>\n<body>\n  <main>\n    <header>\n      <h1><svg class=\"logo\" aria-hidden=\"true\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 512 512\"><rect width=\"512\" height=\"512\" rx=\"112\" fill=\"#12161c\"/><g fill=\"#ffc62f\" stroke=\"#ffc62f\" stroke-width=\"14\" stroke-linejoin=\"round\" transform=\"translate(30 0) skewX(-6.7)\"><path d=\"M80 130H222V186H140V228H268L231 284H140V326H202V382H80Z\"/><path d=\"M258 130H432V184L338 326H432V382H238V328L332 186H258Z\"/></g></svg>Easy<span>FC</span></h1>\n      <button id=\"dataset\" title=\"Change card source\">Sample cards</button>\n      <button id=\"look\" type=\"button\" aria-expanded=\"false\" aria-controls=\"themes\">Theme</button>\n      <button id=\"close\" aria-label=\"Close\" hidden>×</button>\n    </header>\n    <div id=\"themes\" role=\"group\" aria-label=\"Web App theme\" hidden></div>\n    <nav aria-label=\"Main menu\">\n      <button data-page=\"solver\" aria-pressed=\"true\">SBC solver</button>\n      <button data-page=\"club\" aria-pressed=\"false\">Cards <span id=\"amount\"></span></button>\n      <button data-page=\"analysis\" aria-pressed=\"false\">Analysis</button>\n    </nav>\n    <p id=\"progress\" hidden></p>\n    <p id=\"notice\" role=\"status\"></p>\n    <section id=\"solver\">\n      <div id=\"detected\" hidden><span id=\"detected-name\"></span><button id=\"use-live\">Use this</button></div>\n      <div id=\"sync\" hidden><strong id=\"sync-title\"></strong><span id=\"sync-text\"></span><button type=\"button\" id=\"prices-now\" hidden>Get Concept prices</button></div>\n      <form id=\"plan\">\n        <div class=\"switch\">\n          <button type=\"button\" data-type=\"points\" aria-pressed=\"true\">Points SBC</button>\n          <button type=\"button\" data-type=\"team\" aria-pressed=\"false\">Team SBC</button>\n        </div>\n        <div id=\"rules\" hidden><h2 id=\"rules-title\"></h2><ul id=\"rules-list\"></ul></div>\n        <div class=\"hero\" id=\"hero\">\n          <div class=\"field\" aria-hidden=\"true\"><i></i><b></b><em></em></div>\n          <div class=\"hero-inner\">\n            <label id=\"hero-label\" for=\"target\">Points needed</label>\n            <div class=\"score\">\n              <button type=\"button\" id=\"minus\" aria-label=\"Lower target\">−</button>\n              <input id=\"target\" type=\"number\" required min=\"1\" max=\"1000000\" value=\"2000\">\n              <button type=\"button\" id=\"plus\" aria-label=\"Raise target\">+</button>\n            </div>\n            <div id=\"range\"></div>\n          </div>\n        </div>\n        <div class=\"line\" id=\"points-inputs\">\n          <label for=\"extra\">Max. extra points</label>\n          <select id=\"extra\"><option value=\"0\">Exact points</option><option value=\"50\">+50 points</option><option value=\"100\" selected>+100 points</option></select>\n        </div>\n        <div id=\"team-inputs\" hidden>\n          <div class=\"line\"><label for=\"preset\">Type</label>\n            <select id=\"preset\"><option value=\"custom\">Custom team</option><option value=\"daily\">Daily Login · Bronze</option><option value=\"82\">82 team</option><option value=\"84\">84 team</option></select>\n          </div>\n          <div class=\"duo\">\n            <label>Cards<input id=\"size\" required type=\"number\" min=\"1\" max=\"11\" value=\"11\"></label>\n            <label>Rare cards, min.<input id=\"rare\" required type=\"number\" min=\"0\" max=\"11\" value=\"3\"></label>\n          </div>\n          <p>Simple average rating, without chemistry and positions.</p>\n        </div>\n        <h2>Which cards</h2>\n        <div class=\"switch sources\">\n          <button type=\"button\" data-mode=\"none\" aria-pressed=\"false\">Only Club</button>\n          <button type=\"button\" data-mode=\"prefer\" aria-pressed=\"true\">Club first</button>\n          <button type=\"button\" data-mode=\"only\" aria-pressed=\"false\">Only Concepts</button>\n        </div>\n        <div class=\"line\" id=\"costs\">\n          <label for=\"budget\">Budget</label>\n          <div class=\"coins\"><input id=\"budget\" type=\"number\" min=\"0\" max=\"99999999\" required value=\"5000\"><i></i></div>\n        </div>\n        <label class=\"toggle\" id=\"max-club-row\">Use as much of your club as possible<input type=\"checkbox\" id=\"max-club\"></label>\n        <details id=\"more\"><summary>Card filters <span id=\"filter-info\"></span></summary>\n          <div class=\"duo\"><label>Min. Rating<input id=\"min\" required type=\"number\" min=\"10\" max=\"99\" value=\"45\"></label>\n            <label>Max. Rating<input id=\"max\" required type=\"number\" min=\"10\" max=\"99\" value=\"99\"></label></div>\n          <div class=\"duo\" id=\"limits\"><label>Min. cards<input id=\"min-cards\" required type=\"number\" min=\"1\" max=\"30\" value=\"1\"></label>\n            <label>Max. cards (30 = no limit)<input id=\"max-cards\" required type=\"number\" min=\"1\" max=\"30\" value=\"30\"></label>\n            <label>Max. same card<input id=\"copies\" required type=\"number\" min=\"1\" max=\"10\" value=\"10\"></label></div>\n          <div class=\"line\" id=\"solve-by-row\"><label for=\"solve-by\">Look for</label><select id=\"solve-by\"><option value=\"exact\">Exact points first</option><option value=\"coins\">Lowest price first</option></select></div>\n          <div class=\"line\" id=\"prefer-row\"><label for=\"prefer\">At the same price</label><select id=\"prefer\"><option value=\"high\">Few high cards</option><option value=\"mix\">Mixed</option><option value=\"low\">Many low cards</option></select></div>\n          <label class=\"toggle\">Use Unassigned cards<input type=\"checkbox\" id=\"unassigned\" checked></label>\n          <label class=\"toggle\">Use SBC Storage first at the same price<input type=\"checkbox\" id=\"storage\" checked></label>\n          <label class=\"toggle\">Use tradeable club cards<input type=\"checkbox\" id=\"tradeable\" checked></label>\n          <label class=\"toggle\">Use special and unknown cards<input type=\"checkbox\" id=\"special\"></label>\n          <h3>Never use</h3>\n          <div class=\"line\" id=\"ban-row\"><select id=\"ban-kind\" aria-label=\"Type\"><option value=\"league\">League</option><option value=\"nation\">Nation</option><option value=\"team\">Club</option></select><select id=\"ban-name\" aria-label=\"Name\"></select><button type=\"button\" id=\"ban-add\">Block</button></div>\n          <div id=\"ban-list\"></div>\n          <label class=\"toggle\">Allow blocked cards this time<input type=\"checkbox\" id=\"allow-banned\"></label>\n          <button type=\"button\" id=\"reset-filters\">Reset filters</button>\n        </details>\n        <div class=\"guard\"><i></i><span id=\"safe\"></span></div>\n        <button id=\"solve\" class=\"primary\" disabled>Auto Complete <span>→</span></button>\n      </form>\n      <aside id=\"insights\">\n        <div class=\"overline\">CARDS THAT FIT</div>\n        <h2 id=\"insights-title\">Your cards</h2>\n        <div class=\"stats\" id=\"insight-stats\"></div>\n        <h3 id=\"top-heading\">Most points</h3>\n        <div id=\"top-cards\"></div>\n        <p id=\"insight-text\"></p>\n        <button id=\"manage\">Manage cards →</button>\n      </aside>\n      <section id=\"preview\" hidden>\n        <button id=\"back\">← Settings</button>\n        <h2 id=\"result-title\" tabindex=\"-1\">Preview</h2>\n        <div id=\"totals\" class=\"stats\"></div>\n        <div id=\"split\" hidden><div id=\"split-track\"><i></i></div><div id=\"split-label\"></div></div>\n        <p id=\"report\" role=\"status\"></p>\n        <ul id=\"checks\"></ul>\n        <div id=\"sheet\" hidden><strong id=\"sheet-name\"></strong><span id=\"sheet-price\"></span><span id=\"sheet-points\"></span></div>\n        <div id=\"selection\"></div>\n        <div id=\"bought\" hidden><span id=\"bought-text\"></span><div><i></i></div></div>\n        <button type=\"button\" id=\"go\" class=\"primary\" hidden></button>\n        <button type=\"button\" id=\"swap\" hidden>Use another card</button>\n        <div class=\"line\"><button id=\"restore\">Reset selection</button><button id=\"export-plan\">Save CSV</button></div>\n        <div id=\"review\" hidden>\n          <label>Extra on prices in % <input id=\"margin\" type=\"number\" value=\"0\" min=\"0\" max=\"100\"></label>\n          <p id=\"maximum\"></p>\n          <div id=\"shopping\"></div>\n        </div>\n        <button id=\"check\" class=\"primary\">Check shopping list</button>\n        <p class=\"foot\">You tap “Buy Now” and “Submit” yourself in the Web App. EasyFC checks off the cards you bought.</p>\n      </section>\n    </section>\n    <section id=\"club\" hidden>\n      <h2>Cards</h2>\n      <div class=\"line\"><label for=\"source\">Source</label><select id=\"source\">\n        <option value=\"demo\">Sample cards</option><option value=\"csv\">My cards</option><option value=\"ea\">My club · Web App</option>\n      </select></div>\n      <button id=\"add-card\" class=\"primary\">+ Add card</button>\n      <label id=\"blend-row\" class=\"toggle\" hidden>Include market offers<input type=\"checkbox\" id=\"blend\"></label>\n      <details id=\"importer\">\n        <summary>Import or export CSV</summary>\n        <p>One row per card, each with its own ID. The import replaces everything in “My cards”. Save a copy first.</p>\n        <code id=\"schema\"></code>\n        <p>Sources are club, storage, unassigned and market. Only market cards need a price. Use 0 for all others. Points count for one SBC.</p>\n        <p>For rare, squad, tradeable, special and locked, 1 means yes and 0 means no. Without a squad value the card stays protected. Older files with six or more columns still work. An import never unlocks cards.</p>\n        <input id=\"file\" type=\"file\" accept=\".csv,text/csv\">\n        <div class=\"line\"><button id=\"template\">Template</button><button id=\"export\">Save cards</button></div>\n      </details>\n      <p id=\"origin\"></p>\n      <button id=\"forget\" type=\"button\" hidden>Load club again</button>\n      <input type=\"search\" id=\"search\" placeholder=\"Search players\" aria-label=\"Search players\">\n      <div class=\"duo\"><select id=\"filter\" aria-label=\"Filter cards\">\n        <option value=\"all\">All cards</option><option value=\"locked\">Protected</option><option value=\"unknown\">Unknown</option><option value=\"club\">Club</option><option value=\"lager\">SBC Storage</option><option value=\"offen\">Unassigned</option><option value=\"markt\">Market</option>\n      </select><select id=\"sort\" aria-label=\"Sort cards\"><option value=\"rating\">Rating ↓</option><option value=\"points\">Points ↓</option><option value=\"name\">Name A–Z</option><option value=\"cost\">Price ↑</option></select></div>\n      <p id=\"list-count\"></p>\n      <div id=\"roster\"></div>\n      <button id=\"next\">Show more</button>\n    </section>\n    <section id=\"analysis\" hidden>\n      <h2>Club analysis</h2>\n      <div class=\"stats\" id=\"stats\"></div>\n      <h3>Free club cards by rating</h3>\n      <div id=\"chart\"></div>\n      <h3>Cheapest Concepts per 1,000 points</h3>\n      <div id=\"prices\"></div>\n      <p id=\"basis\"></p>\n    </section>\n  </main>\n  <dialog id=\"editor\" aria-labelledby=\"editor-title\">\n    <form id=\"edit-card\">\n      <div class=\"line\"><h2 id=\"editor-title\">Add card</h2><button type=\"button\" id=\"cancel-edit\" aria-label=\"Cancel\">×</button></div>\n      <p>Saved in “My cards”. Points count for the current SBC.</p>\n      <label>Name<input id=\"player\" maxlength=\"90\" pattern=\"[^;]+\" required autocomplete=\"off\"></label>\n      <div class=\"duo\">\n        <label>Rating<input id=\"overall\" type=\"number\" min=\"10\" max=\"99\" required></label>\n        <label>Points<input id=\"value\" type=\"number\" min=\"0\" max=\"9999999\" required value=\"0\"></label>\n        <label>Source<select id=\"location\"><option value=\"club\">Club</option><option value=\"markt\">Market</option><option value=\"lager\">SBC Storage</option><option value=\"offen\">Unassigned</option></select></label>\n        <label>Price in Coins<input id=\"price\" type=\"number\" min=\"1\" max=\"99999999\" disabled required></label>\n      </div>\n      <label class=\"toggle\">Rare<input id=\"is-rare\" type=\"checkbox\"></label>\n      <label class=\"toggle\">Special card<input id=\"is-special\" type=\"checkbox\"></label>\n      <label class=\"toggle\" id=\"trade-row\">Tradeable<input id=\"is-trade\" type=\"checkbox\"></label>\n      <label class=\"toggle\" id=\"team-row\">Checked: not in any squad, bench or reserves<input id=\"is-free\" type=\"checkbox\"></label>\n      <p id=\"protection\"></p>\n      <button class=\"primary\" id=\"save-card\">Save card</button>\n      <button id=\"remove-card\" type=\"button\" hidden>Remove card</button>\n    </form>\n  </dialog>\n  <dialog id=\"verification\">\n    <h2 id=\"verify-card\"></h2>\n    <p>Did you check that this card is not in any team, bench or reserves? If the card changes, you need to check it again.</p>\n    <button id=\"verify-yes\" class=\"primary\">Yes, it is free</button>\n    <button id=\"verify-no\">Keep it protected</button>\n  </dialog>\n<script>'use strict';\n// Looks for the web app and the panel. Colours replace the web app's own base colours, artwork is drawn here.\nconst EasyThemes = (() => {\n  // The web app's base colours, in the order used by every palette below.\n  const base = ['14, 20, 27','21, 29, 41','29, 39, 47','35, 49, 68','32, 44, 61','35, 80, 90','53, 63, 81','53, 71, 81','158, 255, 198'];\n  const svg = body => 'url(\"data:image/svg+xml,' + encodeURIComponent('<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 1920 1080\" preserveAspectRatio=\"xMidYMax slice\">' + body + '</svg>') + '\")';\n  const sky = (id, stops) => `<defs><linearGradient id=\"${id}\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\">${stops.map((c,i) => `<stop offset=\"${i/(stops.length-1)}\" stop-color=\"${c}\"/>`).join('')}</linearGradient></defs><rect width=\"1920\" height=\"1080\" fill=\"url(#${id})\"/>`;\n  const rnd = seed => () => (seed = seed * 16807 % 2147483647) / 2147483647;\n  const stars = (n, seed, color = '#fff') => {\n    const r = rnd(seed);\n    return Array.from({length:n}, () => `<circle cx=\"${Math.round(r()*1920)}\" cy=\"${Math.round(r()*560)}\" r=\"${(0.7+r()*1.6).toFixed(1)}\" fill=\"${color}\" opacity=\"${(0.25+r()*0.6).toFixed(2)}\"/>`).join('');\n  };\n  const peak = (x, y, w, h, rock, snow) => `<path d=\"M${x-w} ${y}L${x} ${y-h}L${x+w} ${y}Z\" fill=\"${rock}\"/><path d=\"M${x} ${y-h}l${w*.32} ${h*.32}l${-w*.13} ${-h*.03}l${-w*.09} ${h*.11}l${-w*.12} ${-h*.1}l${-w*.12} ${h*.08}l${-w*.18} ${-h*.06}Z\" fill=\"${snow}\"/>`;\n  const fir = (x, y, h, tree, snow) => [0,1,2].map(i => {\n    const top = y-h+i*h*.24, w = h*(.17+i*.09), low = top+h*.42;\n    return `<path d=\"M${x} ${top}L${x+w} ${low}H${x-w}Z\" fill=\"${tree}\"/>` + (snow ? `<path d=\"M${x} ${top}l${w*.5} ${h*.21}l${-w*.3} ${-h*.04}l${-w*.22} ${h*.05}l${-w*.24} ${-h*.05}l${-w*.24} ${h*.04}Z\" fill=\"${snow}\"/>` : '');\n  }).reverse().join('');\n  const woods = (n, seed, y, size, tree, snow) => {\n    const r = rnd(seed);\n    return Array.from({length:n}, (_, i) => fir(Math.round((i+.2+r()*.6)*1920/n), Math.round(y+r()*30), Math.round(size*(.65+r()*.6)), tree, snow)).join('');\n  };\n  const hill = (y, color) => `<path d=\"M0 ${y}Q480 ${y-90} 960 ${y-10}T1920 ${y-40}V1080H0Z\" fill=\"${color}\"/>`;\n  const glow = (x, y, r, color, o) => `<radialGradient id=\"g${x}${y}\"><stop stop-color=\"${color}\" stop-opacity=\"${o}\"/><stop offset=\"1\" stop-color=\"${color}\" stop-opacity=\"0\"/></radialGradient><circle cx=\"${x}\" cy=\"${y}\" r=\"${r}\" fill=\"url(#g${x}${y})\"/>`;\n  const beam = (x, w, color, o) => `<path d=\"M${x} 0h${w}l-620 1080h${-w}Z\" fill=\"${color}\" opacity=\"${o}\"/>`;\n  const lights = () => {\n    const colors = ['#ffd36b','#ff6b5e','#7fe39a','#7cc4ff'];\n    return `<g transform=\"translate(0 230)\"><path d=\"M0 60Q240 150 480 70T960 70T1440 70T1920 60\" fill=\"none\" stroke=\"#0c1f19\" stroke-width=\"4\"/>` +\n      Array.from({length:32}, (_, i) => {\n        const x = 30+i*60, y = 78+Math.abs(Math.sin(x/480*Math.PI))*30;\n        return glow(x, Math.round(y+12), 34, colors[i%4], .5) + `<circle cx=\"${x}\" cy=\"${Math.round(y+12)}\" r=\"7\" fill=\"${colors[i%4]}\"/>`;\n      }).join('') + '</g>';\n  };\n  const list = {\n    winter: {name:'Winter', snow:true, dots:['#16314f','#a9e4ff'],\n      colors:['#0a1626','#0f2036','#15293f','#1d3a58','#19324e','#2b6388','#2b4766','#31566f','#a9e4ff'],\n      art:() => svg(sky('s',['#081a33','#17426b','#5d9cc4','#cfe8f5']) + stars(90,7) + glow(1480,370,330,'#d9f1ff',.55) + '<circle cx=\"1480\" cy=\"370\" r=\"58\" fill=\"#f2faff\"/>' +\n        peak(300,800,460,430,'#4b7ba0','#eaf6fd') + peak(1650,800,520,500,'#477699','#eaf6fd') + peak(960,810,560,360,'#5f92b5','#f3faff') +\n        hill(800,'#b9d9ea') + woods(26,11,810,150,'#28536f','#e6f4fb') + hill(900,'#d9ecf6') + woods(13,5,950,260,'#173d57','#f4fbff') + hill(1010,'#f1f9fd'))},\n    polar: {name:'Northern Lights', snow:false, dots:['#0d2b33','#74ffc7'],\n      colors:['#07131a','#0b1c25','#112731','#153a45','#123039','#17655f','#24485a','#2a5560','#74ffc7'],\n      art:() => svg(sky('s',['#030b18','#07243a','#0d4a50','#0a2a33']) + stars(130,21) +\n        '<defs><filter id=\"b\" x=\"-20%\" y=\"-20%\" width=\"140%\" height=\"140%\"><feGaussianBlur stdDeviation=\"38\"/></filter></defs><g filter=\"url(#b)\" fill=\"none\" stroke-linecap=\"round\">' +\n        '<path d=\"M-80 420Q380 120 820 360T1980 180\" stroke=\"#39f5a8\" stroke-width=\"120\" opacity=\".55\"/><path d=\"M-80 300Q520 40 1000 250T1980 60\" stroke=\"#5cc8ff\" stroke-width=\"80\" opacity=\".45\"/><path d=\"M200 560Q800 300 1240 470T2000 330\" stroke=\"#a66bff\" stroke-width=\"90\" opacity=\".4\"/></g>' +\n        peak(420,900,520,330,'#0b2731','#2f6670') + peak(1500,900,600,390,'#0a232d','#2f6670') + hill(900,'#0c2a33') + woods(24,31,960,190,'#061820') + hill(1020,'#081f27'))},\n    xmas: {name:'Christmas', snow:true, dots:['#7d1f2b','#ffd98a'],\n      colors:['#140c10','#1f1218','#2b181f','#45202a','#381b24','#7a2431','#4a2a36','#5a3340','#ffd98a'],\n      art:() => svg(sky('s',['#1c0b16','#4c1526','#8f2c34','#d98a68']) + stars(80,3,'#ffe9c4') + hill(800,'#7b4552') + woods(26,17,820,170,'#173b30','#d8e6e2') +\n        hill(910,'#c9b3b9') + woods(12,9,970,280,'#0f2d25','#f2f6f4') + hill(1015,'#efe4e6') + lights())},\n    night: {name:'Night', snow:false, dots:['#1a1430','#c4a6ff'],\n      colors:['#0b0914','#120f1f','#1b172c','#2a2145','#221b39','#3f2d78','#312a4c','#3b335a','#c4a6ff'],\n      art:() => svg(sky('s',['#07060f','#140f2a','#2a1a55']) + beam(700,190,'#8f5cff',.22) + beam(1080,60,'#d3b8ff',.35) + beam(1500,320,'#5a35c4',.28) + beam(2050,120,'#8f5cff',.25) + glow(1700,140,520,'#8f5cff',.35))},\n    gold: {name:'Gold', snow:false, dots:['#2a2212','#ffd977'],\n      colors:['#100d08','#19150d','#241e13','#3a2f1a','#2f2616','#6b5220','#443823','#524329','#ffd977'],\n      art:() => svg(sky('s',['#0d0a06','#2a2010','#5a4318']) + beam(620,160,'#ffcf5a',.18) + beam(1000,50,'#fff0c2',.4) + beam(1420,360,'#b8862b',.25) + beam(2000,110,'#ffcf5a',.25) + glow(300,960,560,'#ffcf5a',.22))},\n    original: {name:'Original', dots:['#151d29','#9effc6']}\n  };\n  const pick = id => Object.hasOwn(list,id) ? id : 'original';\n  // Sets the colours on an html element. \"Original\" removes everything again.\n  function apply(root, id, artwork) {\n    const theme = list[pick(id)];\n    base.forEach((_, i) => theme.colors ? root.style.setProperty('--efc-'+i,theme.colors[i]) : root.style.removeProperty('--efc-'+i));\n    if (!artwork) return;\n    if (theme.art) root.style.setProperty('--efc-bg',theme.art()); else root.style.removeProperty('--efc-bg');\n    root.toggleAttribute('data-efc',!!theme.art);\n    root.toggleAttribute('data-efc-snow',!!theme.snow);\n  }\n  // Lets the web app's own rules read the palette, with its original colour as fallback.\n  const finder = new RegExp('rgba?\\\\((' + base.join('|') + ')(?:, ([\\\\d.]+))?\\\\)','g');\n  const swap = value => value.replace(finder,(all, rgb, alpha) => {\n    const color = `var(--efc-${base.indexOf(rgb)}, rgb(${rgb}))`;\n    return alpha === undefined ? color : `color-mix(in srgb, ${color} ${+alpha*100}%, transparent)`;\n  });\n  const done = new WeakSet();\n  function recolor(doc) {\n    const walk = rules => {\n      for (const rule of rules) {\n        if (rule.cssRules?.length) walk(rule.cssRules);\n        if (!rule.style) continue;\n        for (const name of [...rule.style]) {\n          if (name.startsWith('--efc')) continue;\n          const value = rule.style.getPropertyValue(name);\n          if (!value.includes('rgb') || value.includes('--efc')) continue;\n          const next = swap(value);\n          if (next !== value) rule.style.setProperty(name,next,rule.style.getPropertyPriority(name));\n        }\n      }\n    };\n    for (const sheet of doc.styleSheets) {\n      if (done.has(sheet)) continue;\n      try {\n        if (!sheet.cssRules.length) continue;\n        done.add(sheet);\n        walk(sheet.cssRules);\n      } catch {} // not readable or still loading\n    }\n  }\n  const keys = ['theme','themeSet','xmasPick'];\n  // December starts with the Christmas look. A choice made in December counts for that December only.\n  function now(saved, date = new Date()) {\n    if (date.getMonth() === 11) return saved?.xmasPick?.year === date.getFullYear() ? pick(saved.xmasPick.id) : 'xmas';\n    return saved?.theme === 'xmas' && !saved.themeSet ? 'original' : pick(saved?.theme);\n  }\n  const choice = (id, date = new Date()) => date.getMonth() === 11 ? {xmasPick:{year:date.getFullYear(),id}} : {theme:id,themeSet:true};\n  return {list, pick, apply, recolor, swap, keys, now, choice};\n})();\nglobalThis.EasyThemes = EasyThemes;\n<\/script><script>'use strict';\n// Team SBCs: team rating, chemistry, positions and the challenge requirements.\nglobalThis.EasyTeam = (() => {\n  const LEVEL = ['', 'Bronze', 'Silver', 'Gold'];\n  const step = (n, limits) => limits.filter(x => n >= x).length;\n  function rating(cards) {\n    const sum = cards.reduce((n, c) => n + c.rating, 0), avg = sum / cards.length;\n    return Math.floor(Math.round(sum + cards.reduce((n, c) => n + Math.max(0, c.rating - avg), 0)) / cards.length);\n  }\n  // Base rules only. Bonuses for special cards and managers come on top, so this is a lower bound.\n  function chemistry(slots, cards) {\n    const C = new Map(), L = new Map(), N = new Map();\n    const add = (m, k) => m.set(k, (m.get(k) || 0) + 1);\n    const fits = cards.map((c, i) => !!c.pos?.includes(slots[i].pos));\n    cards.forEach((c, i) => { if (fits[i]) { add(C, c.team); add(L, c.league); add(N, c.nation); } });\n    return cards.map((c, i) => fits[i] ? Math.min(3, step(C.get(c.team), [2,4,7]) + step(L.get(c.league), [3,5,8]) + step(N.get(c.nation), [2,5,8])) : 0);\n  }\n  const KNOWN = new Set([2,3,4,5,6,7,8,9,10,11,12,17,18,19,25,26,27,28,35,36]);\n  const supported = r => KNOWN.has(r.key) && !r.combined;\n  const compare = (n, target, scope) => scope === 1 ? Math.max(0, n - target) : scope === 2 ? Math.abs(n - target) : Math.max(0, target - n);\n  const groups = (cards, field) => {\n    const m = new Map();\n    for (const c of cards) m.set(c[field], (m.get(c[field]) || 0) + 1);\n    return [...m.values()];\n  };\n  const FIELD = {4:'nation',5:'league',6:'team',7:'nation',8:'league',9:'team',10:'nation',11:'league',12:'team'};\n  // For requirements about single cards: does this card count?\n  function matches(r, c) {\n    const v = r.values[0];\n    switch (r.key) {\n      case 3: return compare(c.level, v, r.scope) === 0;\n      case 10: case 11: case 12: return r.values.includes(c[FIELD[r.key]]);\n      case 17: return r.values.includes(c.level);\n      case 18: return r.values.includes(c.flag);\n      case 25: return r.values.some(x => c.groups?.includes(x));\n      case 26: return c.rating >= v;\n      case 27: return c.rating === v;\n      case 28: return c.rating <= v;\n    }\n    return null;\n  }\n  const perCard = r => [3,10,11,12,17,18,25,26,27,28].includes(r.key);\n  const everyCard = r => perCard(r) && r.count < 0;\n  function deficit(r, cards, chem, squadRating) {\n    const v = r.values[0];\n    if (r.key === 'special') return Math.max(0, cards.filter(c => c.special !== false).length - v);\n    if (!supported(r) || r.key === 2) return 0;\n    if (everyCard(r)) return cards.filter(c => !matches(r, c)).length;\n    if (perCard(r)) return compare(cards.filter(c => matches(r, c)).length, r.count, r.key === 3 ? 0 : r.scope);\n    if (r.key === 19) return compare(squadRating, v, r.scope);\n    if (r.key === 35) return compare(chem.reduce((a, b) => a + b, 0), v, r.scope);\n    if (r.key === 36) return chem.reduce((n, x) => n + compare(x, v, r.scope), 0);\n    const sizes = groups(cards, FIELD[r.key]);\n    if (r.key >= 7) return compare(sizes.length, v, r.scope);\n    return r.scope === 1 ? sizes.reduce((n, x) => n + Math.max(0, x - v), 0) : compare(Math.max(...sizes), v, r.scope);\n  }\n  function label(r) {\n    const range = n => ['min. ', 'max. ', 'exactly '][r.scope] + n;\n    if (r.text && [10,11,12,18,25].includes(r.key)) return r.text;\n    const v = r.values[0], count = r.count < 0 ? 'all cards' : range(r.count) + ' cards';\n    switch (r.key) {\n      case 2: return 'Players in team: ' + range(v);\n      case 3: return 'Quality: ' + range(LEVEL[v] || v) + (r.count < 0 ? '' : ' (' + r.count + ' cards)');\n      case 4: return 'Same nation: ' + range(v);\n      case 5: return 'Same league: ' + range(v);\n      case 6: return 'Same club: ' + range(v);\n      case 7: return 'Different nations: ' + range(v);\n      case 8: return 'Different leagues: ' + range(v);\n      case 9: return 'Different clubs: ' + range(v);\n      case 10: return 'Certain nation: ' + count;\n      case 11: return 'Certain league: ' + count;\n      case 12: return 'Certain club: ' + count;\n      case 17: return r.values.map(x => LEVEL[x] || x).join('/') + ': ' + count;\n      case 18: case 25: return 'Certain rarity: ' + count;\n      case 19: return 'Team rating: ' + range(v);\n      case 26: return 'Rating min. ' + v + ': ' + count;\n      case 27: return 'Rating exactly ' + v + ': ' + count;\n      case 28: return 'Rating max. ' + v + ': ' + count;\n      case 35: return 'Team chemistry: ' + range(v);\n      case 36: return 'Chemistry per player: ' + range(v);\n    }\n    return 'Special rule ' + r.key;\n  }\n  function report(challenge, cards) {\n    const chem = chemistry(challenge.slots, cards), squadRating = rating(cards);\n    return {\n      rating: squadRating, chemistry: chem.reduce((a, b) => a + b, 0),\n      checks: challenge.reqs.map(r => ({text: label(r), ok: supported(r) ? deficit(r, cards, chem, squadRating) === 0 : null}))\n    };\n  }\n  const player = c => c.name.trim().toLocaleLowerCase('de') + '|' + c.nation;\n  // Requirements that no ordinary card can meet, for example Team of the Week.\n  const needsSpecial = (cards, challenge) => challenge.reqs.filter(r => supported(r) && [18,25].includes(r.key) && r.scope !== 1 && r.count !== 0 &&\n    !cards.some(c => c.special === false && matches(r, c)));\n  // Without \"allow special cards\" exactly as many are used as the challenge asks for.\n  function rules(challenge, options) {\n    const list = challenge.reqs.filter(supported);\n    if (options.special === false && options.required) list.push({key: 'special', values: [options.required.reduce((n, r) => n + (r.count < 0 ? challenge.slots.length : r.count), 0)]});\n    return list;\n  }\n  // Requirements the available cards cannot meet at all.\n  const lacking = (pool, challenge) => challenge.reqs.filter(r => supported(r) && perCard(r) && r.scope !== 1 && r.count > 0 && pool.filter(c => matches(r, c)).length < r.count);\n  const usable = (pool, active) => pool.filter(c => c.level && Array.isArray(c.pos) && active.every(r => !everyCard(r) || matches(r, c)));\n  const worth = c => c.cost + Math.min(100, (c.points || 0) / 100) + c.rating / 100;\n  const finish = (challenge, cards) => ({cards, slots: challenge.slots.map(s => s.name), cost: cards.reduce((n, c) => n + c.cost, 0), ...report(challenge, cards)});\n  // Swaps one card and keeps the others. Only if no single card fits, further cards change too, but never the bought ones.\n  function replace(pool, challenge, options, {cards: team, index, keep}) {\n    const active = rules(challenge, options);\n    const gap = cards => { const chem = chemistry(challenge.slots, cards), r = rating(cards); return active.reduce((n, q) => n + deficit(q, cards, chem, r), 0); };\n    const allowed = gap(team), taken = new Set(team.filter((_, i) => i !== index).map(player));\n    const spent = team.reduce((n, c, i) => n + (i === index ? 0 : c.cost), 0);\n    let best = null;\n    for (const c of usable(pool, active)) {\n      if (taken.has(player(c)) || spent + c.cost > options.budget || (best && worth(c) >= worth(best))) continue;\n      if (gap(team.map((old, i) => i === index ? c : old)) <= allowed) best = c;\n    }\n    if (best) return finish(challenge, team.map((old, i) => i === index ? best : old));\n    const others = team.filter((_, i) => i !== index);\n    return solve(pool.concat(others.filter(c => !pool.some(p => p.id === c.id))), challenge, {...options, start: team,\n      near: new Set(others.map(c => c.id)), fixed: team.map((c, i) => i !== index && keep.includes(c.id) ? i : -1).filter(i => i >= 0)});\n  }\n  function solve(pool, challenge, options) {\n    const {slots, reqs} = challenge, size = slots.length;\n    const active = rules(challenge, options);\n    const cards = usable(pool, active);\n    const fixed = options.fixed || [], free = slots.map((_, i) => i).filter(i => !fixed.includes(i));\n    if (!free.length || lacking(cards, challenge).length) return null;\n    if (!size || new Set(cards.map(player)).size < size) return null;\n    let seed = options.seed || 20271227;\n    const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };\n    const pick = list => list[Math.floor(rnd() * list.length)];\n    const forSlot = slots.map(s => cards.filter(c => c.pos.includes(s.pos)));\n    // Coins first, then spend the least valuable own cards.\n    const price = c => worth(c) + (options.near && !options.near.has(c.id) ? 2000 : 0);\n    function energy(team) {\n      const chem = chemistry(slots, team), r = rating(team);\n      let gap = 0, sum = 0, coins = 0;\n      for (const q of active) gap += deficit(q, team, chem, r);\n      for (const c of team) { sum += price(c); coins += c.cost; }\n      const over = Math.max(0, coins - options.budget);\n      return {gap, over, value: gap * 2500 + sum + over * 3 + (over ? 2000 : 0)};\n    }\n    let best = null;\n    const begun = Date.now(), end = begun + (options.time || 3000);\n    let improved = begun;\n    const rounds = options.rounds || 40;\n    for (let round = 0; round < rounds && Date.now() < end; round++) {\n      // Good enough once nothing better has turned up for a while.\n      if (best && Date.now() - begun > 1200 && Date.now() - improved > 700) break;\n      const team = [], used = new Set(fixed.map(i => player(options.start[i])));\n      for (let i = 0; i < size; i++) {\n        if (fixed.includes(i)) { team.push(options.start[i]); continue; }\n        let c, tries = 0;\n        do c = pick(tries < 30 && forSlot[i].length ? forSlot[i] : cards); while (used.has(player(c)) && ++tries < 5000);\n        if (used.has(player(c))) return best;\n        used.add(player(c)); team.push(c);\n      }\n      let now = energy(team);\n      const steps = 14000;\n      for (let n = 0; n < steps; n++) {\n        if (n % 256 === 0 && Date.now() >= end) break;\n        const heat = 3000 * Math.pow(0.0004, n / steps);\n        const i = pick(free), old = team[i];\n        let j = -1, other;\n        if (rnd() < 0.2 && size > 1) {\n          j = pick(free); other = team[j];\n          team[i] = other; team[j] = old;\n        } else {\n          let list = rnd() < 0.8 && forSlot[i].length ? forSlot[i] : cards;\n          // Often look for a teammate, compatriot or league partner of a card already in the team.\n          const mate = pick(team), field = pick(['team','league','nation']);\n          let c = pick(list);\n          for (let k = 0; k < 6 && rnd() < 0.6 && c[field] !== mate[field]; k++) c = pick(list);\n          if (used.has(player(c)) && player(c) !== player(old)) continue;\n          team[i] = c;\n        }\n        const next = energy(team);\n        if (next.value <= now.value || rnd() < Math.exp((now.value - next.value) / heat)) {\n          if (j < 0) { used.delete(player(old)); used.add(player(team[i])); }\n          now = next;\n          if (!now.gap && !now.over && (!best || now.value < best.value)) { best = {value: now.value, cards: [...team]}; improved = Date.now(); }\n        } else { team[i] = old; if (j >= 0) team[j] = other; }\n      }\n    }\n    if (!best) return null;\n    // Last pass: try every card in every position, so that no cheaper fitting card is missed.\n    const stop = Date.now() + 1500;\n    for (let better = true; better && Date.now() < stop;) {\n      better = false;\n      for (const i of free) {\n        const others = new Set(best.cards.filter((_, k) => k !== i).map(player));\n        for (const c of cards) {\n          // Only a cheaper card can improve a team that already meets everything.\n          if (price(c) >= price(best.cards[i]) || others.has(player(c))) continue;\n          const team = best.cards.map((old, k) => k === i ? c : old), next = energy(team);\n          if (!next.gap && !next.over && next.value < best.value) { best = {value: next.value, cards: team}; better = true; }\n        }\n        if (Date.now() >= stop) break;\n      }\n    }\n    return finish(challenge, best.cards);\n  }\n  return {rating, chemistry, solve, replace, matches, needsSpecial, lacking, report, label, supported};\n})();\n<\/script><script>'use strict';\nglobalThis.EasySolver = (() => {\n  const demo = [\n    ['P. Beck',78,40], ['N. Santos',79,60], ['M. Roth',80,80],\n    ['J. Silva',81,100], ['A. Novak',82,140], ['L. Ito',83,180],\n    ['T. Costa',83,200], ['S. Meier',84,300], ['B. Okafor',85,450],\n    ['D. Reyes',85,450], ['K. Jensen',86,650], ['R. Vidal',82,140,450],\n    ['M. Marin',83,180,700], ['I. Weber',84,300,950], ['N. Kim',86,650,1900],\n    ['A. Faye',87,900,2700], ['R. Koch',63,20], ['A. Lee',64,20],\n    ['C. Martín',70,30], ['L. Berg',84,400], ['E. Moreau',82,220],\n    ['M. Voss',89,4300], ['J. Diaz',86,4100,3100], ['P. Nouri',85,2100,1600],\n    ['A. Conte',84,1000,800], ['F. Jung',84,1000,850], ['S. Ali',83,500,500]\n  ].map(([name,rating,points,cost=0], index) => ({\n    id: 'demo-' + index, name, rating, points, cost,\n    rare: [3,5,7,8,10,12,13,14,15,19,21,22,23].includes(index),\n    source: cost ? 'markt' : [4,7,16,19].includes(index) ? 'lager' : 'club',\n    inSquad: [8,21].includes(index), special: index === 21, tradeable: index % 4 === 1\n  }));\n\n  const header = 'id;name;rating;rare;source;coins;points;squad;tradeable;special;locked';\n  // Files saved by the German versions still work.\n  const oldHeader = 'id;name;rating;selten;quelle;coins;punkte;squad;tauschbar;spezial;gesperrt';\n  const places = {storage:'lager',unassigned:'offen',market:'markt'};\n  function parseInventory(csv) {\n    const [first, ...lines] = csv.trim().split(/\\r?\\n/).filter(line => line.trim());\n    const fields = (first || '').toLowerCase().trim().split(';');\n    if (fields.length < 6 || ![header,oldHeader].some(h => h.split(';').slice(0, fields.length).join(';') === fields.join(';'))) {\n      throw Error('Check the columns. The template shows the right first line.');\n    }\n    if (!lines.length || lines.length > 10000) throw Error('Please import 1 to 10,000 cards.');\n    const ids = new Set();\n    return lines.map((line, index) => {\n      const row = line.split(';').map(value => value.trim());\n      const [id,name,rating,rare,place,cost,points='',squad='',tradeable='',special='',locked=''] = row;\n      const source = Object.hasOwn(places, place) ? places[place] : place;\n      const invalid = row.length !== fields.length || !id || ids.has(id) || id.length > 120 ||\n        !name || name.length > 120 || !/^[1-9]\\d$/.test(rating) ||\n        !/^[01]$/.test(rare) || !['club','lager','markt','offen'].includes(source) ||\n        !/^\\d{1,8}$/.test(cost) || (source === 'markt') !== (Number(cost) > 0) ||\n        !/^\\d{0,7}$/.test(points) || [squad,tradeable,special,locked].some(flag => !/^[01]?$/.test(flag));\n      if (invalid) throw Error(`Check row ${index + 1}. Every ID must be different and market prices must be above 0.`);\n      ids.add(id);\n      return {\n        id: 'import-' + id, name, rating: Number(rating), rare: rare === '1', source,\n        cost: Number(cost), points: Number(points),\n        inSquad: squad === '' && source !== 'markt' ? null : squad === '1',\n        tradeable: tradeable === '' ? null : tradeable === '1',\n        special: special === '' ? null : special === '1', locked: locked === '1'\n      };\n    });\n  }\n\n  function protectedCard(card, locked) {\n    return locked.has(card.id) || !!card.locked || card.loan || card.evo || card.inSquad === true ||\n      (card.source !== 'markt' && card.inSquad !== false);\n  }\n\n  function eligible(cards, locked, options) {\n    const copies = new Map(), required = options.required || [];\n    return cards.filter(card => {\n      if (protectedCard(card, locked) || options.exclude?.has(card.id)) return false;\n      if (card.rating < options.min || card.rating > options.max) return false;\n      if (!options.special && card.special !== false && !required.some(r => EasyTeam.matches(r, card))) return false;\n      if (!options.allowBanned && options.banned?.some(b => card[b.kind] === b.id)) return false;\n      if (options.unassigned === false && card.source === 'offen') return false;\n      if (card.source === 'markt') return options.mode !== 'none' && card.cost > 0 && card.cost <= options.budget;\n      return options.mode !== 'only' && (options.tradeable || card.tradeable === false);\n    }).sort((a, b) => a.cost - b.cost).filter(card => {\n      if (options.type !== 'points' || !options.copies || !card.def) return true;\n      copies.set(card.def, (copies.get(card.def) || 0) + 1);\n      return copies.get(card.def) <= options.copies;\n    });\n  }\n\n  function gcd(a, b) {\n    while (b) [a, b] = [b, a % b];\n    return a;\n  }\n\n  // Club-first plans rank by points taken from concepts, then by coins.\n  const CLUB = 1e9;\n  const main = (card, options) => card.cost + (options.maxClub && card.source === 'markt' ? card.points * CLUB : 0);\n  // Which finished plan wins: exact points first (default) or fewest coins first.\n  function better(a, b, options) {\n    if (!b) return true;\n    if (options.maxClub) {\n      const x = Math.floor(a.main / CLUB), y = Math.floor(b.main / CLUB);\n      if (x !== y) return x < y;\n    }\n    if (options.solveBy === 'coins' && a.cost !== b.cost) return a.cost < b.cost;\n    if (a.total !== b.total) return a.total < b.total;\n    return a.cost !== b.cost ? a.cost < b.cost : a.tie < b.tie;\n  }\n\n  // Store one decision bit per card and reachable score. Descending order prevents reuse.\n  function points(pool, options) {\n    const { target, extra, budget } = options;\n    if (!Number.isInteger(target) || target < 1 || target > 1000000 ||\n        !Number.isInteger(extra) || extra < 0 || extra > 1000) throw Error('This points target does not work.');\n    const ceiling = target + extra;\n    const cards = pool.filter(card => card.points > 0 && card.points <= ceiling);\n    if (!cards.length) return null;\n    const unit = cards.reduce((divisor, card) => gcd(divisor, card.points), 0);\n    const limit = Math.floor(ceiling / unit);\n    const minimum = Math.ceil(target / unit);\n    if (limit < minimum) return null;\n    // Tie-breaker between equally cheap plans: few high cards or many low ones.\n    const weight = card => {\n      const height = Math.max(1, card.rating - 44) ** 2;\n      return options.prefer === 'low' ? height : options.prefer === 'mix' ? 400 + height : 1;\n    };\n    const capped = options.maxCards > 0 && options.maxCards < cards.length;\n    if (options.minCards > 1) return limited(cards, options, unit, limit, minimum, weight);\n    const words = Math.ceil((limit + 1) / 32);\n    if (cards.length * words > 16000000) throw Error('Please plan fewer points at a time or use a smaller rating range.');\n    const decisions = new Uint32Array(words * cards.length);\n    const costs = new Float64Array(limit + 1).fill(Infinity);\n    const mains = new Float64Array(limit + 1).fill(Infinity);\n    const counts = new Int32Array(limit + 1);\n    const owned = new Int32Array(limit + 1);\n    costs[0] = mains[0] = 0;\n    let high = 0;\n    for (const [index, card] of cards.entries()) {\n      const step = card.points / unit;\n      high = Math.min(limit, high + step);\n      const penalty = options.storage && card.source !== 'lager' ? 1 : 0;\n      for (let score = high; score >= step; score--) {\n        const previous = score - step;\n        const cost = costs[previous] + card.cost;\n        const rank = mains[previous] + main(card, options);\n        if (cost > budget || rank > mains[score]) continue;\n        const nonStorage = owned[previous] + penalty;\n        const count = counts[previous] + weight(card);\n        if (rank === mains[score] && (nonStorage > owned[score] ||\n          (nonStorage === owned[score] && count >= counts[score]))) continue;\n        costs[score] = cost;\n        mains[score] = rank;\n        counts[score] = count;\n        owned[score] = nonStorage;\n        decisions[index * words + (score >>> 5)] |= 1 << (score & 31);\n      }\n    }\n    let best = null;\n    for (let total = minimum; total <= high; total++) {\n      if (!Number.isFinite(costs[total])) continue;\n      const plan = {total, cost: costs[total], main: mains[total], tie: counts[total]};\n      if (better(plan, best, options)) best = plan;\n    }\n    if (best) {\n      const total = best.total;\n      const selection = [];\n      let remaining = total;\n      for (let i = cards.length - 1; i >= 0 && remaining; i--) {\n        if (decisions[i * words + (remaining >>> 5)] & (1 << (remaining & 31))) {\n          selection.push(cards[i]);\n          remaining -= cards[i].points / unit;\n        }\n      }\n      // The unlimited optimum is also the best plan under the cap when it already fits.\n      if (capped && selection.length > options.maxCards) return limited(cards, options, unit, limit, minimum, weight);\n      return {cards: selection.reverse(), cost: costs[total], points: total * unit};\n    }\n    return null;\n  }\n\n  // Same search with an exact cap on the number of cards.\n  function limited(cards, options, unit, limit, minimum, weight) {\n    const K = Math.min(cards.length, options.maxCards || 30), low = Math.max(1, options.minCards || 1), width = limit + 1, total = (K + 1) * width;\n    const words = Math.ceil(total / 32);\n    if (cards.length * words > 40000000 || cards.length * total > 1500000000) {\n      throw Error('This target is too big for a card limit. Please choose fewer points.');\n    }\n    const bits = new Uint32Array(cards.length * words);\n    const costs = new Float64Array(total).fill(Infinity), ties = new Float64Array(total), mains = new Float64Array(total).fill(Infinity);\n    costs[0] = mains[0] = 0;\n    cards.forEach((card, index) => {\n      const gain = card.points / unit;\n      const tie = weight(card) + (options.storage && card.source !== 'lager' ? 100000 : 0);\n      for (let k = Math.min(K, index + 1); k > 0; k--) for (let score = limit; score >= gain; score--) {\n        const from = (k - 1) * width + score - gain, to = k * width + score;\n        const cost = costs[from] + card.cost, rank = mains[from] + main(card, options);\n        if (cost > options.budget || rank > mains[to] || (rank === mains[to] && ties[from] + tie >= ties[to])) continue;\n        costs[to] = cost; mains[to] = rank; ties[to] = ties[from] + tie;\n        bits[index * words + (to >>> 5)] |= 1 << (to & 31);\n      }\n    });\n    let best = null;\n    for (let score = minimum; score <= limit; score++) for (let k = low; k <= K; k++) {\n      const at = k * width + score;\n      if (!Number.isFinite(costs[at])) continue;\n      const plan = {at, total: score, cost: costs[at], main: mains[at], tie: ties[at]};\n      if (better(plan, best, options)) best = plan;\n    }\n    if (best) {\n      const selection = [], cost = best.cost, score = best.total;\n      let at = best.at;\n      for (let i = cards.length - 1; i >= 0 && at > 0; i--) if (bits[i * words + (at >>> 5)] & (1 << (at & 31))) {\n        selection.push(cards[i]);\n        at -= width + cards[i].points / unit;\n      }\n      return {cards: selection.reverse(), cost, points: score * unit};\n    }\n    return null;\n  }\n\n  // Multiple versions of the same player may fill only one squad position.\n  function team(pool, options) {\n    const {size, rating, rare, budget} = options;\n    const target = size * rating;\n    // At most \"size\" distinct players of an identical quality can be needed.\n    // Keep the cheapest per player first so alternate versions never cost a slot.\n    const buckets = new Map();\n    for (const card of pool) {\n      const player = card.name.trim().toLocaleLowerCase('de');\n      const signature = [card.rating, !!card.rare, !!(options.storage && card.source === 'lager')].join('|');\n      if (!buckets.has(signature)) buckets.set(signature, new Map());\n      const entries = buckets.get(signature);\n      if (!entries.has(player) || entries.get(player).cost > card.cost) entries.set(player,card);\n    }\n    const groups = new Map();\n    for (const bucket of buckets.values()) {\n      for (const [player,card] of [...bucket].sort((a,b)=>a[1].cost-b[1].cost).slice(0,size)) {\n        if (!groups.has(player)) groups.set(player, []);\n        groups.get(player).push(card);\n      }\n    }\n    if (groups.size < size) return null;\n    const states = Array.from({length:size + 1}, () => new Map());\n    states[0].set(0, {sum:0, rares:0, cost:0, stored:0});\n    const key = (sum, rares) => Math.min(target, sum) * (rare + 1) + Math.min(rare, rares);\n    for (const versions of groups.values()) {\n      for (let count = size; count > 0; count--) {\n        for (const prev of states[count - 1].values()) {\n          for (const card of versions) {\n            const cost = prev.cost + card.cost;\n            const sum = prev.sum + card.rating;\n            const rares = prev.rares + Number(card.rare === true);\n            if (cost > budget || sum + (size - count) * 99 < target || rares + size - count < rare) continue;\n            const stored = prev.stored + Number(options.storage && card.source === 'lager');\n            const id = key(sum, rares);\n            const old = states[count].get(id);\n            if (old && (old.cost < cost || (old.cost === cost &&\n              (old.stored > stored || (old.stored === stored && old.sum <= sum))))) continue;\n            states[count].set(id, {sum, rares, cost, stored, card, prev});\n          }\n        }\n      }\n    }\n    const best = states[size].get(key(target,rare));\n    if (!best) return null;\n    const cards = [];\n    for (let node = best; node.card; node = node.prev) cards.push(node.card);\n    return {cards:cards.reverse(), cost:best.cost, rating:best.sum / size, rare:best.rares};\n  }\n\n  // Fills the gap one card leaves. If that fails, everything except bought cards may change.\n  function replace(pool, options, {cards: plan, index, keep}) {\n    const attempt = rest => {\n      const have = rest.reduce((n, c) => n + c.points, 0), cost = rest.reduce((n, c) => n + c.cost, 0);\n      const ids = new Set(rest.map(c => c.id)), target = options.target - have, room = (options.maxCards || 30) - rest.length;\n      const done = (cards, points, extra) => ({cards, points: have + points, cost: cost + extra});\n      if (target <= 0) return rest.length ? done(rest, 0, 0) : null;\n      if (room < 1 || cost > options.budget) return null;\n      const more = points(pool.filter(c => !ids.has(c.id)), {...options, target, budget: options.budget - cost, maxCards: room, minCards: Math.max(1, (options.minCards || 1) - rest.length)});\n      return more && done(rest.concat(more.cards), more.points, more.cost);\n    };\n    const rest = plan.filter((_, i) => i !== index);\n    return attempt(rest) || attempt(rest.filter(c => keep.includes(c.id)));\n  }\n\n  function solve(cards, locked, options, swap) {\n    if (!Number.isSafeInteger(options.budget) || options.budget < 0 ||\n        !['none','prefer','only'].includes(options.mode) || !['points','team'].includes(options.type) ||\n        !Number.isInteger(options.min) || !Number.isInteger(options.max) || options.min>options.max ||\n        options.min < 10 || options.max > 99) throw Error('Please check filters and budget.');\n    if (options.type==='team' && (!Number.isInteger(options.size) || options.size<1 || options.size>11 ||\n        !Number.isInteger(options.rating) || options.rating<10 || options.rating>99 ||\n        !Number.isInteger(options.rare) || options.rare<0 || options.rare>options.size)) throw Error('Please check the team requirements.');\n    // Special cards the challenge insists on are allowed even if special cards are switched off.\n    if (options.type === 'team' && options.challenge && !options.special) options = {...options, special: false, required: EasyTeam.needsSpecial(cards, options.challenge)};\n    const pool = eligible(cards, locked, options);\n    if (swap && options.type === 'points') return replace(pool, options, swap);\n    if (swap && options.challenge) return EasyTeam.replace(pool, options.challenge, options, swap);\n    if (options.type === 'team' && options.challenge) return EasyTeam.solve(pool, options.challenge, options);\n    if (options.type === 'team') return team(pool, options);\n    // With a tight budget the club-first ranking can miss a valid plan, so fall back to coins.\n    return points(pool, options) || (options.maxClub ? points(pool, {...options, maxClub: false}) : null);\n  }\n  return {demo, header, parseInventory, protectedCard, eligible, solve};\n})();\n<\/script><script>'use strict';\n// Pure helpers: merge Web App snapshots into the saved club and turn them into solver cards.\nglobalThis.EasyStore = (() => {\n  const HOUR = 3600000, DAY = 24 * HOUR;\n  function valid(data) {\n    const text = (v, n) => typeof v === 'string' && v.length <= n;\n    const int = (v, max) => Number.isInteger(v) && v >= 0 && v <= max;\n    const base = c => c && text(c.name, 120) && c.name && int(c.rating, 99) && c.rating >= 10 && int(c.points, 9999999);\n    if (!data || !Array.isArray(data.cards) || !Array.isArray(data.squads) || !Array.isArray(data.offers)) return null;\n    const list = v => Array.isArray(v) && v.length <= 40 && v.every(Number.isInteger);\n    const q = data.challenge;\n    const challenge = q && text(q.title, 160) && Array.isArray(q.slots) && q.slots.length > 0 && q.slots.length <= 11 && Array.isArray(q.reqs) && q.reqs.length <= 40 &&\n      q.slots.every(s => Number.isInteger(s.pos) && text(s.name, 12)) &&\n      q.reqs.every(r => Number.isInteger(r.key) && Number.isInteger(r.scope) && Number.isInteger(r.count) && list(r.values)) ? {...q, placed: (Array.isArray(q.placed) ? q.placed : []).slice(0, 11)\n        .filter(p => base(p) && Number.isInteger(p.i) && int(p.def, 1e12) && /^ea-\\d+$/.test(p.id) && list(p.pos) && list(p.groups))} : null;\n    return {\n      names: Object.fromEntries(['league','nation','team'].map(kind => [kind, Object.fromEntries(Object.entries(data.names?.[kind] || {})\n        .filter(([id, name]) => /^\\d{1,9}$/.test(id) && text(name, 80)).slice(0, 5000))])),\n      challenge, full: data.full === true, stored: data.stored === true, progress: text(data.progress, 20) ? data.progress : '',\n      total: int(data.total, 100000) ? data.total : null,\n      cards: data.cards.slice(0, 20000).filter(c => base(c) && /^ea-\\d+$/.test(c.id) && ['club','lager','offen'].includes(c.source)),\n      squads: data.squads.slice(0, 200).filter(s => s && text(s.id, 40) && text(s.name, 120) && Array.isArray(s.ids)),\n      offers: data.offers.slice(0, 1000).filter(o => base(o) && text(o.trade, 40) && int(o.cost, 99999999) && o.cost > 0 && int(o.at, 1e14))\n    };\n  }\n  // \"seen\" holds the ids present in the previous snapshot of this page session.\n  function mergeClub(previous, data, seen) {\n    const cards = {...previous?.cards};\n    const now = new Set(data.cards.map(c => c.id));\n    const clubCards = data.cards.filter(c => c.source === 'club').length;\n    const complete = data.full || (data.total !== null && clubCards >= data.total);\n    const gone = [...seen].filter(id => !now.has(id));\n    if (complete) {\n      for (const [id, card] of Object.entries(cards)) if (['club','offen'].includes(card.source) && !now.has(id)) delete cards[id];\n    }\n    // SBC Storage was just read: what is not in it any more was used, maybe on another device.\n    if (data.stored) for (const [id, card] of Object.entries(cards)) if (card.source === 'lager' && !now.has(id)) delete cards[id];\n    // A few missing cards were used or sold. A mass disappearance is the Web App clearing its cache.\n    if (gone.length <= 30 && gone.length * 2 < seen.size) for (const id of gone) delete cards[id];\n    for (const card of data.cards) cards[card.id] = card;\n    const squads = {...previous?.squads};\n    if (data.squads.length > 1) for (const id of Object.keys(squads)) if (!data.squads.some(s => s.id === id)) delete squads[id];\n    for (const s of data.squads) {\n      const ids = s.ids.length ? s.ids : squads[s.id]?.ids || [];\n      squads[s.id] = {name: s.name, active: s.active, ids};\n    }\n    const names = Object.fromEntries(['league','nation','team'].map(kind => [kind, {...previous?.names?.[kind], ...data.names?.[kind]}]));\n    return {cards, squads, names, progress: data.progress || '', total: data.total ?? previous?.total ?? null};\n  }\n  function mergeOffers(previous, offers, now) {\n    const all = {...previous};\n    for (const o of offers) all[o.trade] = o;\n    return Object.fromEntries(Object.entries(all).filter(([, o]) => now - o.at < DAY).slice(-2000));\n  }\n  function clubCards(club) {\n    if (!club) return [];\n    const squads = Object.values(club.squads || {});\n    const used = new Set(squads.flatMap(s => s.ids));\n    const known = squads.some(s => s.active && s.ids.length);\n    return Object.values(club.cards || {}).map(c => ({...c, stable: true, inSquad: used.has(c.id) ? true : known ? false : null}));\n  }\n  // Player data for team SBCs, kept for all later SBCs.\n  function mergeConcepts(previous, cards) {\n    const all = {...previous};\n    const int = (v, max) => Number.isInteger(v) && v >= 0 && v <= max;\n    for (const c of (Array.isArray(cards) ? cards : []).slice(0, 4000)) {\n      if (!int(c?.def, 1e12) || !c.def || typeof c.name !== 'string' || !c.name || c.name.length > 120 || !int(c.rating, 99) || c.rating < 10 || typeof c.special !== 'boolean' || !Array.isArray(c.pos)) continue;\n      all[c.def] = {def: c.def, name: c.name, rating: c.rating, points: +c.points || 0, rare: c.rare === true, special: c.special, flag: +c.flag || 0, team: +c.team || 0, league: +c.league || 0, nation: +c.nation || 0, level: +c.level || 0, pos: c.pos.filter(Number.isInteger).slice(0, 12), groups: (c.groups || []).filter(Number.isInteger).slice(0, 40)};\n    }\n    return Object.fromEntries(Object.entries(all).slice(-12000));\n  }\n  const USUAL = {82: 700, 83: 800, 84: 950, 85: 1500, 86: 3000, 87: 5500, 88: 10000, 89: 16000, 90: 28000, 91: 45000};\n  // Typical price of a rating: from offers seen today, otherwise a rough table.\n  function estimate(market, now) {\n    const seen = new Map(), specials = new Map();\n    for (const o of Object.values(market || {})) {\n      if (now - o.at >= DAY) continue;\n      if (o.special === true) specials.set(o.flag, [...(specials.get(o.flag) || []), o]);\n      if (o.special !== false) continue;\n      if (!seen.has(o.rating)) seen.set(o.rating, []);\n      seen.get(o.rating).push(o.cost);\n    }\n    for (const list of seen.values()) list.sort((a, b) => a - b);\n    return c => {\n      if (c.special) {\n        // A little above the cheapest comparable offer, so that real offers win.\n        const same = specials.get(c.flag) || [], equal = same.filter(o => o.rating >= c.rating);\n        // Better than everything on offer: add 15 % per rating point.\n        const above = equal.length || !same.length ? 0 : c.rating - Math.max(...same.map(o => o.rating));\n        const from = Math.min(...(equal.length ? equal : same).map(o => o.cost)) * 1.15 ** above;\n        return Math.round(Math.max(USUAL[c.rating] || 0, c.rating > 91 ? 90000 : 0, Number.isFinite(from) ? from * 1.15 : 15000) / 100) * 100;\n      }\n      const list = seen.get(c.rating) || [];\n      if (list.length >= 4) return list[Math.floor(list.length * .3)];\n      return USUAL[c.rating] || (c.rating > 91 ? 90000 : c.rating >= 75 ? 400 : c.rating >= 65 ? 300 : 250);\n    };\n  }\n  // Up to three copies per card at prices seen today. With \"pool\", further players at an estimated price.\n  function concepts(market, now, pool) {\n    const groups = new Map();\n    for (const o of Object.values(market || {})) {\n      if (now - o.at >= DAY) continue;\n      if (!groups.has(o.def)) groups.set(o.def, []);\n      groups.get(o.def).push(o);\n    }\n    // Newer offers replace older ones of the same card.\n    for (const [def, list] of groups) {\n      const latest = Math.max(...list.map(o => o.at));\n      groups.set(def, list.filter(o => latest - o.at < HOUR));\n    }\n    const guess = pool && estimate(market, now);\n    const extra = Object.values(pool || {}).filter(c => !groups.has(c.def)).map(c => ({...c, id: 'concept-' + c.def + '-0', cost: guess(c), guess: true, source: 'markt', inSquad: false, tradeable: true}));\n    return extra.concat([...groups.values()].flatMap(list => list.sort((a, b) => a.cost - b.cost).slice(0, 3).map((o, i) => ({\n      id: 'concept-' + o.def + '-' + i, def: o.def, name: o.name, rating: o.rating, points: o.points, rare: o.rare,\n      special: o.special, flag: o.flag, team: o.team, league: o.league, nation: o.nation, level: o.level, pos: o.pos, groups: o.groups, cost: o.cost, source: 'markt', inSquad: false, tradeable: true\n    }))));\n  }\n  function status(club) {\n    const cards = Object.values(club?.cards || {});\n    const squads = Object.values(club?.squads || {});\n    return {\n      progress: club?.progress || '', cards: cards.length, club: cards.filter(c => c.source === 'club').length, total: club?.total ?? null,\n      read: squads.filter(s => s.ids.length).length, unread: squads.filter(s => !s.ids.length).map(s => s.name || 'No name')\n    };\n  }\n  return {valid, mergeClub, mergeOffers, mergeConcepts, clubCards, concepts, status};\n})();\n<\/script><script>'use strict';\n(() => {\n  const $ = id => document.getElementById(id);\n  const all = selector => [...document.querySelectorAll(selector)];\n  const fmt = n => Number(n).toLocaleString('en-US',{maximumFractionDigits:2});\n  const val = id => $(id).valueAsNumber;\n  const say = message => $('notice').textContent = message;\n  const api = globalThis.chrome?.storage?.local;\n  const embedded = window !== parent;\n  const EA = 'https://www.ea.com';\n  const labels = {markt:'Concept',club:'Club',lager:'SBC Storage',offen:'Unassigned'};\n  const solver = EasySolver;\n  let state = {}, cards = [], locks = new Set(), live = {cards:[],challenge:null};\n  let type = 'points', mode = 'prefer', page = 'solver', limit = 40;\n  let challenge = null, planned = new Set(), bought = new Set(), confirmed = new Set(), lookup = '', lookupStep = '', lookedUp = false, wider = false;\n  let auto = false, placed = false, resume = false, pricey = '', rerolls = 0, later = false, nextBuy;\n  const tries = new Map();\n  let result, worker, ready = false, excluded = new Set(), verified = new Set(), lost = new Set(), healed = 0, note = '';\n  const targets = {points:2000, team:82};\n  const bounds = {points:[45,99],team:[45,99]};\n  const source = () => $('source').value;\n  const mark = (property, value) => all('[data-' + property + ']').forEach(button =>\n    button.setAttribute('aria-pressed',String(button.dataset[property] === value)));\n  const node = (tag, text, cls) => {\n    const n = document.createElement(tag);\n    if (text !== undefined) n.textContent = text;\n    if (cls) n.className = cls;\n    return n;\n  };\n  const logo = document.querySelector('.logo');\n  const heading = text => document.querySelector('h1').replaceChildren(...(logo ? [logo] : []),text);\n  function button(label, event) {\n    const b = node('button',label);\n    b.type = 'button';\n    b.onclick = event;\n    return b;\n  }\n  const sliders = [];\n  if (embedded) {\n    document.body.className = 'embedded';\n    document.documentElement.classList.add('frame');\n    // Keep the web app view short: the optional coin limit lives in the filters.\n    const more = $('more'), row = id => $(id).closest('.toggle');\n    const caption = (el, text) => el.firstChild.textContent = text;\n    $('budget').value = $('budget').defaultValue = 0;\n    $('budget').step = 100;\n    const sources = document.querySelector('.sources'), line = node('div',undefined,'line pick');\n    sources.replaceWith(line);\n    line.append(node('span','Concepts'),sources);\n    ['None','Club first','Only Concepts'].forEach((text,i) => sources.children[i].textContent = text);\n    line.before($('max-club-row'));\n    line.after(row('tradeable'),row('special'));\n    caption(row('tradeable'),'Use tradeable players');\n    caption(row('special'),'Use special cards');\n    more.querySelector('summary').firstChild.textContent = 'More options';\n    more.querySelector('summary').append($('reset-filters'));\n    $('reset-filters').textContent = 'Reset';\n    $('reset-filters').addEventListener('click',e => e.preventDefault());\n    const section = (title, ...parts) => {\n      const box = node('div',undefined,'section');\n      box.append(node('h3',title),...parts);\n      more.append(box);\n      return box;\n    };\n    const field = (id, text) => {\n      const label = node('label',text + ' ');\n      label.append($(id));\n      return label;\n    };\n    const old = [...more.querySelectorAll('.duo')];\n    const cardLimits = section('Number of players (30 = no limit)',slider('min-cards','max-cards'),field('min-cards','Min'),field('max-cards','Max'));\n    const same = section('Max. same player',field('copies',''));\n    $('copies').setAttribute('aria-label','Max. same player');\n    cardLimits.id = 'limits';\n    const rating = section('Rating',slider('min','max'),field('min','Min'),field('max','Max'));\n    const price = section('Coin limit (0 = no limit)',$('budget'));\n    price.id = 'costs';\n    $('budget').setAttribute('aria-label','Coin limit');\n    $('costs').remove();\n    old.forEach(el => el.remove());\n    more.querySelector('summary').after(row('allow-banned'),rating,cardLimits,$('solve-by-row'),$('prefer-row'),price,same);\n    caption(row('allow-banned'),'Allow blocked leagues, nations and clubs');\n    more.append(section('Web App theme',$('themes')));\n    $('themes').hidden = false;\n    if (globalThis.easyMobile) {\n      const label = node('label','Compact view, shows more at once','toggle'), box = node('input');\n      box.type = 'checkbox';\n      box.id = 'compact';\n      box.checked = true;\n      box.onchange = () => Promise.resolve(api.set({roomy:!box.checked})).catch(() => say('Could not save the view.'));\n      label.append(box);\n      more.append(label);\n    }\n    const cheap = node('details');\n    cheap.id = 'cheap';\n    cheap.append(node('summary','Cheapest cards by rating'),node('div'));\n    more.after(cheap);\n    const foot = node('div',undefined,'actions'), stop = button('Cancel',() => $('close').click());\n    $('solve').before(foot);\n    foot.append(stop,$('solve'));\n    const actions = node('div',undefined,'actions');\n    $('go').before(actions);\n    actions.append($('back'),$('swap'),$('go'));\n    $('back').textContent = 'Back';\n  }\n  // Two handles that always follow the two number fields.\n  function slider(low, high) {\n    const box = node('div',undefined,'slider'), fill = node('i');\n    const ends = [low,high].map(id => {\n      const r = node('input');\n      r.type = 'range';\n      r.min = $(id).min;\n      r.max = $(id).max;\n      r.setAttribute('aria-label',id.startsWith('min') ? 'Minimum' : 'Maximum');\n      r.addEventListener('input',() => {\n        $(id).value = id === low ? Math.min(+r.value,+$(high).value) : Math.max(+r.value,+$(low).value);\n      });\n      return r;\n    });\n    box.append(fill,...ends);\n    sliders.push(() => {\n      ends[0].value = $(low).value;\n      ends[1].value = $(high).value;\n      const at = r => 100*(r.value-r.min)/(r.max-r.min);\n      fill.style.left = at(ends[0]) + '%';\n      fill.style.right = 100-at(ends[1]) + '%';\n    });\n    return box;\n  }\n  if (!embedded) document.body.className = api ? 'popup' : 'standalone';\n  $('close').hidden = !embedded;\n  $('close').onclick = () => parent.postMessage('easy-fc-close', EA);\n  document.addEventListener('keydown', e => { if (embedded && e.key === 'Escape') $('close').click(); });\n  $('source').querySelector('[value=ea]').disabled = !embedded;\n  $('schema').textContent = solver.header;\n  function dress(id) {\n    const chosen = EasyThemes.pick(id);\n    EasyThemes.apply(document.documentElement,chosen);\n    for (const b of $('themes').children) b.setAttribute('aria-pressed',String(b.dataset.theme === chosen));\n  }\n  $('look').hidden = !api || embedded;\n  $('look').onclick = () => {\n    $('themes').hidden = !$('themes').hidden;\n    $('look').setAttribute('aria-expanded',String(!$('themes').hidden));\n  };\n  for (const [id,theme] of Object.entries(EasyThemes.list)) {\n    const b = button(theme.name,() => {\n      dress(id);\n      Promise.resolve(api.set(EasyThemes.choice(id))).catch(() => say('Could not save the theme.'));\n    });\n    b.dataset.theme = id;\n    const swatch = node('i');\n    swatch.style.background = 'linear-gradient(135deg,' + theme.dots[0] + ' 50%,' + theme.dots[1] + ' 50%)';\n    b.prepend(swatch);\n    $('themes').append(b);\n  }\n  dress(api ? undefined : 'original');\n  function size() {\n    if (embedded) parent.postMessage({kind:'easy-fc-size',height:document.querySelector('main').offsetHeight,wide:!$('preview').hidden},EA);\n  }\n  if (embedded && globalThis.ResizeObserver) new ResizeObserver(size).observe(document.querySelector('main'));\n  function show(next) {\n    page = next;\n    mark('page',page);\n    for (const id of ['solver','club','analysis']) $(id).hidden = page !== id;\n    if (page === 'club') roster();\n    if (page === 'analysis') analysis();\n    document.documentElement.scrollTop = 0;\n  }\n  all('[data-page]').forEach(b => b.onclick = () => show(b.dataset.page));\n  $('dataset').onclick = () => {show('club'); $('source').focus();};\n  function options() {\n    return {type, mode, target:val('target'),rating:val('target'),rare:val('rare'),size:val('size'),\n      extra:wider ? Math.max(100,Math.min(500,Math.floor(val('target')/10))) : +$('extra').value,budget:mode === 'none' ? 0 : embedded && val('budget') === 0 ? 99999999 : val('budget'),min:val('min'),max:val('max'),\n      special:$('special').checked, tradeable:$('tradeable').checked, storage:$('storage').checked,exclude:new Set([...excluded,...lost]),\n      unassigned:$('unassigned').checked,copies:val('copies'),maxCards:val('max-cards') < 30 || embedded ? val('max-cards') : 0,\n      minCards:val('min-cards'),maxClub:mode==='prefer' && $('max-club').checked,solveBy:$('solve-by').value,\n      banned:state.banned || [],allowBanned:$('allow-banned').checked,prefer:$('prefer').value,challenge:type==='team' ? challenge : null};\n  }\n  const FILTERS = ['min','max','min-cards','max-cards','copies','solve-by','prefer','unassigned','storage','tradeable','special','allow-banned','max-club'];\n  const current = id => $(id).type === 'checkbox' ? $(id).checked : $(id).value;\n  function standard(id) {\n    if (id === 'min') return String(type === 'team' ? (challenge ? 10 : 45) : live.challenge?.min || 45);\n    if (id === 'max') return String(type === 'points' && live.challenge?.max || 99);\n    const el = $(id);\n    return el.type === 'checkbox' ? el.defaultChecked : el.tagName === 'SELECT' ? el.options[0].value : el.defaultValue;\n  }\n  $('reset-filters').onclick = () => {\n    for (const id of FILTERS) {\n      if ($(id).type === 'checkbox') $(id).checked = standard(id);\n      else $(id).value = standard(id);\n    }\n    reset();\n  };\n  function banChoices() {\n    const kind = $('ban-kind').value, taken = new Set((state.banned || []).filter(b => b.kind === kind).map(b => b.id));\n    const list = Object.entries(state.eaClub?.names?.[kind] || {}).filter(([id]) => !taken.has(+id)).sort((a,b) => a[1].localeCompare(b[1],'en'));\n    const old = $('ban-name').value;\n    $('ban-name').replaceChildren(...list.map(([id,name]) => {const o = node('option',name);o.value = id;return o;}));\n    if (list.some(([id]) => id === old)) $('ban-name').value = old;\n    if (!list.length) $('ban-name').append(node('option','Club not loaded yet'));\n    $('ban-add').disabled = !list.length;\n    $('ban-list').replaceChildren(...(state.banned || []).map(b => {\n      const chip = button(b.name + ' ×',() => save({banned:state.banned.filter(x => x !== b)}));\n      chip.className = 'chip';\n      chip.setAttribute('aria-label','Allow ' + b.name + ' again');\n      return chip;\n    }));\n  }\n  $('ban-kind').onchange = banChoices;\n  $('ban-add').onclick = () => {\n    const name = $('ban-name').selectedOptions[0]?.textContent;\n    if (name) save({banned:[...(state.banned || []),{kind:$('ban-kind').value,id:+$('ban-name').value,name}]});\n  };\n  function refresh() {\n    const o = options(), points = type === 'points';\n    const unread = noRules();\n    $('team-inputs').hidden = points || !!challenge || unread;\n    $('rules').hidden = points || !challenge;\n    $('hero').hidden = !points && (!!challenge || unread);\n    $('limits').hidden = $('prefer-row').hidden = $('solve-by-row').hidden = !points;\n    $('max-club-row').hidden = !points || mode !== 'prefer';\n    $('max-cards').setCustomValidity(points && val('min-cards') > val('max-cards') ? 'Max is lower than min.' : '');\n    $('points-inputs').hidden = !points;\n    $('size').disabled = $('rare').disabled = points;\n    $('costs').hidden = $('budget').disabled = mode === 'none';\n    $('hero-label').textContent = points ? 'Points needed' : 'Min. average rating';\n    $('target').max = points ? 1000000 : 99;\n    $('target').min = points ? 1 : 10;\n    $('rare').max = o.size || 11;\n    $('max').setCustomValidity(o.min > o.max ? 'Max is lower than min.' : '');\n    const valid = $('plan').checkValidity();\n    $('range').textContent = !valid ? 'Check your numbers' : points ?\n      fmt(o.target) + (o.extra ? ' – ' + fmt(o.target + o.extra) : ' exactly') + ' points' :\n      o.size + (o.size === 1 ? ' card' : ' cards') + ' · min. ' + o.rare + ' rare';\n    const changed = FILTERS.filter(id => current(id) !== standard(id)).length;\n    if (embedded) {\n      $('hero-label').textContent = points ? 'Points to submit' : 'Min. average rating';\n      $('max-club-row').hidden = !points;\n      $('max-club').disabled = mode !== 'prefer';\n      const goal = live.challenge;\n      heading(goal?.title || 'Auto Complete');\n      $('progress').hidden = !points || !goal?.total;\n      if (goal?.total) $('progress').textContent = fmt(goal.total-goal.target) + ' of ' + fmt(goal.total) + ' points done. Still needed: ' + fmt(goal.target) + '.';\n      sliders.forEach(update => update());\n      $('filter-info').textContent = changed ? '· ' + changed + ' changed' : '';\n    } else $('filter-info').textContent = 'Rating ' + $('min').value + ' – ' + $('max').value + (changed ? ' · ' + changed + ' changed' : '');\n    $('reset-filters').disabled = !changed;\n    const pool = solver.eligible(cards,locks,o).filter(c => !points || c.points > 0);\n    const protectedCount = cards.filter(c => solver.protectedCard(c,locks)).length;\n    if (document.body.classList.contains('standalone')) {\n      const usable = pool.filter(c=>!points || c.points <= o.target+o.extra);\n      const owned = usable.filter(c=>c.source!=='markt');\n      $('insights-title').textContent = $('dataset').textContent;\n      stats('insight-stats',[[fmt(owned.length),'Your cards'],[fmt(usable.length-owned.length),'Market'],[fmt(protectedCount),'Protected']]);\n      $('top-heading').textContent = points ? 'Most points within the limit' : 'Highest ratings';\n      const top = usable.sort((a,b)=>points ? b.points-a.points || a.cost-b.cost : b.rating-a.rating).slice(0,5);\n      $('top-cards').replaceChildren(...top.map(c=>row(c,details(c))));\n      $('insight-text').textContent = !top.length ? 'No cards fit these settings.' :\n        source()==='demo' ? 'These are sample cards. You can add your own under “Cards”.' :\n        'These are single cards. Auto Complete finds the best mix and its price.';\n    }\n    $('safe').textContent = fmt(protectedCount) + ' protected · ' + fmt(pool.length) + ' can be used' + (points ? ' with points' : '');\n    $('solve').disabled = !ready || !valid || !!worker || !!lookup;\n    if (embedded && !cards.some(c=>c.source!=='markt')) $('solve').disabled = true;\n    if (unread) $('solve').disabled = true;\n    $('solve').firstChild.textContent = unread ? (live.challenge?.team?.or ? 'Not supported' : 'Reading requirements …') : lookup ? (type === 'team' ? 'Loading players … ' + (lookupStep && lookupStep + ' ') : 'Checking prices … ' + lookupStep + ' ') : worker ? 'Working …' : embedded && $('solve').disabled && valid ? (cards.length ? 'Loading club …' : 'Loading club, about 20 sec …') : 'Auto Complete ';\n    mark('mode',mode);\n    mark('type',type);\n  }\n  function reset() {\n    if (worker) worker.terminate();\n    worker = result = null;\n    auto = placed = resume = false;\n    pricey = '';\n    rerolls = 0;\n    clearTimeout(nextBuy);\n    tries.clear();\n    excluded.clear();\n    $('preview').hidden = true;\n    $('plan').hidden = false;\n    $('review').hidden = true;\n    $('shopping').replaceChildren();\n    $('selection').replaceChildren();\n    say('');\n    refresh();\n  }\n  function setType(next) {\n    if (next === type) return;\n    targets[type] = $('target').value;\n    bounds[type] = [$('min').value,$('max').value];\n    type = next;\n    if (type === 'points') challenge = null;\n    if (source() === 'ea') cards = gather();\n    $('target').value = targets[type];\n    [$('min').value,$('max').value] = bounds[type];\n    reset();\n  }\n  all('[data-type]').forEach(b => b.onclick = () => setType(b.dataset.type));\n  all('[data-mode]').forEach(b => b.onclick = () => {mode = b.dataset.mode;reset();});\n  function preset(value) {\n    $('preset').value = value;\n    if (value === 'custom') return;\n    const daily = value === 'daily';\n    $('size').value = daily ? 1 : 11;\n    $('rare').value = 0;\n    $('target').value = daily ? 10 : +value;\n    $('min').value = daily ? 10 : 45;\n    $('max').value = daily ? 64 : 99;\n    reset();\n  }\n  $('preset').onchange = () => preset($('preset').value);\n  $('plan').oninput = e => {\n    if (type === 'team' && ['target','size','rare','min','max'].includes(e.target.id)) $('preset').value = 'custom';\n    reset();\n  };\n  for (const sign of [-1,1]) $(sign < 0 ? 'minus' : 'plus').onclick = () => {\n    const t = $('target');\n    t.value = Math.max(+t.min,Math.min(+t.max,(+t.value || 0) + sign*(type==='team'?1:100)));\n    t.dispatchEvent(new Event('input',{bubbles:true}));\n  };\n  function stats(id, rows) {\n    $(id).replaceChildren(...rows.map(([value,label]) => {\n      const div = node('div');\n      div.append(node('strong',value),label);\n      return div;\n    }));\n  }\n  function row(c, detail, action) {\n    const el = node('div',undefined,'row');\n    const info = node('div',c.name,'name');\n    info.append(' ',node('span',labels[c.source],'tag '+c.source),node('small',detail));\n    el.append(node('span',c.rating,'scorecard ' + (c.rating < 65 ? 'bronze' : c.rating < 75 ? 'silver' : '')),info);\n    if (action) el.append(action);\n    return el;\n  }\n  function details(c) {\n    return [c.points ? fmt(c.points)+' pts' : '',c.cost ? fmt(c.cost)+' Coins' : '',\n      c.rare ? 'rare' : '', c.special ? 'Special' : c.special == null ? 'Card type unknown' : ''].filter(Boolean).join(' · ');\n  }\n  function renderResult(solution) {\n    result = solution;\n    planned = new Set(cards.map(c=>c.id));\n    bought.clear();\n    confirmed.clear();\n    pricey = '';\n    $('plan').hidden = true;\n    $('preview').hidden = false;\n    $('review').hidden = true;\n    $('check').hidden = !result?.cost;\n    $('export-plan').disabled = !result;\n    $('restore').disabled = !excluded.size;\n    $('result-title').textContent = result ? 'Your cards' : 'Nothing found';\n    $('totals').replaceChildren();\n    $('checks').replaceChildren();\n    $('selection').replaceChildren();\n    $('split').hidden = !result;\n    const o = options();\n    if (!result) {\n      const pool = solver.eligible(cards,locks,o);\n      $('report').textContent = !cards.length ? 'There are no cards here. Open “Cards” to check.' :\n        !pool.length ? 'No free cards fit these filters. Check source, status, special cards and budget.' :\n        type === 'points' ? 'Nothing found for ' + fmt(o.target) + ' to ' + fmt(o.target+o.extra) + ' points. You have ' +\n          fmt(pool.reduce((n,c)=>n+(c.points || 0),0)) + ' points before the budget. Check the points for this SBC.' :\n          challenge ? 'No team meets all requirements. Try “Club first” or a higher budget.' :\n          'Check number of cards, rating, rarity and budget. Each player is used only once.';\n    } else {\n      const delta = result.points - o.target;\n      const amount = c=>type==='points'?c.points:1;\n      const clubShare = result.cards.reduce((sum,c)=>sum+(c.cost?0:amount(c)),0);\n      const sum = result.points || result.cards.length;\n      $('split-track').firstElementChild.style.width = 100*clubShare/sum+'%';\n      $('split-label').textContent = 'Club & storage '+fmt(clubShare)+'  ·  Market '+fmt(sum-clubShare)+(type==='points'?' pts':' cards');\n      stats('totals',[[fmt(result.cards.length),'Cards'],type==='points'?[fmt(result.points),'Points']:[fmt(result.rating),result.checks?'Team rating':'Avg. rating'],[fmt(result.cost),'Coins']]);\n      $('report').textContent = (type === 'points' ? (delta ? '+' + fmt(delta) + ' points' : 'Exact points') :\n        result.checks ? 'Chemistry min. ' + result.chemistry : result.rare + ' rare · chemistry not checked') + ' · ' + result.cards.filter(c => c.cost).length + ' to buy · ' + excluded.size + ' removed' +\n        (type==='points' && result.cards.length>30 ? ' · more than 30 cards, please submit in parts' : '');\n      for (const check of result.checks || []) $('checks').append(node('li',(check.ok ? '✓ ' : '? ') + check.text + (check.ok ? '' : ' · please check yourself'),check.ok ? 'ok' : 'open'));\n      result.cards.forEach((c,i) => {\n        const remove = button('Replace',() => {excluded.add(c.id);run();});\n        remove.title = c.name + ': remove and try again';\n        $('selection').append(row(c,(result.slots ? result.slots[i] + ' · ' : '') + details(c),remove));\n      });\n    }\n    if (embedded) simple();\n    else $('result-title').focus();\n    document.documentElement.scrollTop = 0;\n  }\n  const send = message => parent.postMessage({kind:'easy-fc-command',...message},EA);\n  const freshPrices = (age = 900000) => Object.values(state.eaMarket || {}).some(o => Date.now()-o.at < age);\n  function fetchPrices(next) {\n    lookup = next;\n    lookedUp = true;\n    refresh();\n    $('prices-now').disabled = true;\n    send({command:'prices',team:type==='team',budget:options().budget});\n  }\n  function lookupMessage(data) {\n    if (data.state === 'läuft') {\n      lookupStep = data.step + '/' + data.total;\n      if (lookup) refresh();\n    } else if (data.state === 'fertig' || data.state === 'fehler') {\n      const next = lookup;\n      lookup = lookupStep = '';\n      // Storage events can arrive just after this message.\n      setTimeout(() => {\n        $('prices-now').disabled = false;\n        refresh();\n        if (data.state === 'fehler') say('EA blocked the price search. Try again later.');\n        else if (next === 'run') run();\n        else if (!embedded) say('Concept prices updated.');\n      },400);\n    } else if (data.state === 'eingesetzt') {\n      if (!data.open || !result) return reset();\n      placed = true;\n      simple();\n      const next = resume && missing()[0];\n      resume = false;\n      if (next) buy(next);\n    }\n    else if (data.state === 'nicht-eingesetzt') {\n      const old = data.reason === 'karte' ? [...(data.gone || []),...(data.used || [])] : [];\n      // Some cards are no longer free: leave them out and plan again right away.\n      if (old.length && result && healed++ < 4) {\n        for (const id of old) lost.add(id);\n        cards = cards.filter(c => !(data.gone || []).includes(c.id));\n        note = (old.length === 1 ? 'One card was' : old.length + ' cards were') + ' already used or in a squad. This is a new team.';\n        return run();\n      }\n      say(data.reason === 'seite' ? 'Open the SBC first, then try again.' :\n        data.reason === 'regeln' ? 'EA says this team does not meet all requirements. Nothing was added. Swap a card with ↻ or try again.' :\n        data.reason === 'laden' ? 'EA did not answer. Wait a few seconds, then try again.' :\n        data.reason === 'karte' ? 'A card is missing or in a squad. Please run it again.' : 'EA did not accept the team. Please try again.');\n      simple();\n    } else if (data.state === 'offen') {say('');rerolls = 0;}\n    else if (data.state === 'teuer' && result && data.price > 0) {\n      // Price stop: show the real price in the plan, the player decides.\n      const c = missing().find(c => c.def === data.def);\n      if (!c) return;\n      result.cards = result.cards.map(x => x === c ? {...c,cost:data.price,guess:false} : x);\n      result.cost += data.price-c.cost;\n      pricey = c.id;\n      simple();\n      say('Price stop: ' + c.name + ' now costs ' + fmt(data.price) + ' instead of ' + (c.guess ? 'about ' : '') + fmt(c.cost) + ' Coins.');\n    }\n    else if (data.state === 'nicht-offen') {\n      const gone = data.reason === 'leer' && missing().find(c => c.def === data.def);\n      // Sold out: take the next best card and go on, but not endlessly.\n      if (gone && rerolls++ < 3) return reroll(gone,true);\n      auto = false;\n      say(gone ? '' + gone.name + ' is not for sale right now either. Pick another card with ↻ or try again later.' : 'Could not open the offers. Please search for the card on the transfer market.');\n    } else if (data.state === 'gekauft' && result) {\n      const card = result.cards.find(c => c.cost && c.def === data.def && !bought.has(c.id));\n      if (card) {confirmed.add(card.id);bought.add(card.id);}\n      afterPurchase();\n      follow();\n    }\n  }\n  function afterPurchase() {\n    if (embedded) return simple();\n    $('review').hidden = false;\n    $('check').hidden = true;\n    shopping();\n    const buy = result.cards.filter(c=>c.cost).length;\n    say(bought.size >= buy ? 'You have all cards. If some are in Unassigned, send them to your club. Then add them to the SBC and tap Submit.' :\n      bought.size + ' of ' + buy + ' bought. On to the next card.');\n  }\n  $('prices-now').onclick = () => fetchPrices('show');\n  const roundUp = n => {const s = n < 1000 ? 50 : n < 10000 ? 100 : n < 50000 ? 250 : n < 100000 ? 500 : 1000;return Math.ceil(n/s)*s;};\n  const missing = () => result ? result.cards.filter(c => c.cost && !bought.has(c.id)) : [];\n  // Opens the offers of one card. Pressing \"Buy Now\" stays with the player.\n  function buy(c) {\n    const n = tries.get(c.id) || 0;\n    tries.set(c.id,n+1);\n    say('Looking for the cheapest offer …');\n    send({command:'open',def:c.def,max:roundUp(c.cost*(1.1+n*.15)),guess:!!c.guess,stop:roundUp(Math.max(c.cost*1.25,c.cost+300))});\n  }\n  // After a purchase the next card opens by itself, after the last one everything goes into the SBC.\n  function follow() {\n    clearTimeout(nextBuy);\n    if (auto) nextBuy = setTimeout(() => {\n      if (!auto || !result) return;\n      const open = missing();\n      if (open.length) buy(open[0]);\n      else insertPlan();\n    },700);\n  }\n  function insertPlan() {\n    $('go').disabled = true;\n    $('go').textContent = 'Adding team …';\n    send({command:'insert',team:type === 'team',title:live.challenge?.title || '',\n      cards:result.cards.map((c,i) => ({...(c.cost ? {def:c.def,concept:!bought.has(c.id)} : {id:+c.id.replace('ea-',''),def:c.def}),slot:(result.where || challenge?.slots)?.[i]?.i ?? i}))});\n  }\n  // Replaces one card. Everything else stays, above all what is already bought.\n  function reroll(c, goOn, why = ' is not for sale.') {\n    if (worker || !result) return;\n    const wasPlaced = placed, old = result, where = old.where || challenge?.slots;\n    for (const x of cards.concat(c)) if (x.id === c.id || (c.source === 'markt' && x.source === 'markt' && x.def === c.def && !old.cards.some(o => o !== c && o.id === x.id))) excluded.add(x.id);\n    if (type === 'team' && !challenge) return run();\n    const o = {...options(),...(challenge ? {challenge:{...challenge,slots:where}} : {})};\n    if (o.mode === 'none' && c.cost) Object.assign(o,{mode:'prefer',budget:99999999});\n    say(goOn ? c.name + why + ' Looking for another card …' : 'Looking for another card …');\n    compute([cards,locks,o,{cards:old.cards,index:old.cards.indexOf(c),keep:[...bought]}],answer => {\n      if (result !== old) return;\n      if (answer.error || !answer.solution) {auto = false;return say('No other card fits for ' + c.name + '. The rest of the plan stays.');}\n      const next = answer.solution, added = next.cards.filter(x => !old.cards.some(y => y.id === x.id));\n      result = Object.assign(next,{where:old.where});\n      simple();\n      say(c.name + ' → ' + (added.map(x => x.name).join(', ') || 'no longer needed'));\n      resume = !!goOn;\n      if (wasPlaced) return insertPlan();\n      resume = false;\n      if (goOn && missing().length) buy(missing()[0]);\n    });\n  }\n  // Shopping list for the concepts that are in the open SBC right now.\n  function shopPlaced() {\n    const team = challenge?.placed || [];\n    if (!team.some(p => p.concept)) return;\n    const own = new Map(cards.map(c => [c.id,c]));\n    const offers = EasyStore.concepts(state.eaMarket,Date.now(),Object.fromEntries(team.filter(p => p.concept).map(p => [p.def,p])));\n    const list = team.map(p => p.concept ? offers.find(x => x.def === p.def) : own.get(p.id) || {...p,cost:0,source:'club',inSquad:false});\n    const where = team.map(p => challenge.slots.find(s => s.i === p.i) || {i:p.i,pos:-1,name:''});\n    renderResult({cards:list,where,slots:where.map(s => s.name),cost:list.reduce((n,c) => n+c.cost,0),...EasyTeam.report({...challenge,slots:where},list)});\n    placed = true;\n    simple();\n  }\n  // Says what is missing and only suggests what is not allowed yet.\n  function noSolution() {\n    const o = options(), hints = [];\n    let text = 'No solution found. ';\n    if (o.challenge) {\n      const pool = solver.eligible(cards,locks,{...o,required:o.special ? [] : EasyTeam.needsSpecial(cards,o.challenge)});\n      const lack = EasyTeam.lacking(pool,o.challenge);\n      if (lack.length) text += 'Cards missing for: ' + lack.map(r => EasyTeam.label(r)).join(', ') + '. ';\n    }\n    if (o.mode === 'none') hints.push('Concepts');\n    if (!o.tradeable && o.mode !== 'only') hints.push('tradeable players');\n    if (!o.special) hints.push('special cards');\n    if (embedded && val('budget') > 0) hints.push('more coins');\n    return text + (hints.length ? 'Try to allow ' + hints.join(' or ') + '.' : 'Tap “Back” and try again.');\n  }\n  // The one list of the web app view: every card, its next action and one main button.\n  function simple() {\n    $('go').hidden = $('sheet').hidden = !result;\n    $('swap').hidden = true;\n    heading('Preview');\n    $('progress').hidden = true;\n    $('bought').hidden = !result?.cost;\n    size();\n    if (!result) {\n      $('report').textContent = !cards.some(c => c.source !== 'markt') ? 'Your club is still loading. Try again in a moment.' :\n        noSolution();\n      return;\n    }\n    const open = missing();\n    $('report').textContent = '1 solution with ' + result.cards.length + (result.cards.length === 1 ? ' player' : ' players') + '. Tap ↻ to swap a card.';\n    const forced = !$('special').checked && type === 'team' ? result.cards.filter(c => c.special) : [];\n    if (forced.length) $('report').textContent += ' This SBC needs a special card: ' + forced.map(c => c.name + ' ' + c.rating).join(', ');\n    $('sheet-name').textContent = (live.challenge?.title || 'SBC') + ' | Solution 1';\n    const about = result.cards.some(c => c.guess && !bought.has(c.id));\n    $('sheet-price').textContent = 'Total price: ' + (about ? 'about ' : '') + fmt(result.cost) + ' Coins';\n    $('sheet-points').textContent = type === 'points' ? fmt(result.points) + ' / ' + fmt(val('target')) + ' points' : 'Rating ' + result.rating;\n    const wanted = result.cards.filter(c => c.cost).length, have = wanted-open.length;\n    const left = open.reduce((n,c) => n+c.cost,0);\n    const status = have + ' of ' + wanted + ' bought' + (left ? ' · ' + (open.some(c => c.guess) ? 'about ' : '') + fmt(left) + ' Coins left to spend' : '');\n    $('bought-text').textContent = status;\n    if (embedded) parent.postMessage({kind:'easy-fc-progress',text:wanted ? have + '/' + wanted + ' · ' + fmt(left) + ' Coins' : ''},EA);\n    $('bought').querySelector('i').style.width = wanted ? 100*have/wanted + '%' : 0;\n    $('selection').replaceChildren(...result.cards.map((c,i) => {\n      const names = state.eaClub?.names || {};\n      const entry = row(c,[result.slots?.[i],...['league','team','nation'].map(k => names[k]?.[c[k]])].filter(Boolean).join(' · '));\n      entry.append(node('span',c.cost ? (c.guess ? 'about ' : '') + fmt(c.cost) + ' Coins' : '','price'),node('span',type === 'points' ? fmt(c.points) + ' points' : '','price'));\n      if (bought.has(c.id)) entry.append(node('span','✓ Bought','done'));\n      else {\n        if (c.cost) {\n          const b = button('Buy',() => buy(c));\n          b.className = 'buy';\n          entry.append(b);\n        }\n        const swap = button('↻',() => {auto = false;rerolls = 0;reroll(c);});\n        swap.title = 'Use another card';\n        swap.setAttribute('aria-label',c.name + ': swap card');\n        entry.append(swap);\n      }\n      return entry;\n    }));\n    $('go').disabled = false;\n    const place = type === 'team' && !!challenge && !placed && !have;\n    $('go').textContent = open.length && !place ? (have ? 'Keep buying' : 'Start buying') + ' (' + have + '/' + wanted + ')' : place && open.length ? 'Add team with Concepts' : 'Add to SBC';\n    if (placed && !have) $('report').textContent = 'Your team is in the SBC. Now only the Concepts are missing.';\n    const costly = open.find(c => c.id === pricey);\n    $('swap').hidden = !costly;\n    if (costly) $('go').textContent = 'Buy anyway for ' + fmt(costly.cost);\n    $('swap').onclick = () => {pricey = '';rerolls = 0;reroll(costly,true,' costs too much.');};\n    $('go').onclick = () => {\n      if (costly) {pricey = '';return buy(costly);}\n      if (!open.length || place) return insertPlan();\n      auto = true;\n      buy(open[0]);\n    };\n  }\n  function offersButton(c, max) {\n    const b = button('Offers',() => send({command:'open',def:c.def,max:roundUp(max)}));\n    b.title = 'Open offers for ' + c.name + ' to ' + fmt(roundUp(max)) + ' coins';\n    return b;\n  }\n  // In the Web App a team is only planned with the real requirements of the open SBC, never without.\n  const noRules = () => embedded && source() === 'ea' && type === 'team' && !challenge;\n  function run() {\n    if (noRules()) return;\n    if (worker || lookup || !ready || !$('plan').checkValidity()) return;\n    if (embedded && source()==='ea' && mode==='only' && type==='points' && !lookedUp && !freshPrices(86400000)) return fetchPrices('run');\n    say('');\n    compute([cards,locks,options()],answer => {\n      if (answer.error) {reset();say(answer.error);return;}\n      if (!answer.solution && embedded && source()==='ea' && mode!=='none' && !lookedUp && (type==='team' || !freshPrices())) return fetchPrices('run');\n      // Rarely nothing fits within 100 points, then allow a little more before giving up.\n      if (!answer.solution && embedded && type==='points' && !wider) {wider = true;return run();}\n      lookedUp = wider = false;\n      renderResult(answer.solution);\n      if (note && answer.solution) say(note);\n      note = '';\n    });\n    if (worker) {\n      $('preview').hidden = true;\n      $('plan').hidden = false;\n    }\n  }\n  function compute(args, done) {\n    function finish(answer) {\n      worker?.terminate();\n      worker = null;\n      refresh();\n      done(answer);\n    }\n    if (!globalThis.easyMobile && typeof Worker === 'function' && location.protocol !== 'file:') {\n      try {\n        const job = worker = new Worker('worker.js');\n        job.onmessage = e => {if (job === worker) finish(e.data);};\n        job.onerror = () => {if (job === worker) finish({error:'Something went wrong. Please reload the extension.'});};\n        job.postMessage(args);\n        refresh();\n        return;\n      } catch { worker?.terminate(); worker=null; }\n    }\n    const direct = () => { try {finish({solution:solver.solve(...args)});} catch (err) {finish({error:err.message});} };\n    if (!globalThis.easyMobile) return direct();\n    // Phones calculate here, so show that first.\n    worker = {terminate() {}};\n    refresh();\n    setTimeout(direct,60);\n  }\n  $('plan').onsubmit = e => {e.preventDefault();run();};\n  $('restore').onclick = () => {excluded.clear();run();};\n  $('back').onclick = reset;\n  function shopping() {\n    if (!result) return;\n    const margin = val('margin');\n    const valid = Number.isInteger(margin) && margin >= 0 && margin <= 100;\n    const buy = result.cards.filter(c => c.cost);\n    const cap = c => Math.ceil(c.cost*(100+margin)/100);\n    const total = buy.reduce((sum,c)=>sum+cap(c),0);\n    const over = total > options().budget;\n    $('shopping').replaceChildren();\n    $('maximum').textContent = !valid ? 'Enter a number from 0 to 100.' :\n      'At most ' + fmt(total) + ' Coins · ' + (over ? '' + fmt(total-options().budget) + ' over budget' : 'within budget');\n    $('maximum').classList.toggle('warning', over || !valid);\n    if (!valid || over) return;\n    const status = node('p');\n    const done = new Set();\n    function progress() {status.textContent = done.size+' of '+buy.length+' checked';}\n    progress();\n    $('shopping').append(status);\n    for (const c of buy) {\n      const check = node('input');\n      check.type = 'checkbox';\n      check.setAttribute('aria-label',c.name+': mark as bought');\n      check.checked = bought.has(c.id);\n      if (check.checked) done.add(c.id);\n      check.onchange = () => {check.checked ? done.add(c.id) : done.delete(c.id); progress();};\n      const entry = row(c,'Up to ' + fmt(cap(c)) + ' Coins',check);\n      if (embedded && c.def && !bought.has(c.id)) check.before(offersButton(c,cap(c)));\n      $('shopping').append(entry);\n    }\n    progress();\n  }\n  $('margin').oninput = shopping;\n  $('check').onclick = () => {\n    $('review').hidden = false;\n    $('check').hidden = true;\n    shopping();\n    $('margin').focus();\n  };\n  function gather() {\n    const offers = $('blend').checked ? (state.inventory||[]).filter(c=>c.source==='markt') : [];\n    if (source() === 'csv') return state.inventory || [];\n    if (source() !== 'ea') return solver.demo;\n    const club = EasyStore.clubCards(state.eaClub);\n    return (club.length ? club : live.cards)\n      .map(c => verified.has(c.id) && c.inSquad == null ? {...c,inSquad:false,verified:true} : c)\n      .concat(EasyStore.concepts(state.eaMarket,Date.now(),type==='team' && challenge ? state.eaConcepts || {} : null),offers);\n  }\n  // Cheapest offers seen today, by rating.\n  function cheapest() {\n    const low = new Map();\n    for (const o of Object.values(state.eaMarket || {})) {\n      if (Date.now()-o.at >= 86400000 || o.special !== false || o.rating < 80) continue;\n      if (!low.has(o.rating) || low.get(o.rating).cost > o.cost) low.set(o.rating,o);\n    }\n    $('cheap').hidden = !low.size;\n    $('cheap').lastElementChild.replaceChildren(...[...low.values()].sort((a,b) => b.rating-a.rating).map(o => {\n      const line = node('div',undefined,'cheap');\n      line.append(node('strong',o.rating),node('span',o.name),node('span',fmt(o.cost) + ' Coins'));\n      return line;\n    }));\n  }\n  function syncStatus() {\n    banChoices();\n    if (embedded) cheapest();\n    const s = EasyStore.status(state.eaClub);\n    $('sync').hidden = source() !== 'ea' || !s.cards;\n    $('prices-now').hidden = !embedded;\n    $('forget').hidden = !s.cards;\n    if ($('sync').hidden) return;\n    const open = s.total === null ? null : Math.max(0,s.total-s.club);\n    const loading = s.progress === 'lädt';\n    const concepts = cards.filter(c=>c.source==='markt').length;\n    $('sync-title').textContent = 'Club: ' + fmt(s.club) + (s.total === null ? '' : ' of ' + fmt(s.total)) + ' cards';\n    $('sync-text').textContent = [\n      loading ? 'Loading your club …' : open && s.progress === 'unvollständig' ? 'Loading stopped. Reload the Web App.' : '',\n      loading ? '' : s.unread.length ? 'Empty or not loaded, so not protected: ' + s.unread.join(', ') + '.' : 'All squads are protected.',\n      concepts ? fmt(concepts) + ' Concepts available.' : 'EasyFC loads Concept prices by itself.'\n    ].filter(Boolean).join(' ');\n  }\n  // Background sync must not throw away an open plan while its cards are still valid.\n  function syncChange() {\n    if (source() !== 'ea') return;\n    if (!result && !embedded) return inventoryChange();\n    if (!result) {\n      cards = gather();\n      syncStatus();\n      refresh();\n      return;\n    }\n    cards = gather();\n    const byId = new Map(cards.map(c=>[c.id,c]));\n    const broken = result.cards.some(c => !c.cost && (!byId.has(c.id) || solver.protectedCard(byId.get(c.id),locks)));\n    if (broken && embedded && !placed) {if (!bought.size) return run(); say('One of the cards is no longer free. Please run it again.');}\n    else if (broken && !embedded) return inventoryChange();\n    bought = new Set(confirmed);\n    const fresh = cards.filter(c => c.source!=='markt' && !planned.has(c.id));\n    for (const c of result.cards.filter(c=>c.cost && c.def)) {\n      const i = fresh.findIndex(f=>f.def===c.def);\n      if (i >= 0) {bought.add(c.id);fresh.splice(i,1);}\n    }\n    $('amount').textContent = fmt(cards.length);\n    syncStatus();\n    if (embedded) return simple();\n    if (!$('review').hidden) shopping();\n    const buy = result.cards.filter(c=>c.cost).length;\n    if (buy && bought.size === buy) afterPurchase();\n  }\n  $('forget').onclick = async () => {\n    try {\n      if (api) await api.remove(['eaClub','eaMarket','eaConcepts']);\n      delete state.eaClub; delete state.eaMarket; delete state.eaConcepts;\n      inventoryChange();\n      say('Reset done. EasyFC is loading your club again.');\n    } catch {say('Reset failed.');}\n  };\n  function inventoryChange() {\n    const stale = result || worker;\n    $('verification').close?.();\n    $('blend-row').hidden = source()!=='ea';\n    cards = gather();\n    locks = new Set(cards.filter(c => state['locked-'+c.id] ?? (c.id.startsWith('demo-') && state['locked-'+c.id.slice(5)])).map(c => c.id));\n    $('amount').textContent = fmt(cards.length);\n    $('dataset').textContent = {csv:'My cards',ea:'My club',demo:'Sample cards'}[source()];\n    syncStatus();\n    reset();\n    if (stale && !embedded) say('Your cards changed. Please run it again.');\n    if (page === 'club') roster();\n    if (page === 'analysis') analysis();\n  }\n  async function save(change) {\n    try {\n      if (api) await api.set(change);\n      else localStorage.setItem('easy-fc-v4',JSON.stringify({...state,...change}));\n      Object.assign(state,change);\n      inventoryChange();\n      return true;\n    } catch {say('Could not save. Please check your storage.');return false;}\n  }\n  $('manage').onclick = () => show('club');\n  $('blend').onchange = inventoryChange;\n  $('verify-no').onclick = () => $('verification').close();\n  function editCard(c) {\n    const form = $('edit-card');\n    const protectedStatus = c?.inSquad === true || c?.loan;\n    form.reset();\n    $('editor-title').textContent = c ? 'Edit card' : 'Add card';\n    $('player').value = c?.name || '';\n    $('player').setCustomValidity('');\n    $('overall').value = c?.rating || '';\n    $('value').value = c?.points || 0;\n    $('location').value = c?.source || (mode === 'only' || source()==='ea' ? 'markt' : 'club');\n    $('location').disabled = !!protectedStatus;\n    $('price').value = c?.cost || '';\n    $('is-rare').checked = c?.rare || false;\n    $('is-special').checked = c ? c.special !== false : false;\n    $('is-trade').checked = c ? c.tradeable !== false : true;\n    $('is-free').checked = c?.inSquad === false && c.source !== 'markt';\n    $('is-free').disabled = !!protectedStatus;\n    $('location').onchange = () => {\n      const market = $('location').value==='markt';\n      $('team-row').hidden = $('trade-row').hidden = market;\n      $('price').disabled = !market;\n      $('protection').textContent = protectedStatus ? 'This card stays protected because of your squad.' :\n        market ? 'EasyFC uses your price. Nothing is bought.' :\n        'The card stays protected until you check it.';\n    };\n    $('location').onchange();\n    $('player').oninput = () => $('player').setCustomValidity('');\n    $('remove-card').hidden = !c;\n    $('remove-card').textContent = 'Remove card';\n    const before = JSON.stringify(state.inventory);\n    async function commit(inventory) {\n      if (before !== JSON.stringify(state.inventory)) {\n        $('editor').close();\n        say('Your cards changed. Please open the card again.');\n        return;\n      }\n      $('save-card').disabled = $('remove-card').disabled = true;\n      const ok = await save({inventory});\n      $('save-card').disabled = $('remove-card').disabled = false;\n      $('editor').close();\n      if (ok) {\n        if (source()!=='ea' || $('location').value!=='markt') $('source').value='csv';\n        else $('blend').checked = true;\n        $('filter').value='all';$('search').value='';\n        $('source').onchange();\n        say('Your cards were updated.');\n      }\n    }\n    $('remove-card').onclick = () => {\n      if ($('remove-card').textContent==='Remove card') {\n        $('remove-card').textContent='Tap again to delete from “My cards”';\n      } else if (c) commit(state.inventory.filter(x=>x.id!==c.id));\n    };\n    form.onsubmit = e => {\n      e.preventDefault();\n      const name = $('player').value.trim();\n      if (!name || /^[=+@-]/.test(name)) {\n        $('player').setCustomValidity('Please enter a player name.');\n        $('player').reportValidity();\n        return;\n      }\n      const src = $('location').value;\n      const card = {id:c?.id || 'import-local-'+crypto.randomUUID(), name, source:src, rating:val('overall'), points:val('value'),\n        cost:src==='markt'?val('price'):0, rare:$('is-rare').checked, special:$('is-special').checked, tradeable:src==='markt'||$('is-trade').checked,\n        inSquad:protectedStatus ? true : src==='markt' || $('is-free').checked ? false : null};\n      commit(c ? state.inventory.map(x=>x.id===c.id?card:x) : [card,...(state.inventory||[])]);\n    };\n    $('editor').showModal();\n  }\n  $('add-card').onclick = () => editCard();\n  $('cancel-edit').onclick = () => $('editor').close();\n  function roster() {\n    $('origin').textContent = source() === 'ea' ? (state.eaClub ? 'Loaded from the Web App. Cards in squads, loans and active Evolutions stay protected.' : 'Only the cards you see right now. Squad cards, loans and unknown cards stay protected.') :\n      source() === 'demo' ? 'Sample cards to try things out. Not your real club.' :\n      'A copy on this device. Check squad status and points when something changes.';\n    const filter = $('filter').value, order = $('sort').value;\n    const query = $('search').value.toLocaleLowerCase('de').trim();\n    const visible = cards.filter(c => c.name.toLocaleLowerCase('de').includes(query) &&\n      (filter==='all' || c.source===filter || (filter==='locked' && solver.protectedCard(c,locks)) ||\n      (filter==='unknown' && c.inSquad == null && c.source !== 'markt')));\n    visible.sort((a,b) => order==='name'?a.name.localeCompare(b.name,'en'):order==='cost'?a.cost-b.cost:b[order]-a[order]);\n    $('list-count').textContent = fmt(Math.min(limit,visible.length))+' of '+fmt(visible.length)+' cards';\n    $('next').hidden = visible.length <= limit;\n    $('roster').replaceChildren();\n    for (const c of visible.slice(0,limit)) {\n      const locked = locks.has(c.id);\n      const reason = c.loan ? 'Loan' : c.evo ? 'Evolution' : c.inSquad ? 'In squad' : c.source!=='markt' && c.inSquad == null ? 'Unknown' : '';\n      const action = button(reason || (locked?'Locked':'Lock'),async () => {\n        if (reason) {\n          $('verify-card').textContent = c.name + ' · ' + c.rating;\n          $('verify-yes').onclick = () => {\n            verified.add(c.id);\n            inventoryChange();\n          };\n          $('verification').showModal();\n        } else {\n          action.disabled = true;\n          if (!await save({['locked-'+c.id]:!locked})) action.disabled=false;\n        }\n      });\n      if (reason) {\n        action.disabled = !(source()==='ea' && reason==='Unknown' && c.stable);\n        if (!action.disabled) action.textContent = 'Check status';\n      } else action.setAttribute('aria-pressed',String(locked));\n      const entry = row(c,details(c)+(c.verified?' · checked by you':''),action);\n      if (c.id.startsWith('import-')) entry.append(button('Edit',()=>editCard(c)));\n      $('roster').append(entry);\n    }\n  }\n  $('source').onchange = () => {limit=40;verified.clear();inventoryChange();};\n  for (const id of ['search','filter','sort']) $(id).oninput = () => {limit=40;roster();};\n  $('next').onclick = () => {limit+=40;roster();};\n  function analysis() {\n    const club = cards.filter(c => c.source !== 'markt');\n    const free = club.filter(c => !solver.protectedCard(c,locks));\n    stats('stats',[[fmt(club.length),'In club'],[fmt(club.length-free.length),'Protected'],[fmt(free.filter(c=>c.rare).length),'Free & rare']]);\n    $('chart').replaceChildren();\n    for (const [low,high] of [[88,99],[85,87],[82,84],[75,81],[65,74],[10,64]]) {\n      const n = free.filter(c => c.rating>=low && c.rating<=high).length;\n      const bar = node('div',undefined,'bar'), track=node('div'), fill=node('i');\n      fill.style.width = 100*n/Math.max(1,free.length)+'%';\n      track.append(fill);\n      bar.append(node('span',low+' – '+high),track,node('strong',fmt(n)));\n      $('chart').append(bar);\n    }\n    const ratio = c => 1000*c.cost/c.points;\n    const prices = cards.filter(c => c.source==='markt' && c.points && !solver.protectedCard(c,locks)).sort((a,b)=>ratio(a)-ratio(b)).slice(0,5);\n    $('prices').replaceChildren(...prices.map(c => row(c,fmt(ratio(c))+' Coins / 1,000 · '+fmt(c.points)+' pts')));\n    if (!prices.length) $('prices').textContent='No Concepts with points yet.';\n    $('basis').textContent = $('dataset').textContent+' · All ratings, without filters. Prices come from the chosen source.';\n  }\n  function download(name, list) {\n    const cell = v => String(v ?? '').replace(/[\\r\\n;]/g,' ').replace(/^[=+\\-@\\t]/,\"'$&\");\n    const flag = v => v == null ? '' : +v;\n    const lines = list.map(c => [c.id.replace(/^import-/,''),c.name,c.rating,+!!c.rare,{lager:'storage',offen:'unassigned',markt:'market'}[c.source] || c.source,c.cost,c.points,\n      flag(c.loan ? true : c.verified ? null : c.inSquad),flag(c.tradeable),flag(c.special),flag(locks.has(c.id))].map(cell).join(';'));\n    const a = node('a');\n    a.download = 'Easy-FC-'+name+'.csv';\n    a.href = URL.createObjectURL(new Blob(['\\uFEFF'+[solver.header,...lines].join('\\r\\n')],{type:'text/csv;charset=utf-8'}));\n    a.click();\n    setTimeout(()=>URL.revokeObjectURL(a.href),10000);\n  }\n  $('template').onclick = () => download('template',[solver.demo[0],solver.demo[8],solver.demo[11]]);\n  $('export').onclick = () => cards.length ? download('cards',cards) : say('No cards to save.');\n  $('export-plan').onclick = () => {if(result) download('selection',result.cards);};\n  $('file').onchange = async () => {\n    const file = $('file').files[0];\n    if (!file) return;\n    try {\n      if (file.size>3000000) throw Error('The file is bigger than 3 MB.');\n      const changes = {};\n      const inventory = solver.parseInventory(await file.text()).map(({locked,...card})=>{\n        if (locked) changes['locked-'+card.id]=true;\n        return card;\n      });\n      if (await save({...changes,inventory})) {\n        $('source').value = 'csv';\n        $('filter').value='all';$('search').value='';\n        $('source').onchange();\n        say(fmt(inventory.length)+' cards imported.');\n      }\n    } catch(err) {say('Import failed. '+err.message);}\n    finally {$('file').value='';}\n  };\n  let waiting;\n  function adopt() {\n    lost.clear();\n    healed = 0;\n    const c = live.challenge;\n    if (!c) return;\n    $('source').value = 'ea';\n    challenge = c.type === 'team' && c.team && !c.team.or ? c.team : null;\n    inventoryChange();\n    setType(c.type);\n    if (type === 'points') {\n      $('target').value = c.target;\n      if (c.min) $('min').value = c.min;\n      if (c.max) $('max').value = c.max;\n    }\n    else if (challenge) {\n      $('preset').value = 'custom';\n      $('target').value = 10; $('size').value = challenge.slots.length; $('rare').value = 0;\n      $('min').value = 10; $('max').value = 99;\n      $('rules-title').textContent = challenge.title;\n      $('rules-list').replaceChildren(...challenge.reqs.map(r => node('li',EasyTeam.label(r) + (EasyTeam.supported(r) ? '' : ' · please check yourself'))));\n    }\n    else if (c.daily) preset('daily');\n    else {\n      preset('custom');\n      $('size').value=c.size;\n      $('target').value=c.rating || 10;\n      $('rare').value=c.rare || 0;\n      $('min').value=10;\n      $('max').value=c.bronze ? 64 : 99;\n    }\n    reset();\n    show('solver');\n    clearTimeout(waiting);\n    if (noRules()) {\n      if (c.team?.or) say('This SBC has either-or requirements. EasyFC cannot solve these yet.');\n      else waiting = setTimeout(() => {if (noRules()) say('Requirements not found. Close this window and open the SBC again.');},8000);\n    }\n    if (!embedded) say('SBC loaded. Please check any extra rules.');\n  }\n  $('use-live').onclick = adopt;\n  if (embedded) window.addEventListener('message',e => {\n    if (e.origin === EA && e.source === parent && e.data?.kind === 'easy-fc-font') {\n      new FontFace('UltimateTeam',e.data.data,{weight:e.data.weight}).load().then(face => document.fonts.add(face)).catch(() => {});\n      return;\n    }\n    if (e.origin === EA && e.source === parent && e.data?.kind === 'easy-fc-lookup') return lookupMessage(e.data);\n    if (e.origin !== EA || e.source !== parent || e.data?.kind !== 'easy-fc-view') return;\n    const {view, start} = e.data;\n    if (!view || !Array.isArray(view.cards) || view.cards.length>1000) return;\n    const changed = JSON.stringify(view) !== JSON.stringify(live);\n    live = view;\n    if (changed) {\n      verified.clear();\n      if (source()==='ea' && !state.eaClub) inventoryChange();\n    }\n    $('detected').hidden = !live.challenge;\n    $('detected-name').textContent = live.challenge?.label || '';\n    if (start || (noRules() && live.challenge?.team && !live.challenge.team.or)) adopt();\n    if (start === 'buy') {if (ready) shopPlaced(); else later = true;}\n  });\n  async function init() {\n    let unavailable = false;\n    try {\n      state = api ? await api.get(null) : JSON.parse(localStorage.getItem('easy-fc-v4')||'{}');\n      if (api) api.onChanged.addListener(changes => {\n        for (const [key,change] of Object.entries(changes)) state[key]=change.newValue;\n        if (EasyThemes.keys.some(key => changes[key])) dress(EasyThemes.now(state));\n        for (const key of [...EasyThemes.keys,'roomy']) delete changes[key];\n        if (!Object.keys(changes).length) return;\n        if (Object.keys(changes).every(key=>key==='eaClub'||key==='eaMarket'||key==='eaConcepts')) syncChange();\n        else inventoryChange();\n      });\n      else window.addEventListener('storage',e=>{\n        if(e.key==='easy-fc-v4') {state=JSON.parse(e.newValue||'{}');inventoryChange();}\n      });\n    } catch {unavailable=true;}\n    if (state.eaClub) $('source').querySelector('[value=ea]').disabled = false;\n    if (source()!=='ea') $('source').value = state.eaClub ? 'ea' : state.inventory ? 'csv' : embedded ? 'ea' : 'demo';\n    if (api) dress(EasyThemes.now(state));\n    if ($('compact')) $('compact').checked = !state.roomy;\n    ready=true;\n    inventoryChange();\n    if (later) shopPlaced();\n    if (unavailable) say('Storage is not available. Changes cannot be saved.');\n  }\n  init();\n})();\n<\/script></body>\n</html>\n";
const css = document.createElement('style');
css.textContent = "html[data-efc] body { background-image:var(--efc-bg)!important; background-size:cover!important; background-position:center bottom!important }\nhtml[data-efc-snow] body::before {\n  content:\"\"; position:fixed; z-index:-1; left:0; right:0; top:-600px; bottom:0; pointer-events:none; opacity:.8;\n  background:radial-gradient(circle at 40px 60px,#fff 2px,transparent 3px),radial-gradient(circle at 190px 210px,#fff 3px,transparent 4px),radial-gradient(circle at 320px 90px,#fffc 1.5px,transparent 2.5px),\n    radial-gradient(circle at 110px 380px,#fffc 2.5px,transparent 3.5px),radial-gradient(circle at 280px 470px,#fff 2px,transparent 3px),radial-gradient(circle at 370px 330px,#fffb 3px,transparent 4px),radial-gradient(circle at 30px 540px,#fffb 1.5px,transparent 2.5px);\n  background-size:400px 600px; animation:efc-snow 26s linear infinite;\n}\n@keyframes efc-snow { to { transform:translateY(600px) } }\n@media (prefers-reduced-motion:reduce) { html[data-efc-snow] body::before { animation:none } }\n.efc-price { display:flex; flex-wrap:wrap; align-items:center; gap:8px; margin:0 0 10px; padding:10px 12px; border-radius:10px; font-size:15px; color:#deded8; background:var(--efc-2,#1d272f); border:1px solid color-mix(in srgb,var(--efc-8,#ffc62f) 45%,transparent) }\n.efc-price strong { margin-left:auto; font-weight:500; font-size:17px; color:#fcfcfc }\n.efc-price.coins strong::after { content:\"\"; display:inline-block; width:12px; height:12px; margin-left:6px; border-radius:50%; background:#f7ce59; border:2px solid #c28a2a; vertical-align:-2px }\n.efc-price button { width:28px; height:28px; padding:0; border:0; border-radius:7px; cursor:pointer; font-size:16px; color:var(--efc-8,#ffc62f); background:none }\n.efc-price button:hover { background:var(--efc-4,#202c3d) }\n.efc-price small { flex-basis:100%; font-size:12px; color:#b9bdbd }\n.efc-price small:empty { display:none }\n.efc-count { position:absolute; z-index:3; right:-8px; top:-8px; min-width:34px; padding:4px 8px; border-radius:20px; text-align:center; font-weight:700; font-size:17px; line-height:1.3; color:#16130a; background:var(--efc-8,#ffc62f); box-shadow:0 2px 8px #0008 }\n:has(> .efc-count) { position:relative; overflow:visible }\n.efc-quick { width:100%; white-space:nowrap; align-self:stretch; min-width:0; min-height:48px; margin:0 0 0 8px; padding:0 8px; border-radius:8px; cursor:pointer; font:inherit; font-weight:500; font-size:17px; color:var(--efc-8,#ffc62f); background:color-mix(in srgb,var(--efc-8,#ffc62f) 14%,transparent); border:1px solid color-mix(in srgb,var(--efc-8,#ffc62f) 55%,transparent) }\n.efc-quick:hover { border-color:var(--efc-8,#ffc62f) }\n\n/* EasyFC logo in the web app: header, own buttons and loading screen */\n:root { --efc-icon:url(\"data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA1MTIgNTEyIj48cmVjdCB3aWR0aD0iNTEyIiBoZWlnaHQ9IjUxMiIgcng9IjExMiIgZmlsbD0iIzEyMTYxYyIvPjxnIGZpbGw9IiNmZmM2MmYiIHN0cm9rZT0iI2ZmYzYyZiIgc3Ryb2tlLXdpZHRoPSIxNCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoMzAgMCkgc2tld1goLTYuNykiPjxwYXRoIGQ9Ik04MCAxMzBIMjIyVjE4NkgxNDBWMjI4SDI2OEwyMzEgMjg0SDE0MFYzMjZIMjAyVjM4Mkg4MFoiLz48cGF0aCBkPSJNMjU4IDEzMEg0MzJWMTg0TDMzOCAzMjZINDMyVjM4MkgyMzhWMzI4TDMzMiAxODZIMjU4WiIvPjwvZz48L3N2Zz4=\"); --efc-mark:url(\"data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjU2IDExMCA0MDAgMjkyIj48ZyBmaWxsPSIjZmZjNjJmIiBzdHJva2U9IiNmZmM2MmYiIHN0cm9rZS13aWR0aD0iMTQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHRyYW5zZm9ybT0idHJhbnNsYXRlKDMwIDApIHNrZXdYKC02LjcpIj48cGF0aCBkPSJNODAgMTMwSDIyMlYxODZIMTQwVjIyOEgyNjhMMjMxIDI4NEgxNDBWMzI2SDIwMlYzODJIODBaIi8+PHBhdGggZD0iTTI1OCAxMzBINDMyVjE4NEwzMzggMzI2SDQzMlYzODJIMjM4VjMyOEwzMzIgMTg2SDI1OFoiLz48L2c+PC9zdmc+\") }\n.efc-button { display:inline-flex; align-items:center; justify-content:center; gap:7px; box-sizing:border-box; padding:0 12px; border-radius:8px; cursor:pointer; white-space:nowrap; font:inherit; font-weight:500; color:var(--efc-8,#ffc62f); background:color-mix(in srgb,var(--efc-8,#ffc62f) 14%,transparent); border:1px solid color-mix(in srgb,var(--efc-8,#ffc62f) 55%,transparent) }\n.efc-button:hover { border-color:var(--efc-8,#ffc62f) }\n.efc-button:disabled { opacity:.6; cursor:default }\n.efc-button::before,.efc-quick::before,.efc-price span::before { content:\"\"; display:inline-block; flex:none; width:20px; height:15px; background:currentColor; -webkit-mask:var(--efc-mark) center/contain no-repeat; mask:var(--efc-mark) center/contain no-repeat }\n.efc-quick::before { margin-right:6px; vertical-align:-2px }\n.efc-price span::before { margin-right:7px; vertical-align:-2px; color:var(--efc-8,#ffc62f) }\n.efc-club { height:34px; margin:0 14px 0 8px; font-size:15px }\n.efc-cheapest { display:flex; width:100%; min-height:44px; margin:0 0 8px; font-size:17px }\n.efc-note { display:block; margin:0 0 10px; font-size:13px; line-height:1.4; color:#deded8 }\n.efc-note:empty { display:none }\n.fc-header-view { position:relative }\n.fc-header-view::after { content:\"EasyFC\"; position:absolute; left:50%; top:50%; transform:translate(-50%,-50%); padding-left:36px; line-height:28px; font-family:UltimateTeam,sans-serif; font-weight:500; font-size:17px; color:#fcfcfc; background:var(--efc-icon) left center/28px no-repeat; pointer-events:none }\n.ut-click-shield .loaderIcon { content:var(--efc-icon); width:84px; border-radius:20px; animation:efc-load 1.1s ease-in-out infinite alternate }\n@keyframes efc-load { from { transform:scale(.88); opacity:.6 } to { transform:scale(1); opacity:1 } }\n@media (prefers-reduced-motion:reduce) { .ut-click-shield .loaderIcon { animation:none } }\n\n/* Compact phone view */\n[data-efc-compact] .fc-header-view { height:32px }\n[data-efc-compact] .fc-header-view :is(.fc,.eaSports) { height:32px }\n[data-efc-compact] .fc-header-view .fc::before { width:5.4rem; height:1.35rem; background-size:5.4rem; margin-top:5px }\n[data-efc-compact] .fc-header-view .eaSports { width:5.6rem }\n[data-efc-compact] .fc-header-view .eaSports::before { width:4.6rem; height:.77rem; background-size:4.6rem; margin-top:10px }\n[data-efc-compact] .fc-header-view::after { padding-left:28px; line-height:22px; font-size:15px; background-size:22px }\n[data-efc-compact] .with-fifa-header .ut-root-view { height:calc(100% - 32px) }\n[data-efc-compact] .phone .ut-tab-bar { height:calc(52px + env(safe-area-inset-bottom,0px)) }\n[data-efc-compact] .phone .ut-tab-bar-item { height:52px }\n[data-efc-compact] .phone .ut-tab-bar-item::before { font-size:24px; padding-bottom:2px }\n[data-efc-compact] .phone .ut-section-header-view { padding:9px 12px }\n[data-efc-compact] .phone .itemList .listFUTItem { margin:6px 10px; border-radius:12px }\n[data-efc-compact] .phone .itemList .listFUTItem .rowContent { border-radius:12px }\n[data-efc-compact] .phone .itemList .listFUTItem .entityContainer { padding:3px 8px }\n[data-efc-compact] .phone .itemList .listFUTItem .entityContainer > .item { zoom:.64; margin-right:14px }\n[data-efc-compact] .phone .itemList .listFUTItem .entityContainer > .name { padding-top:9px; padding-bottom:4px; font-size:17px; line-height:20px }\n[data-efc-compact] .phone .ut-sectioned-item-list-view--actions { padding:8px 12px }\n[data-efc-compact] .phone .DetailPanel .ut-button-group button { padding-block:10px; font-size:16px }\n[data-efc-compact] .phone .ut-quick-list-panel-view .buttonInfoLabel { margin:4px 0 }\n[data-efc-compact] .phone .layout-hub { padding:4px }\n[data-efc-compact] .phone .layout-hub > .col-1-1 { flex-basis:calc(100% - 10px); max-width:calc(100% - 10px); margin:5px }\n[data-efc-compact] .phone .layout-hub > .col-1-2 { flex-basis:calc(50% - 10px); max-width:calc(50% - 10px); margin:5px }\n[data-efc-compact] .phone .layout-hub > .ut-hub-messages-tile-view.default { min-height:9.5em }\n[data-efc-compact] .phone .layout-hub > .tile.ut-tile-hub-gamemodeshub { height:190px }\n/* Card actions stay readable on top of the seasonal pictures */\nhtml[data-efc] .phone .DetailPanel { margin:0 8px; padding:4px; border-radius:14px; background:color-mix(in srgb,var(--efc-1,#151d29) 88%,transparent) }\n.phone .efc-price { margin:4px 4px 6px }\nhtml:not([data-efc-compact]) .phone .fc-header-view::after { left:54%; padding-left:27px; font-size:15px; background-size:22px }\n[data-efc-compact] .phone .layout-hub > .ut-tile-transfer-market { height:170px; min-height:0 }\n.efc-button,.efc-quick { touch-action:manipulation; -webkit-user-select:none; user-select:none }\n.efc-quick:disabled { opacity:.65; cursor:default }\n.efc-storage { height:34px; margin:0 14px 0 8px; font-size:15px }\n";
document.head.append(css);
'use strict';
// Looks for the web app and the panel. Colours replace the web app's own base colours, artwork is drawn here.
const EasyThemes = (() => {
  // The web app's base colours, in the order used by every palette below.
  const base = ['14, 20, 27','21, 29, 41','29, 39, 47','35, 49, 68','32, 44, 61','35, 80, 90','53, 63, 81','53, 71, 81','158, 255, 198'];
  const svg = body => 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMax slice">' + body + '</svg>') + '")';
  const sky = (id, stops) => `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${stops.map((c,i) => `<stop offset="${i/(stops.length-1)}" stop-color="${c}"/>`).join('')}</linearGradient></defs><rect width="1920" height="1080" fill="url(#${id})"/>`;
  const rnd = seed => () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const stars = (n, seed, color = '#fff') => {
    const r = rnd(seed);
    return Array.from({length:n}, () => `<circle cx="${Math.round(r()*1920)}" cy="${Math.round(r()*560)}" r="${(0.7+r()*1.6).toFixed(1)}" fill="${color}" opacity="${(0.25+r()*0.6).toFixed(2)}"/>`).join('');
  };
  const peak = (x, y, w, h, rock, snow) => `<path d="M${x-w} ${y}L${x} ${y-h}L${x+w} ${y}Z" fill="${rock}"/><path d="M${x} ${y-h}l${w*.32} ${h*.32}l${-w*.13} ${-h*.03}l${-w*.09} ${h*.11}l${-w*.12} ${-h*.1}l${-w*.12} ${h*.08}l${-w*.18} ${-h*.06}Z" fill="${snow}"/>`;
  const fir = (x, y, h, tree, snow) => [0,1,2].map(i => {
    const top = y-h+i*h*.24, w = h*(.17+i*.09), low = top+h*.42;
    return `<path d="M${x} ${top}L${x+w} ${low}H${x-w}Z" fill="${tree}"/>` + (snow ? `<path d="M${x} ${top}l${w*.5} ${h*.21}l${-w*.3} ${-h*.04}l${-w*.22} ${h*.05}l${-w*.24} ${-h*.05}l${-w*.24} ${h*.04}Z" fill="${snow}"/>` : '');
  }).reverse().join('');
  const woods = (n, seed, y, size, tree, snow) => {
    const r = rnd(seed);
    return Array.from({length:n}, (_, i) => fir(Math.round((i+.2+r()*.6)*1920/n), Math.round(y+r()*30), Math.round(size*(.65+r()*.6)), tree, snow)).join('');
  };
  const hill = (y, color) => `<path d="M0 ${y}Q480 ${y-90} 960 ${y-10}T1920 ${y-40}V1080H0Z" fill="${color}"/>`;
  const glow = (x, y, r, color, o) => `<radialGradient id="g${x}${y}"><stop stop-color="${color}" stop-opacity="${o}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient><circle cx="${x}" cy="${y}" r="${r}" fill="url(#g${x}${y})"/>`;
  const beam = (x, w, color, o) => `<path d="M${x} 0h${w}l-620 1080h${-w}Z" fill="${color}" opacity="${o}"/>`;
  const lights = () => {
    const colors = ['#ffd36b','#ff6b5e','#7fe39a','#7cc4ff'];
    return `<g transform="translate(0 230)"><path d="M0 60Q240 150 480 70T960 70T1440 70T1920 60" fill="none" stroke="#0c1f19" stroke-width="4"/>` +
      Array.from({length:32}, (_, i) => {
        const x = 30+i*60, y = 78+Math.abs(Math.sin(x/480*Math.PI))*30;
        return glow(x, Math.round(y+12), 34, colors[i%4], .5) + `<circle cx="${x}" cy="${Math.round(y+12)}" r="7" fill="${colors[i%4]}"/>`;
      }).join('') + '</g>';
  };
  const list = {
    winter: {name:'Winter', snow:true, dots:['#16314f','#a9e4ff'],
      colors:['#0a1626','#0f2036','#15293f','#1d3a58','#19324e','#2b6388','#2b4766','#31566f','#a9e4ff'],
      art:() => svg(sky('s',['#081a33','#17426b','#5d9cc4','#cfe8f5']) + stars(90,7) + glow(1480,370,330,'#d9f1ff',.55) + '<circle cx="1480" cy="370" r="58" fill="#f2faff"/>' +
        peak(300,800,460,430,'#4b7ba0','#eaf6fd') + peak(1650,800,520,500,'#477699','#eaf6fd') + peak(960,810,560,360,'#5f92b5','#f3faff') +
        hill(800,'#b9d9ea') + woods(26,11,810,150,'#28536f','#e6f4fb') + hill(900,'#d9ecf6') + woods(13,5,950,260,'#173d57','#f4fbff') + hill(1010,'#f1f9fd'))},
    polar: {name:'Northern Lights', snow:false, dots:['#0d2b33','#74ffc7'],
      colors:['#07131a','#0b1c25','#112731','#153a45','#123039','#17655f','#24485a','#2a5560','#74ffc7'],
      art:() => svg(sky('s',['#030b18','#07243a','#0d4a50','#0a2a33']) + stars(130,21) +
        '<defs><filter id="b" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="38"/></filter></defs><g filter="url(#b)" fill="none" stroke-linecap="round">' +
        '<path d="M-80 420Q380 120 820 360T1980 180" stroke="#39f5a8" stroke-width="120" opacity=".55"/><path d="M-80 300Q520 40 1000 250T1980 60" stroke="#5cc8ff" stroke-width="80" opacity=".45"/><path d="M200 560Q800 300 1240 470T2000 330" stroke="#a66bff" stroke-width="90" opacity=".4"/></g>' +
        peak(420,900,520,330,'#0b2731','#2f6670') + peak(1500,900,600,390,'#0a232d','#2f6670') + hill(900,'#0c2a33') + woods(24,31,960,190,'#061820') + hill(1020,'#081f27'))},
    xmas: {name:'Christmas', snow:true, dots:['#7d1f2b','#ffd98a'],
      colors:['#140c10','#1f1218','#2b181f','#45202a','#381b24','#7a2431','#4a2a36','#5a3340','#ffd98a'],
      art:() => svg(sky('s',['#1c0b16','#4c1526','#8f2c34','#d98a68']) + stars(80,3,'#ffe9c4') + hill(800,'#7b4552') + woods(26,17,820,170,'#173b30','#d8e6e2') +
        hill(910,'#c9b3b9') + woods(12,9,970,280,'#0f2d25','#f2f6f4') + hill(1015,'#efe4e6') + lights())},
    night: {name:'Night', snow:false, dots:['#1a1430','#c4a6ff'],
      colors:['#0b0914','#120f1f','#1b172c','#2a2145','#221b39','#3f2d78','#312a4c','#3b335a','#c4a6ff'],
      art:() => svg(sky('s',['#07060f','#140f2a','#2a1a55']) + beam(700,190,'#8f5cff',.22) + beam(1080,60,'#d3b8ff',.35) + beam(1500,320,'#5a35c4',.28) + beam(2050,120,'#8f5cff',.25) + glow(1700,140,520,'#8f5cff',.35))},
    gold: {name:'Gold', snow:false, dots:['#2a2212','#ffd977'],
      colors:['#100d08','#19150d','#241e13','#3a2f1a','#2f2616','#6b5220','#443823','#524329','#ffd977'],
      art:() => svg(sky('s',['#0d0a06','#2a2010','#5a4318']) + beam(620,160,'#ffcf5a',.18) + beam(1000,50,'#fff0c2',.4) + beam(1420,360,'#b8862b',.25) + beam(2000,110,'#ffcf5a',.25) + glow(300,960,560,'#ffcf5a',.22))},
    original: {name:'Original', dots:['#151d29','#9effc6']}
  };
  const pick = id => Object.hasOwn(list,id) ? id : 'original';
  // Sets the colours on an html element. "Original" removes everything again.
  function apply(root, id, artwork) {
    const theme = list[pick(id)];
    base.forEach((_, i) => theme.colors ? root.style.setProperty('--efc-'+i,theme.colors[i]) : root.style.removeProperty('--efc-'+i));
    if (!artwork) return;
    if (theme.art) root.style.setProperty('--efc-bg',theme.art()); else root.style.removeProperty('--efc-bg');
    root.toggleAttribute('data-efc',!!theme.art);
    root.toggleAttribute('data-efc-snow',!!theme.snow);
  }
  // Lets the web app's own rules read the palette, with its original colour as fallback.
  const finder = new RegExp('rgba?\\((' + base.join('|') + ')(?:, ([\\d.]+))?\\)','g');
  const swap = value => value.replace(finder,(all, rgb, alpha) => {
    const color = `var(--efc-${base.indexOf(rgb)}, rgb(${rgb}))`;
    return alpha === undefined ? color : `color-mix(in srgb, ${color} ${+alpha*100}%, transparent)`;
  });
  const done = new WeakSet();
  function recolor(doc) {
    const walk = rules => {
      for (const rule of rules) {
        if (rule.cssRules?.length) walk(rule.cssRules);
        if (!rule.style) continue;
        for (const name of [...rule.style]) {
          if (name.startsWith('--efc')) continue;
          const value = rule.style.getPropertyValue(name);
          if (!value.includes('rgb') || value.includes('--efc')) continue;
          const next = swap(value);
          if (next !== value) rule.style.setProperty(name,next,rule.style.getPropertyPriority(name));
        }
      }
    };
    for (const sheet of doc.styleSheets) {
      if (done.has(sheet)) continue;
      try {
        if (!sheet.cssRules.length) continue;
        done.add(sheet);
        walk(sheet.cssRules);
      } catch {} // not readable or still loading
    }
  }
  const keys = ['theme','themeSet','xmasPick'];
  // December starts with the Christmas look. A choice made in December counts for that December only.
  function now(saved, date = new Date()) {
    if (date.getMonth() === 11) return saved?.xmasPick?.year === date.getFullYear() ? pick(saved.xmasPick.id) : 'xmas';
    return saved?.theme === 'xmas' && !saved.themeSet ? 'original' : pick(saved?.theme);
  }
  const choice = (id, date = new Date()) => date.getMonth() === 11 ? {xmasPick:{year:date.getFullYear(),id}} : {theme:id,themeSet:true};
  return {list, pick, apply, recolor, swap, keys, now, choice};
})();
globalThis.EasyThemes = EasyThemes;

'use strict';
globalThis.EasyReader = (() => {
  const num = raw => {
    const value = String(raw ?? '').trim();
    return /^(?:\d{1,7}|\d{1,3}(?:[., \u00a0\u202f]\d{3}){1,2})$/.test(value) ? Number(value.replace(/\D/g,'')) : 0;
  };
  const pointsHeading = /^(?:work area|arbeitsbereich|arbeitsfläche)$/i;
  const teamHeading = /^(?:challenge requirements|challenge-anforderungen|voraussetzungen|anforderungen)$/i;
  function detect(text) {
    const t = text.replace(/[\s\u00a0]+/g,' ');
    const work = /work area|arbeitsbereich|arbeitsfläche/i.exec(t);
    if (work && /points|punkte|auto.select|review selection|auswahl überprüfen|automatisch auswählen/i.test(t)) {
      const area = t.slice(Math.max(0,work.index-350),work.index+600);
      const scores = new Set();
      let goal = 0;
      for (const match of area.matchAll(/(\d{1,3}(?:[.,\u202f ]\d{3})+|\d+)\s*(?:\/|of|von)\s*(\d{1,3}(?:[.,\u202f ]\d{3})+|\d+)(?!\d)/gi)) {
        const used = num(match[1]), total = num(match[2]);
        if (total >= 100 && total <= 1000000 && used < total) {scores.add(total-used);goal = total;}
      }
      if (scores.size === 1) {
        const target = [...scores][0];
        const low = +(/(?:OVR|GES|Rating)\s*Min\.?\s*:?\s*(\d{2})\b/i.exec(t)?.[1] || 0);
        const high = +(/(?:OVR|GES|Rating)\s*Max\.?\s*:?\s*(\d{2})\b/i.exec(t)?.[1] || 0);
        return {type:'points',target,total:goal,min:low,max:high,label:target.toLocaleString('en-US')+' points needed'};
      }
      return null;
    }
    const requirements = /challenge requirements|challenge-anforderungen|voraussetzungen|anforderungen/i.exec(t);
    if (!requirements) return null;
    const r = t.slice(requirements.index,requirements.index+850);
    const size = +(r.match(/(?:number of players in (?:the )?squad|# (?:of )?players in (?:the )?squad|anzahl (?:der )?spieler im team|spieler im team)\D{0,15}(\d{1,2})\b/i)?.[1] || 0);
    const rating = +(r.match(/(?:team rating|squad rating|teamwertung|team-bewertung|team-gesamtrating)\D{0,15}(\d{2})\b/i)?.[1] || 0);
    const rare = +(r.match(/(?:rare players|seltene spieler)\D{0,15}(\d{1,2})\b/i)?.[1] || 0);
    const bronze = /(?:player quality|spielerqualität|spieler-qualität)\s*:?\s*(?:exactly|genau|exakt)?\s*bronze/i.test(r);
    const daily = /daily (?:reward )?login|tägliche[sr]? (?:login|anmeldung)/i.test(t) && bronze && size === 1 && !rare && !rating;
    if (!size || size > 11 || rare > size) return null;
    return {type:'team',size,rating,rare,bronze,daily,label:daily?'Daily Login · Bronze':size+' cards'+(rating?' · Rating '+rating:'')};
  }

  function visible(el) {
    if (!el || el.closest('[hidden],[aria-hidden=true]')) return false;
    const rect = el.getBoundingClientRect();
    return rect.bottom > 0 && rect.right > 0 && rect.top < innerHeight && rect.left < innerWidth &&
      getComputedStyle(el).visibility !== 'hidden' && el.getClientRects().length > 0;
  }
  function collect(doc) {
    const result = new Map(), duplicates = new Set();
    const rows = doc.querySelectorAll('.ut-item-list-row-view,.ut-item-view,.player.item,[data-item-id],[data-card-id]');
    for (const el of rows) {
      if (!visible(el) || el.closest('.transfer-market,.transfer-targets,.transfer-list,.concept,.conceptPlayer,[data-concept=true]')) continue;
      const root = el.closest('.ut-item-list-row-view') || el;
      const item = root.querySelector('.player.item,[data-item-id],[data-card-id]') || el;
      const get = selector => root.querySelector(selector)?.textContent?.trim();
      const attr = key => item.dataset[key] ?? root.dataset[key];
      const name = attr('playerName') || get('.playerName,.player-name,.name,.ut-item-name');
      const rating = num(attr('rating') || get('.rating,.overall,.ut-item-rating'));
      if (!name || name.length>90 || rating < 10 || rating>99) continue;
      const rawId = attr('itemId') || attr('cardId');
      const stable = !!rawId && /^[a-z0-9_-]{1,70}$/i.test(rawId);
      const id = 'ea-' + (stable ? rawId : name + '-' + rating);
      if (duplicates.has(id)) continue;
      const has = selector => root.matches(selector) || !!root.querySelector(selector);
      const flag = key => ['true','1'].includes(attr(key)) ? true : ['false','0'].includes(attr(key)) ? false : null;
      const inSquad = has('.inSquad,.in-squad,.isInSquad,.inActiveSquad,.in-squad-icon,.squadIcon,[title*="in squad" i],[aria-label*="in squad" i],[title*="im team" i],[data-in-squad=true],[data-in-squad="1"]') || flag('inSquad');
      const loan = !!(has('.loan,.loanPlayer,.loan-player,[data-loan=true]') || flag('loan'));
      const special = has('.special,.specialCard,.totw,.icon-card') ? true : flag('special') ?? (has('.gold,.silver,.bronze') ? false : null);
      const card = {id,stable,name,rating,inSquad,loan,special,rare:has('.rare') || flag('rare')===true,
        source:root.closest('.sbc-storage,[data-source=lager]')?'lager':root.closest('.unassigned,[data-source=offen]')?'offen':'club',
        points:num(attr('points') || get('.sbc-points,.points,.pointValue')?.replace(/\s*(?:points?|pkt\.?|punkte?)$/i,'')),cost:0,tradeable:flag('tradeable')};
      if (result.has(id)) {
        const prev = result.get(id);
        if (prev.root === root || prev.root.contains(root)) continue;
        result.delete(id);
        duplicates.add(id);
      } else result.set(id,{root,card});
      if (result.size>=1000) break;
    }
    return [...result.values()].map(entry=>entry.card);
  }
  function read(doc) {
    const challenge = detect(doc.body.innerText || doc.body.textContent);
    const pattern = challenge?.type==='points'?pointsHeading:teamHeading;
    const anchor = challenge && [...doc.querySelectorAll('h1,h2,h3,h4,.title,.heading,.header,span,div,label')].find(el=>
      el.childElementCount<=1 && pattern.test(el.textContent.trim()) && visible(el));
    const onClub = /(?:my club|mein verein|sbc storage|sbc-lager|unassigned|nicht zugewiesen)/i.test(doc.body.innerText || doc.body.textContent);
    return {anchor,view:{challenge,cards:challenge || onClub ? collect(doc) : []}};
  }
  return {detect,read};
})();

'use strict';
// Pure helpers: merge Web App snapshots into the saved club and turn them into solver cards.
globalThis.EasyStore = (() => {
  const HOUR = 3600000, DAY = 24 * HOUR;
  function valid(data) {
    const text = (v, n) => typeof v === 'string' && v.length <= n;
    const int = (v, max) => Number.isInteger(v) && v >= 0 && v <= max;
    const base = c => c && text(c.name, 120) && c.name && int(c.rating, 99) && c.rating >= 10 && int(c.points, 9999999);
    if (!data || !Array.isArray(data.cards) || !Array.isArray(data.squads) || !Array.isArray(data.offers)) return null;
    const list = v => Array.isArray(v) && v.length <= 40 && v.every(Number.isInteger);
    const q = data.challenge;
    const challenge = q && text(q.title, 160) && Array.isArray(q.slots) && q.slots.length > 0 && q.slots.length <= 11 && Array.isArray(q.reqs) && q.reqs.length <= 40 &&
      q.slots.every(s => Number.isInteger(s.pos) && text(s.name, 12)) &&
      q.reqs.every(r => Number.isInteger(r.key) && Number.isInteger(r.scope) && Number.isInteger(r.count) && list(r.values)) ? {...q, placed: (Array.isArray(q.placed) ? q.placed : []).slice(0, 11)
        .filter(p => base(p) && Number.isInteger(p.i) && int(p.def, 1e12) && /^ea-\d+$/.test(p.id) && list(p.pos) && list(p.groups))} : null;
    return {
      names: Object.fromEntries(['league','nation','team'].map(kind => [kind, Object.fromEntries(Object.entries(data.names?.[kind] || {})
        .filter(([id, name]) => /^\d{1,9}$/.test(id) && text(name, 80)).slice(0, 5000))])),
      challenge, full: data.full === true, stored: data.stored === true, progress: text(data.progress, 20) ? data.progress : '',
      total: int(data.total, 100000) ? data.total : null,
      cards: data.cards.slice(0, 20000).filter(c => base(c) && /^ea-\d+$/.test(c.id) && ['club','lager','offen'].includes(c.source)),
      squads: data.squads.slice(0, 200).filter(s => s && text(s.id, 40) && text(s.name, 120) && Array.isArray(s.ids)),
      offers: data.offers.slice(0, 1000).filter(o => base(o) && text(o.trade, 40) && int(o.cost, 99999999) && o.cost > 0 && int(o.at, 1e14))
    };
  }
  // "seen" holds the ids present in the previous snapshot of this page session.
  function mergeClub(previous, data, seen) {
    const cards = {...previous?.cards};
    const now = new Set(data.cards.map(c => c.id));
    const clubCards = data.cards.filter(c => c.source === 'club').length;
    const complete = data.full || (data.total !== null && clubCards >= data.total);
    const gone = [...seen].filter(id => !now.has(id));
    if (complete) {
      for (const [id, card] of Object.entries(cards)) if (['club','offen'].includes(card.source) && !now.has(id)) delete cards[id];
    }
    // SBC Storage was just read: what is not in it any more was used, maybe on another device.
    if (data.stored) for (const [id, card] of Object.entries(cards)) if (card.source === 'lager' && !now.has(id)) delete cards[id];
    // A few missing cards were used or sold. A mass disappearance is the Web App clearing its cache.
    if (gone.length <= 30 && gone.length * 2 < seen.size) for (const id of gone) delete cards[id];
    for (const card of data.cards) cards[card.id] = card;
    const squads = {...previous?.squads};
    if (data.squads.length > 1) for (const id of Object.keys(squads)) if (!data.squads.some(s => s.id === id)) delete squads[id];
    for (const s of data.squads) {
      const ids = s.ids.length ? s.ids : squads[s.id]?.ids || [];
      squads[s.id] = {name: s.name, active: s.active, ids};
    }
    const names = Object.fromEntries(['league','nation','team'].map(kind => [kind, {...previous?.names?.[kind], ...data.names?.[kind]}]));
    return {cards, squads, names, progress: data.progress || '', total: data.total ?? previous?.total ?? null};
  }
  function mergeOffers(previous, offers, now) {
    const all = {...previous};
    for (const o of offers) all[o.trade] = o;
    return Object.fromEntries(Object.entries(all).filter(([, o]) => now - o.at < DAY).slice(-2000));
  }
  function clubCards(club) {
    if (!club) return [];
    const squads = Object.values(club.squads || {});
    const used = new Set(squads.flatMap(s => s.ids));
    const known = squads.some(s => s.active && s.ids.length);
    return Object.values(club.cards || {}).map(c => ({...c, stable: true, inSquad: used.has(c.id) ? true : known ? false : null}));
  }
  // Player data for team SBCs, kept for all later SBCs.
  function mergeConcepts(previous, cards) {
    const all = {...previous};
    const int = (v, max) => Number.isInteger(v) && v >= 0 && v <= max;
    for (const c of (Array.isArray(cards) ? cards : []).slice(0, 4000)) {
      if (!int(c?.def, 1e12) || !c.def || typeof c.name !== 'string' || !c.name || c.name.length > 120 || !int(c.rating, 99) || c.rating < 10 || typeof c.special !== 'boolean' || !Array.isArray(c.pos)) continue;
      all[c.def] = {def: c.def, name: c.name, rating: c.rating, points: +c.points || 0, rare: c.rare === true, special: c.special, flag: +c.flag || 0, team: +c.team || 0, league: +c.league || 0, nation: +c.nation || 0, level: +c.level || 0, pos: c.pos.filter(Number.isInteger).slice(0, 12), groups: (c.groups || []).filter(Number.isInteger).slice(0, 40)};
    }
    return Object.fromEntries(Object.entries(all).slice(-12000));
  }
  const USUAL = {82: 700, 83: 800, 84: 950, 85: 1500, 86: 3000, 87: 5500, 88: 10000, 89: 16000, 90: 28000, 91: 45000};
  // Typical price of a rating: from offers seen today, otherwise a rough table.
  function estimate(market, now) {
    const seen = new Map(), specials = new Map();
    for (const o of Object.values(market || {})) {
      if (now - o.at >= DAY) continue;
      if (o.special === true) specials.set(o.flag, [...(specials.get(o.flag) || []), o]);
      if (o.special !== false) continue;
      if (!seen.has(o.rating)) seen.set(o.rating, []);
      seen.get(o.rating).push(o.cost);
    }
    for (const list of seen.values()) list.sort((a, b) => a - b);
    return c => {
      if (c.special) {
        // A little above the cheapest comparable offer, so that real offers win.
        const same = specials.get(c.flag) || [], equal = same.filter(o => o.rating >= c.rating);
        // Better than everything on offer: add 15 % per rating point.
        const above = equal.length || !same.length ? 0 : c.rating - Math.max(...same.map(o => o.rating));
        const from = Math.min(...(equal.length ? equal : same).map(o => o.cost)) * 1.15 ** above;
        return Math.round(Math.max(USUAL[c.rating] || 0, c.rating > 91 ? 90000 : 0, Number.isFinite(from) ? from * 1.15 : 15000) / 100) * 100;
      }
      const list = seen.get(c.rating) || [];
      if (list.length >= 4) return list[Math.floor(list.length * .3)];
      return USUAL[c.rating] || (c.rating > 91 ? 90000 : c.rating >= 75 ? 400 : c.rating >= 65 ? 300 : 250);
    };
  }
  // Up to three copies per card at prices seen today. With "pool", further players at an estimated price.
  function concepts(market, now, pool) {
    const groups = new Map();
    for (const o of Object.values(market || {})) {
      if (now - o.at >= DAY) continue;
      if (!groups.has(o.def)) groups.set(o.def, []);
      groups.get(o.def).push(o);
    }
    // Newer offers replace older ones of the same card.
    for (const [def, list] of groups) {
      const latest = Math.max(...list.map(o => o.at));
      groups.set(def, list.filter(o => latest - o.at < HOUR));
    }
    const guess = pool && estimate(market, now);
    const extra = Object.values(pool || {}).filter(c => !groups.has(c.def)).map(c => ({...c, id: 'concept-' + c.def + '-0', cost: guess(c), guess: true, source: 'markt', inSquad: false, tradeable: true}));
    return extra.concat([...groups.values()].flatMap(list => list.sort((a, b) => a.cost - b.cost).slice(0, 3).map((o, i) => ({
      id: 'concept-' + o.def + '-' + i, def: o.def, name: o.name, rating: o.rating, points: o.points, rare: o.rare,
      special: o.special, flag: o.flag, team: o.team, league: o.league, nation: o.nation, level: o.level, pos: o.pos, groups: o.groups, cost: o.cost, source: 'markt', inSquad: false, tradeable: true
    }))));
  }
  function status(club) {
    const cards = Object.values(club?.cards || {});
    const squads = Object.values(club?.squads || {});
    return {
      progress: club?.progress || '', cards: cards.length, club: cards.filter(c => c.source === 'club').length, total: club?.total ?? null,
      read: squads.filter(s => s.ids.length).length, unread: squads.filter(s => !s.ids.length).map(s => s.name || 'No name')
    };
  }
  return {valid, mergeClub, mergeOffers, mergeConcepts, clubCards, concepts, status};
})();

'use strict';
(() => {
  const host=document.createElement('div');
  host.style.cssText='all:initial!important;position:fixed!important;inset:0!important;z-index:2147483645!important;pointer-events:none!important';
  document.documentElement.append(host);
  const root=host.attachShadow({mode:'closed'});
  const style=document.createElement('style');
  style.textContent=`
    [hidden]{display:none!important}
    iframe,button{pointer-events:auto;position:fixed;box-sizing:border-box}
    button{display:flex;align-items:center;gap:7px;cursor:pointer;font:400 14px/1.2 UltimateTeam,"Segoe UI",sans-serif}
    button:focus-visible{outline:2px solid white;outline-offset:3px}
    #shade{position:fixed;inset:0;background:#05080bb8;pointer-events:auto}
    #quick,#concepts{height:34px;padding:0 14px;white-space:nowrap;border-radius:8px;font-weight:500;color:var(--efc-8,#ffc62f);background:color-mix(in srgb,var(--efc-8,#ffc62f) 16%,var(--efc-1,#151d29));border:1px solid color-mix(in srgb,var(--efc-8,#ffc62f) 55%,transparent)}
    #quick:hover,#concepts:hover{border-color:var(--efc-8,#ffc62f)}
    #quick.small{height:26px;padding:0 9px;font-size:12px}
    #quick.wide,#concepts{height:46px;justify-content:center;font-size:18px}
    #quick.half,#concepts{padding:0 4px;font-size:15px}
    #concepts{color:#16130a;background:var(--efc-8,#ffc62f)}
    iframe{left:50%;top:50%;transform:translate(-50%,-50%);width:min(430px,calc(100vw - 24px));height:min(640px,calc(100dvh - 24px));
      border-radius:16px;clip-path:inset(0 round 16px);border:0;color-scheme:dark;background:var(--efc-1,#151d29)}
  `;
  const shade=document.createElement('div'), quick=document.createElement('button');
  shade.id='shade';
  shade.hidden=true;
  quick.id='quick';
  quick.textContent='Auto Complete';
  quick.title='Plan with EasyFC';
  quick.hidden=true;
  const panel=document.createElement('iframe');
  panel.title='EasyFC · SBC planner';
  panel.hidden=true;
  let status=''; // how far the shopping list is, shown while the offers are open
  let pending=false; // offers are open, the plan waits in the hidden panel
  const url=chrome.runtime.getURL('panel.html');
  const origin=url.slice(0,url.lastIndexOf('/'));
  let loaded=false, last='', timer, requested=false, team=null;
  const shop=document.createElement('button');
  shop.id='concepts';
  shop.textContent='Buy Concepts';
  shop.hidden=true;
  root.append(style,shade,quick,shop);
  const local=chrome.storage?.local;
  function update() {
    timer=0;
    fit();
    const {view,anchor}=EasyReader.read(document);
    const title=document.querySelector('h1.title')?.textContent.trim();
    if (team && team.title===title && view.challenge?.type!=='points') {
      view.challenge={...view.challenge,type:'team',size:team.slots.length,label:title,team};
    }
    if (view.challenge) view.challenge.title=title || '';
    const key=JSON.stringify(view);
    if (loaded && (last!==key || requested)) {
      panel.contentWindow.postMessage({kind:'easy-fc-view',view,start:requested},origin);
      last=key;
      requested=false;
    }
    if (!view.challenge || !document.body.classList.contains('phone')) space(null);
    shop.hidden=true;
    quick.hidden=!panel.hidden || (!view.challenge && !pending);
    if (quick.hidden) return;
    quick.textContent=pending ? 'Back to plan'+(status ? ' · '+status : '') : 'Auto Complete';
    // Phone layout of the Web App: no side column, so the button gets its own place.
    const mobile=document.body.classList.contains('phone');
    if (pending) {
      quick.classList.remove('small','wide','half');
      quick.style.width=quick.style.height='';
      quick.style.left=Math.round((innerWidth-(quick.offsetWidth || 150))/2)+'px';
      quick.style.top=mobile ? '8px' : '46px';
      return;
    }
    if (mobile) return place(view.challenge,anchor);
    const box=anchor?.getBoundingClientRect();
    const small=view.challenge.type==='team';
    // Team SBC: a full-width button on top of the Web App's own button column.
    const column=small && [...document.querySelectorAll('.sbc-button-container')].find(e=>e.getBoundingClientRect().width>0);
    quick.classList.toggle('small',small && !column);
    quick.classList.toggle('wide',!!column);
    // With concepts in the squad there is a second button that leads to the shopping list.
    const open=(column && view.challenge.team?.placed || []).filter(p=>p.concept).length;
    const full=column ? column.getBoundingClientRect().width : 0, half=(full-8)/2;
    quick.classList.toggle('half',open>0);
    quick.style.width=column ? (open ? half : full)+'px' : '';
    if (column) {
      // Same height and same distance as the Web App's own buttons below.
      const own=[...column.children].map(e=>e.getBoundingClientRect()).filter(r=>r.height>0);
      const tall=Math.round(own[0]?.height || 46), gap=Math.round(own[1] ? own[1].top-own[0].bottom : 16);
      const room=tall+gap+'px';
      if (column.style.paddingTop!==room) column.style.paddingTop=room;
      const place=column.getBoundingClientRect();
      quick.style.height=tall+'px';
      quick.style.left=place.left+'px';
      quick.style.top=place.top+'px';
      shop.hidden=!open;
      shop.title='Buy '+open+(open===1 ? ' Concept' : ' Concepts');
      shop.style.cssText='width:'+half+'px;height:'+tall+'px;left:'+(place.left+half+8)+'px;top:'+place.top+'px';
      return;
    }
    quick.style.height='';
    const width=quick.offsetWidth || 150;
    let height=quick.offsetHeight || 34;
    let x=innerWidth-width-20, y=innerHeight-100;
    if (box) {
      const range=document.createRange();
      range.selectNodeContents(anchor);
      const text=range.getBoundingClientRect?.() || box;
      const right=text.right+10;
      const center=(box.top+box.bottom)/2;
      const mid=Math.round(center-height/2);
      // Sit in the same toolbar row, directly left of the Web App's own buttons.
      const row=small ? [] : [...document.querySelectorAll('button')].map(b=>b.getBoundingClientRect())
        .filter(r=>r.width>0 && r.left>right && Math.abs((r.top+r.bottom)/2-center)<16);
      // Height and distance follow those buttons, so that all of them form one line.
      row.sort((a,b)=>a.left-b.left);
      const gap=row[1] ? Math.max(6,Math.min(20,row[1].left-row[0].right)) : 10;
      const slot=row.length ? row[0].left-width-gap : 0;
      const hit=document.elementFromPoint?.(right+width/2,center);
      if (slot>=right) {
        x=slot;y=row[0].top;height=row[0].height;
        quick.style.height=height+'px';
      } else if (right+width<innerWidth && mid>=0 && (!hit || !hit.closest('button,input,select,a,[role=button]'))) {
        x=right;y=mid;
      } else if (box.top>38) {
        x=box.left;y=box.top-34;
      }
    }
    quick.style.left=Math.max(2,Math.min(innerWidth-width-4,x))+'px';
    quick.style.top=Math.max(2,Math.min(innerHeight-height,y))+'px';
  }
  // Free room for the button. The Web App uses the same box for all its pages, so the room goes away with the SBC.
  let spaced=null;
  function space(row,room='') {
    const old=spaced;
    if (old===row && (!row || row.style.paddingTop===room)) return;
    if (old && old!==row) old.style.paddingTop=old.style.boxSizing='';
    spaced=row;
    if (row) {row.style.boxSizing='border-box';row.style.paddingTop=room;}
    // The pitch measures its place only when the window changes.
    setTimeout(()=>window.dispatchEvent(new Event('resize')));
  }
  function place(challenge,anchor) {
    const open=(challenge.type==='team' && challenge.team?.placed || []).filter(p=>p.concept).length;
    // A row of its own with the same margin on both sides: above the pitch, or above "Work Area" and its buttons.
    let row=null;
    if (challenge.type==='team') row=document.querySelector('.squad-edit-icon') && document.querySelector('.ut-squad-overview')?.parentElement;
    else {
      row=anchor;
      while (row && row!==document.body && !row.querySelector('button')) row=row.parentElement;
      if (row===document.body) row=null;
    }
    space(row,challenge.type==='team' ? '66px' : '60px');
    let left=16, top=0, full=0;
    if (row) {
      const box=row.getBoundingClientRect();
      left=16;top=box.top+(challenge.type==='team' ? 10 : 0);full=innerWidth-32;
    }
    quick.hidden=!(full>120) || top<(challenge.type==='team' ? 20 : 60);
    shop.hidden=quick.hidden || !open;
    if (quick.hidden) return;
    const half=(full-8)/2;
    quick.classList.remove('small');
    quick.classList.add('wide');
    quick.classList.toggle('half',open>0);
    quick.style.height='';
    quick.style.width=(open ? half : full)+'px';
    quick.style.left=left+'px';
    quick.style.top=top+'px';
    shop.title='Buy '+open+(open===1 ? ' Concept' : ' Concepts');
    shop.style.cssText='width:'+half+'px;left:'+(left+half+8)+'px;top:'+top+'px';
  }
  // The panel uses the typeface the web app has already loaded.
  async function sendFonts() {
    const found=[];
    for (const sheet of document.styleSheets) {
      let rules=[];
      try {rules=[...sheet.cssRules];} catch {}
      for (const rule of rules) {
        if (rule.style?.getPropertyValue('font-family').replace(/["']/g,'')!=='UltimateTeam' || !rule.style.getPropertyValue('src') || rule.style.getPropertyValue('unicode-range')) continue;
        const file=rule.style.getPropertyValue('src').match(/url\(["']?([^"')]+)/)?.[1];
        const address=file && new URL(file,sheet.href || location.href);
        if (address?.origin===location.origin) found.push([rule.style.getPropertyValue('font-weight') || '400',address.href]);
      }
    }
    for (const [weight,address] of found) {
      try {
        const answer=await fetch(address);
        if (answer.ok) panel.contentWindow.postMessage({kind:'easy-fc-font',weight,data:await answer.arrayBuffer()},origin);
      } catch {} // the panel keeps its fallback font
    }
  }
  // Compact phone view: the page gets a wider layout and themes.css tightens lists and bars.
  let compact=true, before=null;
  function fit() {
    const on=compact && document.body.classList.contains('phone'), root=document.documentElement;
    if (root.hasAttribute('data-efc-compact')===on) return;
    root.toggleAttribute('data-efc-compact',on);
    const meta=document.querySelector('meta[name=viewport]');
    if (!meta) return;
    before??=meta.content;
    const scale=.86;
    meta.content=on ? 'width='+Math.round(Math.min(screen.width,screen.height)/scale)+', initial-scale='+scale+', minimum-scale='+scale+', maximum-scale='+scale+', user-scalable=no' : before+', minimum-scale=1.0';
  }
  local?.get(['roomy']).then(saved=>{compact=!saved.roomy;fit();}).catch(()=>{});
  function queue() { if (!timer) timer=setTimeout(update,160); }
  function toggle(visible,start=false) {
    requested=start;
    if (visible) pending=false;
    panel.hidden=!visible;
    shade.hidden=!visible;
    if (visible && !panel.isConnected) {
      panel.onload=()=>{loaded=true;last='';update();sendFonts();};
      panel.srcdoc=PAGE;
      root.append(panel);
    }
    update();
    if (!visible && !quick.hidden) quick.focus();
  }
  shade.onclick=()=>toggle(false);
  const command=message=>window.postMessage({kind:'easy-fc-command',...message},location.origin);
  quick.onclick=()=>{
    if (pending) {command({command:'back'});toggle(true);}
    else toggle(true,true);
  };
  shop.onclick=()=>toggle(true,'buy');
  window.addEventListener('message',e=>{
    if (e.origin===origin && e.source===panel.contentWindow && e.data==='easy-fc-close') toggle(false);
    if (e.origin===origin && e.source===panel.contentWindow && e.data?.kind==='easy-fc-command' && ['prices','open','insert'].includes(e.data.command)) command(e.data);
  });
  window.addEventListener('message',e=>{
    if (e.origin===origin && e.source===panel.contentWindow && e.data?.kind==='easy-fc-progress') status=String(e.data.text || '').slice(0,40);
    if (e.origin===origin && e.source===panel.contentWindow && e.data?.kind==='easy-fc-size' && e.data.height>0) {
      panel.style.height='min('+Math.ceil(e.data.height)+'px,calc(100dvh - 24px))';
      panel.style.width=e.data.wide ? 'min(900px,calc(100vw - 24px))' : '';
    }
  });
  document.addEventListener('keydown',e=>{
    if (e.key==='Escape' && !panel.hidden) toggle(false);
  });
  // Club sync: bridge.js reports what the Web App has loaded, this side stores it.
  local?.get(['eaConcepts']).then(all=>{if (!all.eaConcepts) command({command:'forgotten'});}).catch(()=>{});
  let warmed=false, saved=null, seen=new Set(), chain=Promise.resolve();
  function absorb(raw) {
    const data=EasyStore.valid(raw);
    if (!data) return;
    if (JSON.stringify(team)!==JSON.stringify(data.challenge)) {team=data.challenge;queue();}
    if (!local) return;
    chain=chain.then(async()=>{
      saved ??= await local.get(['eaClub','eaMarket']);
      const eaClub=data.cards.length ? EasyStore.mergeClub(saved.eaClub,data,seen) : saved.eaClub;
      if (data.cards.length) seen=new Set(data.cards.map(c=>c.id));
      const eaMarket=EasyStore.mergeOffers(saved.eaMarket,data.offers,Date.now());
      const change={};
      if (eaClub && JSON.stringify(eaClub)!==JSON.stringify(saved.eaClub)) change.eaClub=eaClub;
      if (JSON.stringify(eaMarket)!==JSON.stringify(saved.eaMarket||{})) change.eaMarket=eaMarket;
      if (!Object.keys(change).length) return;
      await local.set(change);
      Object.assign(saved,change);
    }).then(()=>{
      // Fetch prices ahead, at most every six hours, so that planning does not have to wait.
      if (warmed || data.progress!=='fertig') return;
      warmed=true;
      const newest=Math.max(0,...Object.values(saved?.eaMarket || {}).filter(o=>o.level===3).map(o=>o.at));
      if (Date.now()-newest>6*3600000) command({command:'warm'});
    }).catch(()=>{});
  }
  // Cards EA no longer has, for example because they were used on another device.
  function forget(ids) {
    if (!local) return;
    chain=chain.then(async()=>{
      saved ??= await local.get(['eaClub','eaMarket']);
      const cards={...saved.eaClub?.cards};
      for (const id of ids) delete cards[id];
      if (!saved.eaClub) return;
      const eaClub={...saved.eaClub,cards};
      await local.set({eaClub});
      saved.eaClub=eaClub;
    }).catch(()=>{});
  }
  window.addEventListener('message',e=>{
    if (e.source!==window || e.origin!==location.origin || e.data?.kind!=='easy-fc-concepts' || !local) return;
    chain=chain.then(async()=>{
      const old=(await local.get('eaConcepts')).eaConcepts;
      const eaConcepts=EasyStore.mergeConcepts(old,e.data.cards);
      if (JSON.stringify(old)!==JSON.stringify(eaConcepts)) await local.set({eaConcepts});
    }).catch(()=>{});
  });
  window.addEventListener('message',e=>{
    if (e.source===window && e.origin===location.origin && e.data?.kind==='easy-fc-club') absorb(e.data.data);
  });
  window.addEventListener('message',e=>{
    if (e.source!==window || e.origin!==location.origin || e.data?.kind!=='easy-fc-lookup' || !loaded) return;
    const {state,step,total,def,reason,open,gone,used,price}=e.data;
    if (Array.isArray(gone) && gone.length) forget(gone);
    // Wait until the offers found so far are stored.
    chain.then(()=>{
      if (state==='offen') {toggle(false);pending=true;update();}
      // Bought, sold out or too expensive: the plan comes back.
      if (state==='gekauft' || (pending && ['teuer','nicht-offen'].includes(state))) toggle(true);
      if (state==='eingesetzt' && !open) toggle(false);
      panel.contentWindow.postMessage({kind:'easy-fc-lookup',state,step,total,def,reason,open,gone,used,price},origin);
    });
  });
  let theme='original';
  function dress(id) {
    theme=EasyThemes.pick(id);
    if (theme!=='original') EasyThemes.recolor(document);
    EasyThemes.apply(document.documentElement,theme,true);
  }
  local?.get(EasyThemes.keys).then(saved=>{
    dress(EasyThemes.now(saved));
    // Styles that arrive late get the same treatment.
    for (const wait of [1500,5000]) setTimeout(()=>{if (theme!=='original') EasyThemes.recolor(document);},wait);
  }).catch(()=>{});
  chrome.storage?.onChanged?.addListener(changes=>{
    if (changes.roomy) {compact=!changes.roomy.newValue;fit();}
    if (EasyThemes.keys.some(key=>changes[key])) local.get(EasyThemes.keys).then(saved=>dress(EasyThemes.now(saved)));
    if (changes.eaConcepts && !changes.eaConcepts.newValue) command({command:'forgotten'});
    if (changes.eaClub && !changes.eaClub.newValue) {
      // A snapshot that was just being stored must not bring the old cards back.
      chain=chain.then(async()=>{
        saved=null;seen=new Set();
        if ((await local.get(['eaClub'])).eaClub) return local.remove(['eaClub']);
        window.postMessage('easy-fc-ready',location.origin);
      }).catch(()=>{});
    }
  });
  window.postMessage('easy-fc-ready',location.origin);
  const observer=new MutationObserver(queue);
  observer.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,
    attributeFilter:['class','hidden','aria-hidden','data-item-id','data-points','data-in-squad','data-loan','data-special','data-rating','data-tradeable']});
  window.addEventListener('resize',queue);
  document.addEventListener('scroll',queue,true);
  update();
})();

'use strict';
// Runs in the page's own context. It asks the Web App for the player's own
// club, storage and squads, then only watches. It looks up
// market prices, opens one card's offers or fills the open SBC. It never buys, bids or submits.
(() => {
  const offers = new Map();
  const HOUR = 3600000;
  let hooked = false, last = '', started = false, finished = false, progress = '';
  const attempt = f => { try { return f(); } catch { return undefined; } };
  const values = x => Object.values(x?.items?._collection ?? x?._collection ?? (Array.isArray(x) ? x : {}));
  function describe(item) {
    const flag = Number(attempt(() => item.rareflag)) || 0;
    const special = attempt(() => item.isSpecial());
    return {
      def: item.definitionId,
      name: String(item._staticData?.name || ''),
      rating: Number(item.rating) || 0,
      points: Math.max(0, Number(item.sbsScore) || 0),
      rare: flag > 0,
      special: typeof special === 'boolean' ? special : null,
      flag, team: Number(item.teamId) || 0, league: Number(item.leagueId) || 0, nation: Number(item.nationId) || 0,
      level: Number(attempt(() => item.getTier())) || 0,
      pos: [...(attempt(() => item.possiblePositions) || [])].filter(Number.isInteger).slice(0, 12),
      groups: [...(item.groups || [])].filter(Number.isInteger).slice(0, 40)
    };
  }
  function own(item, source) {
    const trade = attempt(() => item.isTradeable());
    return {
      ...describe(item), id: 'ea-' + item.id, source, cost: 0,
      tradeable: typeof trade === 'boolean' ? trade : null,
      loan: item.loans >= 0 || attempt(() => item.isLimitedUse()) === true,
      evo: attempt(() => item.isEnrolledInAcademy()) === true || attempt(() => item.isActiveInAcademy()) === true
    };
  }
  const usable = item => item?.type === 'player' && item.id > 0 && !item.concept;
  function hook() {
    const proto = typeof UTItemEntityFactory === 'function' && UTItemEntityFactory.prototype;
    const original = proto && proto.generateItemsFromAuctionData;
    if (hooked || typeof original !== 'function') return;
    hooked = true;
    proto.generateItemsFromAuctionData = function (...args) {
      const items = original.apply(this, args);
      attempt(() => {
        // Remember what is on offer, to notice when the player buys one of these.
        for (const item of items) if (!/^buynow$/i.test(String(item._auction?._bidState || ''))) recent.set(item.id, item);
        while (recent.size > 400) recent.delete(recent.keys().next().value);
        for (const item of items) {
          const auction = item._auction;
          if (item.type !== 'player' || auction?._tradeState !== 'active' || !(auction.buyNowPrice > 0) || !auction.tradeId) continue;
          offers.set(String(auction.tradeId), {...describe(item), trade: String(auction.tradeId), cost: auction.buyNowPrice, at: Date.now()});
        }
      });
      return items;
    };
  }
  // My Packs: equal packs become one tile with a count, and each tile gets a button that opens
  // one pack without the animation. A pack is only opened when the player taps a button.
  let stacked = false;
  function hookPacks() {
    if (stacked || typeof UTStoreView !== 'function' || typeof UTStoreViewController !== 'function' ||
      typeof UTPackAnimationViewController !== 'function' || typeof UTStorePackDetailsView !== 'function') return;
    const view = UTStoreView.prototype, page = UTStoreViewController.prototype;
    const {setPacks, generatePack} = view, {eOpenPack, presentViewController, showGoToUnassignedConfirmation} = page;
    if (![setPacks, generatePack, eOpenPack, presentViewController].every(f => typeof f === 'function')) return;
    stacked = true;
    // The Web App itself finds a pack by these two values, so packs that share them are interchangeable.
    const key = pack => pack.id + '|' + pack.tradable;
    const keys = new WeakMap();
    let counts = new Map(), quick = false, reached = false, pressed = null;
    view.setPacks = function (packs, ...rest) {
      const single = attempt(() => {
        const seen = new Map();
        const list = [...packs].filter(pack => {
          if (!pack?.isMyPack) return true;
          seen.set(key(pack), (seen.get(key(pack)) || 0) + 1);
          return seen.get(key(pack)) === 1;
        });
        counts = seen;
        return list;
      });
      return setPacks.call(this, single || packs, ...rest);
    };
    view.generatePack = function (pack, ...rest) {
      const before = this.storePacks.length, result = generatePack.call(this, pack, ...rest);
      attempt(() => {
        const tile = this.storePacks[before], open = tile?._btnOpen?.getRootElement(), root = tile?.getRootElement();
        if (!pack.isMyPack || !open || !root) return;
        const count = counts.get(key(pack)) || 1;
        if (count > 1) {
          const badge = document.createElement('b');
          badge.className = 'efc-count';
          badge.textContent = '×' + count;
          badge.title = count + ' of the same pack';
          tile._pack.getRootElement().append(badge);
        }
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'efc-quick';
        button.textContent = 'Quick Open';
        button.title = 'Open one pack without the animation';
        onTap(button, () => {
          button.disabled = true;
          button.textContent = 'Opening …';
          // Right after coming back the Web App still loads its packs and ignores taps. One tap waits for that, but opens one pack only.
          const until = Date.now() + 6000;
          const go = () => {
            const now = this.storePacks.find(t => t === tile) || this.storePacks.find(t => keys.get(t) === key(pack));
            reached = false;
            quick = true;
            pressed = button;
            try { if (now) now._triggerActions(UTStorePackDetailsView.Event.OPEN, {articleId: pack.id}); } finally { quick = false; }
            if (!reached && Date.now() < until && this.getRootElement()?.isConnected) return setTimeout(() => attempt(go), 200);
            if (reached !== 'opening') { button.disabled = false; button.textContent = 'Quick Open'; }
          };
          go();
        });
        keys.set(tile, key(pack));
        open.after(button);
      });
      return result;
    };
    page.eOpenPack = function (...args) {
      if (!this.isOpeningPack) {
        this.efcQuick = quick;
      }
      const result = eOpenPack.apply(this, args);
      if (quick) reached = this.isOpeningPack ? 'opening' : 'asked';
      if (quick && this.isOpeningPack) attempt(() => busy(this));
      return result;
    };
    // Shows on the buttons that a pack is being opened, until the Web App accepts taps again.
    function busy(controller) {
      const buttons = controller.getView().storePacks.map(tile => tile.getRootElement().querySelector('.efc-quick')).concat(pressed).filter(Boolean);
      for (const button of buttons) { button.disabled = true; button.textContent = 'Opening …'; }
      const since = Date.now(), timer = setInterval(() => {
        if (controller.isOpeningPack && Date.now() - since < 20000) return;
        clearInterval(timer);
        for (const button of buttons) { button.disabled = false; button.textContent = 'Quick Open'; }
      }, 150);
    }
    // Cards still wait in Unassigned: go there at once instead of asking first.
    if (typeof showGoToUnassignedConfirmation === 'function') page.showGoToUnassignedConfirmation = function (...args) {
      if (!this.efcQuick) return showGoToUnassignedConfirmation.apply(this, args);
      this.efcQuick = false;
      absorbTaps();
      this.gotoUnassigned();
      attempt(() => services.Notification.queue(['Clear these cards first. Then you can open the next pack.', 0]));
    };
    page.presentViewController = function (next, ...rest) {
      if (!this.efcQuick || !(next instanceof UTPackAnimationViewController) || typeof next.callback !== 'function') return presentViewController.call(this, next, ...rest);
      this.efcQuick = false;
      // Go straight to what the Web App does after its animation. Nothing is on screen that would need closing.
      absorbTaps();
      this.dismissViewController = (animated, done) => done?.();
      try { next.callback(); } finally { delete this.dismissViewController; }
    };
  }
  // Unassigned: a button that does what the Web App's own menu entry "store all in club" does.
  // Duplicates cannot be moved and stay where they are.
  let clubReady = false, listReady = false;
  function ownButton(text, title, className) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'efc-button ' + className;
    button.textContent = text;
    button.title = title;
    return button;
  }
  function hookUnassigned() {
    if (clubReady || typeof UTUnassignedItemsViewController !== 'function' || typeof UTUnassignedItemsViewModel !== 'function') return;
    const page = UTUnassignedItemsViewController.prototype, {updateItemSectionOptions, storeInClub, updateUntradeableDuplicateSectionOptions, confirmStoreUntradeablesTapped} = page;
    if (typeof updateItemSectionOptions !== 'function' || typeof storeInClub !== 'function') return;
    clubReady = true;
    page.updateItemSectionOptions = function (...args) {
      const result = updateItemSectionOptions.apply(this, args);
      attempt(() => {
        const head = this.getView().getSection(UTUnassignedItemsViewModel.SECTION.ITEMS).getRootElement().querySelector('.ut-section-header-view');
        const count = this.viewmodel.getMovableItems().length;
        head.querySelector('.efc-club')?.remove();
        if (!count) return;
        const button = ownButton('Send to Club (' + count + ')', 'Send all cards except duplicates to your club', 'efc-club');
        onTap(button, () => {
          button.disabled = true;
          // The Web App draws the list anew after success. After an error the button works again.
          setTimeout(() => { button.disabled = false; }, 5000);
          this.storeInClub();
        });
        head.querySelector('.title').after(button);
      });
      return result;
    };
    // The last card is gone: back to the packs, if the player came from there.
    const {renderView} = page;
    if (typeof renderView === 'function') page.renderView = function (...args) {
      const result = renderView.apply(this, args);
      attempt(() => {
        if (this.viewmodel.length > 0) this.efcHad = true;
        if (this.efcHad && !this.viewmodel.length) leave(this);
      });
      return result;
    };
    if (typeof updateUntradeableDuplicateSectionOptions !== 'function' || typeof confirmStoreUntradeablesTapped !== 'function') return;
    // The same for untradeable duplicates and the SBC storage, with the Web App's own question.
    page.updateUntradeableDuplicateSectionOptions = function (...args) {
      const result = updateUntradeableDuplicateSectionOptions.apply(this, args);
      attempt(() => {
        const head = this.getView().getSection(UTUnassignedItemsViewModel.SECTION.UNTRADABLEDUPLICATES).getRootElement().querySelector('.ut-section-header-view');
        const count = this.viewmodel.getUntradeableDuplicates().length;
        head.querySelector('.efc-storage')?.remove();
        if (!count) return;
        const button = ownButton('Send to SBC Storage (' + count + ')', 'Send untradeable duplicates to SBC Storage', 'efc-storage');
        onTap(button, () => {
          const used = repositories.Item.numItemsInCache(ItemPile.STORAGE), size = repositories.Item.getPileSize(ItemPile.STORAGE);
          if (used + count > size) {
            services.Notification.queue(['Not enough space in SBC Storage: ' + used + ' of ' + size + ' used.', 1]);
            return;
          }
          button.disabled = true;
          setTimeout(() => { button.disabled = false; }, 3000);
          this.confirmStoreUntradeablesTapped();
        });
        head.querySelector('.title').after(button);
      });
      return result;
    };
  }
  // The page of the last card may still be sliding away or loading, so this looks again for a few seconds.
  function leave(list) {
    if (list.efcLeaving) return;
    list.efcLeaving = true;
    const until = Date.now() + 8000, look = () => {
      let again = false;
      attempt(() => { again = backToPacks(list); });
      if (again && Date.now() < until) return setTimeout(look, 200);
      list.efcLeaving = false;
    };
    setTimeout(look, 250);
  }
  // True means: not yet, look again.
  function backToPacks(list) {
    if (!list.viewmodel || list.viewmodel.length > 0) return false;
    const nav = navigation(), pages = nav?.childViewControllers || [];
    // On a PC the list sits inside a page with two halves.
    const at = pages.findIndex(page => page === list || typeof UTUnassignedItemsSplitViewController === 'function' && page instanceof UTUnassignedItemsSplitViewController && page.listViewController === list);
    if (at < 1 || !(pages[at - 1] instanceof UTStoreViewController)) return false;
    if (at !== pages.length - 1 || document.querySelector('.ut-click-shield.showing')) return true;
    list.efcHad = false;
    absorbTaps();
    nav.popViewController(true);
    return false;
  }
  // Selling: a button below the prices that fills in the cheapest offer. Listing stays the player's own tap.
  function hookListing() {
    if (listReady || typeof UTQuickListPanelViewController !== 'function' || typeof UTCurrencyInputControl !== 'function') return;
    const page = UTQuickListPanelViewController.prototype, {renderView} = page;
    if (typeof renderView !== 'function') return;
    listReady = true;
    page.renderView = function (...args) {
      const result = renderView.apply(this, args);
      attempt(() => {
        const view = this.getView(), box = view.getRootElement().querySelector('.panelActions'), item = this.item;
        const old = box.querySelector('.efc-cheapest'), oldNote = box.querySelector('.efc-note');
        if (old && Number(old.dataset.id) === item?.id) return;
        old?.remove();
        oldNote?.remove();
        if (item?.type !== 'player') return;
        const button = ownButton('Set to Cheapest', 'Use the cheapest price on the transfer market', 'efc-cheapest');
        const note = document.createElement('small');
        note.className = 'efc-note';
        note.setAttribute('role', 'status');
        button.dataset.id = item.id;
        onTap(button, async () => {
          button.disabled = true;
          button.textContent = 'Searching …';
          note.textContent = '';
          const found = await lowest(item.definitionId).catch(() => null);
          button.disabled = false;
          button.textContent = 'Set to Cheapest';
          if (found?.price) {
            const kept = tags.get(item.definitionId)?.found?.before || null;
            tags.set(item.definitionId, {found: {...found, before: kept}, at: Date.now()});
          }
          if (this.item !== item || !button.isConnected) return;
          note.textContent = !found ? 'Could not get the price. Try again later.' : !found.price ? 'No offers right now. The price stays the same.' : setPrice(view, found);
        });
        box.append(button, note);
      });
      return result;
    };
  }
  // Buy Now gets the cheapest price, the start price one step less, so that no bid can win it for far less.
  function setPrice(view, found) {
    const buy = view._buyNowNumericStepper, bid = view._bidNumericStepper;
    const price = Math.max(buy.getMinValue(), Math.min(buy.getMaxValue(), found.price));
    view.setBuyNowValue(price);
    view.setBidValue(Math.max(bid.getMinValue(), UTCurrencyInputControl.getIncrementBelowVal(price)));
    const set = buy.getValue(), text = set.toLocaleString('en-US');
    if (set !== found.price) return 'Cheapest offer: ' + found.price.toLocaleString('en-US') + '. EA allows ' + (set > found.price ? 'at least ' : 'at most ') + text + '.';
    return found.exact ? 'Buy Now price is ' + text + ', the cheapest offer.' : 'Buy Now price is ' + text + '. There may be cheaper offers.';
  }
  // On a phone the Web App cancels the click at the end of a touch, so its own views never let one through.
  // Our buttons therefore react to the finger itself. Mouse and keyboard still use the click.
  function onTap(button, action) {
    let start = null;
    button.addEventListener('touchstart', event => {
      event.stopPropagation();
      const touch = event.touches.length === 1 ? event.touches[0] : null;
      start = touch && {x: touch.clientX, y: touch.clientY};
    }, {passive: true});
    button.addEventListener('touchmove', event => {
      const touch = event.touches[0];
      if (start && touch && Math.hypot(touch.clientX - start.x, touch.clientY - start.y) > 14) start = null;
    }, {passive: true});
    button.addEventListener('touchcancel', () => { start = null; });
    button.addEventListener('touchend', event => {
      event.stopPropagation();
      if (event.cancelable) event.preventDefault();
      if (start && !button.disabled) action();
      start = null;
    });
    button.onclick = () => { if (!button.disabled) action(); };
  }
  // Whoever keeps tapping while the page changes must not hit a button of the next page, such as Quick Sell.
  // Only fast taps on the very same spot are dropped. A tap anywhere else, or after a short pause, always counts.
  const lastTap = {x: 0, y: 0, at: 0};
  let guardUntil = 0, dropping = false;
  function absorbTaps() { guardUntil = Date.now() + 8000; }
  for (const type of ['touchstart', 'touchend', 'pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click']) window.addEventListener(type, event => {
    const point = event.touches?.[0] || event.changedTouches?.[0] || event, now = Date.now();
    if (!event.isTrusted) return;
    if (type === 'pointerdown' || type === 'touchstart' && now - lastTap.at > 30) {
      const near = Math.hypot(point.clientX - lastTap.x, point.clientY - lastTap.y) < 45;
      dropping = now < guardUntil && near && now - lastTap.at < 450;
      if (!dropping) guardUntil = guardUntil && now - lastTap.at < 450 && near ? guardUntil : 0;
      Object.assign(lastTap, {x: point.clientX, y: point.clientY, at: now});
    }
    if (!dropping) return;
    if (event.cancelable) event.preventDefault();
    event.stopImmediatePropagation();
  }, {capture: true, passive: false});
  const sleep = ms => new Promise(done => setTimeout(done, ms));
  const answer = observable => new Promise(done => {
    const timer = setTimeout(() => done(null), 12000);
    observable.observe({}, (_, result) => { clearTimeout(timer); done(result); });
  });
  const tell = message => window.postMessage({kind: 'easy-fc-lookup', ...message}, location.origin);
  const bought = [], recent = new Map();
  let watch = null, searching = false, searched = 0;
  const allSquads = () => values(repositories.Squad?.squads).flatMap(values);
  // Reads SBC Storage, which holds up to 100 cards. "stored" goes out with the next snapshot.
  let stored = false;
  async function readStorage(ask) {
    const found = [];
    for (const offset of [0, 91]) {
      const items = (await ask(() => services.Item.searchStorageItems(Object.assign(new UTSearchCriteriaDTO(), {type: 'player', count: 91, offset}))))?.items || [];
      found.push(...items);
      if (items.length < 91) break;
    }
    stored = true;
    return found;
  }
  // The same read requests the Web App sends when you open Club, Storage and Squads, with pauses.
  async function load() {
    const ask = async run => {
      const result = await answer(run());
      if (!result?.success) throw Error('Request refused');
      await sleep(1200 + Math.random() * 900);
      return result.response;
    };
    const criteria = offset => Object.assign(new UTSearchCriteriaDTO(), {type: 'player', count: 91, offset});
    try {
      progress = 'lädt';
      await readStorage(ask);
      // Responses repeat cards that are already cached, so advance by page size, not by item count.
      const total = () => Number(repositories.Item.club.clubStats?._collection?.players?.count) || 0;
      for (let offset = 0; offset < 12000; offset += 91) {
        const response = await ask(() => services.Club.search(criteria(offset)));
        if (!response?.items?.length || response.retrievedAll || (total() && offset + 91 >= total())) break;
      }
      const loaded = values(repositories.Item.club).filter(usable).length;
      finished = loaded > 0 && loaded >= total();
      if (!finished) throw Error('Club incomplete');
      await ask(() => services.Squad.requestSquadList());
      for (const squad of allSquads()) {
        if (squad._type !== 'DREAM_SQUAD' && squad._type !== 'REGULAR_SQUAD') continue;
        if ((squad._players || []).some(slot => slot?._item?.id > 0)) continue;
        await ask(() => services.Squad.requestSquadById(squad._id, squad._type));
      }
      progress = 'fertig';
    } catch { progress = 'unvollständig'; }
  }
  function begin() {
    if (started || typeof services === 'undefined' || typeof UTSearchCriteriaDTO !== 'function') return;
    // The active squad and first cards arrive with the login, so wait for them.
    if (!values(repositories.Item?.club).length || !allSquads().length) return;
    started = true;
    setTimeout(load, 2500);
  }
  function challenge() {
    const title = document.querySelector('h1.title')?.textContent.trim();
    if (!title) return null;
    const found = [];
    for (const set of values(services.SBC?.repository?.sets).concat(Object.values(services.SBC?.repository?.sets || {}))) {
      if (!set?.challenges || set.scoreRequirement > 0) continue;
      const list = [...new Set(values(set.challenges).concat(Object.values(set.challenges)))].filter(c => c?.eligibilityRequirements);
      for (const c of list) {
        if (c.squad && !(c.scoreRequirement > 0) && (c.name === title || (set.name === title && list.length === 1)) && !found.includes(c)) found.push(c);
      }
    }
    if (found.length !== 1) return null;
    const c = found[0], bricks = new Set([...(c.squad.simpleBrickIndices || []), ...(c.squad.customBrickIndices || [])]);
    const slots = c.squad._players.slice(0, 11).filter(s => !bricks.has(s.index))
      .map(s => ({i: Number(s.index), pos: Number(s.position?.typeId ?? -1), name: String(s.position?.typeName || '')}));
    const reqs = c.eligibilityRequirements.map(r => {
      const pairs = Object.entries(r.kvPairs?._collection ?? r.kvPairs ?? {});
      return {key: Number(pairs[0]?.[0] ?? -1), values: [pairs[0]?.[1]].flat().map(Number), scope: Number(r.scope), count: Number(r.count), combined: pairs.length !== 1, text: String(attempt(() => r.buildString()) || '').slice(0, 120)};
    });
    const placed = c.squad._players.slice(0, 11).filter(s => !bricks.has(s.index) && s._item?.definitionId > 0)
      .map(s => ({i: Number(s.index), id: 'ea-' + s._item.id, concept: s._item.concept === true, ...describe(s._item)}));
    return {title, slots, reqs, placed, or: c.eligibilityOperation === 'OR'};
  }
  // All market searches run one after another with a pause. After a refusal there is a long break.
  // Searches the player waits for go before quiet ones that only fetch prices ahead.
  let blocked = 0, working = false;
  const jobs = [];
  function market(criteria, pause = 1500, quiet = false) {
    return new Promise(done => {
      const job = {criteria, pause, quiet, done}, at = quiet ? -1 : jobs.findIndex(j => j.quiet);
      if (at < 0) jobs.push(job); else jobs.splice(at, 0, job);
      if (!working) work();
    });
  }
  async function work() {
    working = true;
    for (let job; (job = jobs.shift());) {
      job.done(await search(job.criteria).catch(() => null));
      const done = Date.now(), extra = Math.random() * 900;
      while (Date.now() - done < (jobs[0] && !jobs[0].quiet ? Math.min(job.pause, 1300) : job.pause) + extra) await sleep(50);
    }
    working = false;
  }
  async function search(criteria) {
      if (Date.now() < blocked) return null;
      attempt(() => services.Item.clearTransferMarketCache());
      const found = await answer(services.Item.searchTransferMarket(Object.assign(new UTSearchCriteriaDTO(), {type: 'player', count: 21, offset: 0, ...criteria}), 1));
      if (!found?.success) blocked = Date.now() + 900000;
      return found?.success ? found.data?.items || [] : null;
  }
  // Prices for points SBCs: eight searches. "quiet" runs in the background after the club has loaded.
  let loud = false;
  async function prices({team, quiet}) {
    if (team) {
      following = true;
      await loadPool();
      following = false;
      return tell({state: 'fertig'});
    }
    if (!quiet && !searching && Date.now() - searched < 20000) return tell({state: 'fertig'});
    if (!quiet) loud = true;
    if (searching) return;
    searching = true;
    const bands = [[350,650],[700,800],[850,1000],[1100,1300],[1400,1700],[1800,2300],[2400,3200],[3300,5000]];
    let failed = false;
    for (const [i, [minBuy, maxBuy]] of bands.entries()) {
      if (loud) tell({state: 'läuft', step: i + 1, total: bands.length});
      if (!await market({level: 'gold', minBuy, maxBuy}, loud ? 1300 : 3500, !loud)) { failed = true; break; }
      publish();
    }
    if (!failed) searched = Date.now();
    if (loud) tell({state: failed ? 'fehler' : 'fertig'});
    searching = loud = false;
  }
  // Player list for team SBCs from the Web App's own concept search. It has no prices and needs no market search.
  const pools = new Map();
  let following = false, active = 0;
  // Lists that were fetched lately are already stored in the extension, so they are not asked for again.
  const lists = {
    all: attempt(() => JSON.parse(localStorage.getItem('easy-fc-lists'))) || {},
    fresh: (key, hours) => Date.now() - (lists.all[key] || 0) < hours * HOUR,
    done(key) {
      lists.all[key] = Date.now();
      lists.save();
    },
    save: () => attempt(() => localStorage.setItem('easy-fc-lists', JSON.stringify(Object.fromEntries(Object.entries(lists.all).slice(-600))))),
    // The stored players were deleted, so everything has to be fetched again.
    clear() { lists.all = {}; pools.clear(); lists.save(); }
  };
  const isFresh = query => lists.fresh(JSON.stringify(query), query.rarities ? 12 : 168);
  async function fetchList(query) {
    const result = await answer(services.Item.searchConceptItems(Object.assign(new UTSearchCriteriaDTO(), {type: 'player', count: 91, offset: 0, rarities: [0, 1], ...query})));
    if (!result?.success) return false;
    const cards = (result.response?.items || []).filter(item => item.definitionId).map(describe);
    cards.forEach(learn);
    if (cards.length) window.postMessage({kind: 'easy-fc-concepts', cards}, location.origin);
    lists.done(JSON.stringify(query));
    return true;
  }
  // Special cards differ a lot in price, so look for the cheapest real offers. Within 8 % is close enough.
  async function specialPrice(flag, quiet) {
    if (lists.fresh('price-' + flag, 6) || [...offers.values()].some(o => o.flag === flag)) return;
    if (await lowest({rarities: [flag]}, 4, {quiet, step: .08})) lists.done('price-' + flag);
  }
  // Fetches what most team SBCs need while nobody is waiting for it.
  async function ahead() {
    const common = [{rarities: [3], _sort: 'asc'}, {rarities: [3]}, {level: 'gold', _sort: 'asc'}, ...[0, 1, 2, 3, 4, 5, 7, 9, 12].map(page => ({level: 'gold', offset: page * 91}))];
    for (const query of common) {
      while (active) await sleep(300);
      if (isFresh(query)) continue;
      if (!await fetchList(query)) return;
      await sleep(900 + Math.random() * 600);
    }
    await specialPrice(3, true);
    publish();
  }
  function loadPool() {
    const c = attempt(challenge);
    if (!c) return Promise.resolve();
    if (!pools.has(c.title)) pools.set(c.title, fetchPool(c).catch(() => pools.delete(c.title)));
    return pools.get(c.title);
  }
  // Special cards a requirement insists on, for example Team of the Week. Returns their rarities.
  function mustHave(c) {
    const flags = new Set(), mine = values(repositories.Item.club).filter(usable);
    for (const r of c.reqs) {
      if (r.combined || r.scope === 1 || !r.count) continue;
      if (r.key === 18 && !r.values.some(v => v < 2)) r.values.forEach(v => flags.add(v));
      if (r.key === 25) {
        const hit = mine.filter(i => (i.groups || []).some(g => r.values.includes(g)));
        if (hit.some(i => attempt(() => i.isSpecial()) === false)) continue;
        flags.add(3);
        hit.forEach(i => flags.add(Number(i.rareflag)));
      }
    }
    return [...flags].slice(0, 6);
  }
  function poolQueries(c) {
    const all = c.reqs.filter(r => r.count < 0 && !r.combined);
    const fits = level => all.every(r => r.key === 3 ? (r.scope === 1 ? level <= r.values[0] : r.scope === 2 ? level === r.values[0] : level >= r.values[0]) : r.key !== 17 || r.values.includes(level));
    const levels = [1, 2, 3].filter(fits).map(n => ['', 'bronze', 'silver', 'gold'][n]);
    const count = new Map();
    for (const item of values(repositories.Item.club)) if (usable(item)) count.set(item.nationId, (count.get(item.nationId) || 0) + 1);
    const nations = [...count].sort((a, b) => b[1] - a[1]).slice(0, 3).map(x => x[0]);
    const wanted = Math.max(0, ...c.reqs.filter(r => r.key === 19).map(r => r.values[0]));
    const list = mustHave(c).flatMap(flag => [{rarities: [flag], _sort: 'asc'}, {rarities: [flag]}]);
    for (const level of levels) {
      for (const r of c.reqs) {
        const field = {10: 'nation', 11: 'league', 12: 'club'}[r.key];
        if (field) for (const v of r.values.slice(0, 3)) list.push({level, [field]: v}, {level, [field]: v, _sort: 'asc'});
      }
      for (const nation of nations) list.push({level, nation, _sort: 'asc'});
      list.push({level, _sort: 'asc'});
    }
    // High team ratings need the upper end of the gold cards.
    if (wanted > 77 && levels.includes('gold')) for (let page = 0; page < (wanted > 85 ? 3 : 6); page++) list.push({level: 'gold', offset: page * 91});
    if (wanted > 77 && wanted < 84 && levels.includes('gold')) for (const page of [7, 9, 12]) list.push({level: 'gold', offset: page * 91});
    return list.slice(0, 32);
  }
  async function fetchPool(c) {
    const open = poolQueries(c).filter(query => !isFresh(query));
    // Prices and players come from different services, so both can be asked at the same time.
    const priced = Promise.all(mustHave(c).map(flag => specialPrice(flag)));
    active++;
    try {
      for (const [i, query] of open.entries()) {
        if (following) tell({state: 'läuft', step: i + 1, total: open.length});
        if (!await fetchList(query)) { pools.delete(c.title); break; }
        await sleep(120 + Math.random() * 130);
      }
      await priced;
    } finally { active--; }
    publish();
  }
  // Cheapest offer of one card on the player's own platform, exact after a few narrowing searches.
  const grid = n => n <= 1000 ? 50 : n <= 10000 ? 100 : n <= 50000 ? 250 : n <= 100000 ? 500 : 1000;
  async function lowest(wanted, rounds = 5, {quiet = false, step = 0, from = 0} = {}) {
    const def = typeof wanted === 'number' ? wanted : 0;
    let best = from, exact = false;
    for (let i = 0; i < rounds; i++) {
      const cut = best * (1 - step), max = !best ? 0 : step ? Math.min(best - grid(best), Math.floor(cut / grid(cut)) * grid(cut)) : best - grid(best);
      if (best && max < 150) { exact = true; break; }
      const items = await market({...(def ? {defId: [def]} : wanted), ...(max ? {maxBuy: max} : {})}, 900, quiet);
      if (!items) return null;
      const seen = items.filter(x => !def || x.definitionId === def).map(x => x._auction?.buyNowPrice).filter(x => x > 0);
      if (!seen.length) { exact = true; break; }
      best = Math.min(...seen);
      if (items.length < 20) { exact = true; break; }
    }
    return {price: best, exact};
  }
  // Shows that price above the actions of a tradeable card, wherever the Web App shows its details.
  const tags = new Map();
  // A small price history in this browser, for the trend.
  const history = {
    read: () => attempt(() => JSON.parse(localStorage.getItem('easy-fc-prices'))) || {},
    add(def, price) {
      const all = history.read(), old = Array.isArray(all[def]) ? all[def] : [];
      delete all[def];
      all[def] = [...old, [Date.now(), price]].slice(-12);
      attempt(() => localStorage.setItem('easy-fc-prices', JSON.stringify(Object.fromEntries(Object.entries(all).slice(-400)))));
      // Compare with the newest price that is at least an hour old.
      return old.filter(x => Date.now() - x[0] > HOUR).at(-1) || null;
    }
  };
  function extras(found, panel) {
    if (!found?.price) return '';
    const net = Math.floor(found.price * .95), text = ['After tax ' + net.toLocaleString('en-US')];
    const paid = Number((panel.querySelector('.boughtPriceValue')?.textContent || '').replace(/\D/g, ''));
    if (paid > 0) text.push((net >= paid ? 'Profit ' : 'Loss ') + Math.abs(net - paid).toLocaleString('en-US'));
    if (found.before) {
      const change = Math.round(100 * (found.price / found.before[1] - 1));
      text.push((change > 0 ? '▲ ' : change < 0 ? '▼ ' : '= ') + Math.abs(change) + '% since ' + new Date(found.before[0]).toLocaleDateString('en-US', {day: 'numeric', month: 'numeric'}));
    }
    return text.join(' · ');
  }
  let shownItem = 0, since = 0;
  function platform() {
    const name = String(attempt(() => services.User.getUser().getSelectedPersona().platform) || '');
    return /ps|playstation/i.test(name) ? 'PlayStation' : /xb/i.test(name) ? 'Xbox' : /pc/i.test(name) ? 'PC' : '';
  }
  function priceTag() {
    const panel = document.querySelector('.DetailPanel');
    const page = panel && attempt(currentPage);
    // On phones the details fill the whole page instead of the right half.
    const item = page && (attempt(() => page.rightController.getCurrentController().viewmodel.current()) || attempt(() => page.getCurrentController().viewmodel.current()) || attempt(() => page.viewmodel.current()));
    const old = document.querySelector('.efc-price');
    const market = /Search Results|Suchergebnisse/i.test(document.querySelector('h1.title')?.textContent || '') ||
      typeof UTMarketSearchResultsViewController === 'function' && !!attempt(() => page.getNavigationController().childViewControllers.some(v => v instanceof UTMarketSearchResultsViewController));
    if (!item || market || item.type !== 'player' || item.concept || attempt(() => item.isTradeable()) !== true) { old?.remove(); shownItem = 0; return; }
    const def = item.definitionId;
    if (shownItem !== item.id) { shownItem = item.id; since = Date.now(); }
    let known = tags.get(def);
    if (known && !known.busy && Date.now() - known.at > 600000) { tags.delete(def); known = null; }
    // Wait a moment so that scrolling through cards does not start searches.
    if (!known && Date.now() - since > 700) {
      known = {busy: true};
      tags.set(def, known);
      lowest(def).then(found => { if (found?.price) found.before = history.add(def, found.price); tags.set(def, {found, at: Date.now()}); }, () => tags.set(def, {found: null, at: Date.now()}));
    }
    const value = !known || known.busy ? '…' : !known.found ? 'not available' : !known.found.price ? 'no offers' : (known.found.exact ? '' : '≤ ') + known.found.price.toLocaleString('en-US');
    let box = old;
    if (!box || box.parentElement !== panel) {
      old?.remove();
      box = document.createElement('div');
      box.className = 'efc-price';
      const reload = document.createElement('button');
      reload.type = 'button';
      reload.textContent = '↻';
      reload.title = 'Check price again';
      onTap(reload, () => { const now = tags.get(Number(box.dataset.def)); if (now && !now.busy && Date.now() - now.at > 5000) tags.delete(Number(box.dataset.def)); });
      box.append(document.createElement('span'), document.createElement('strong'), reload, document.createElement('small'));
      panel.prepend(box);
    }
    box.dataset.def = def;
    const label = 'Lowest price' + (platform() ? ' · ' + platform() : '');
    if (box.children[0].textContent !== label) box.children[0].textContent = label;
    if (box.children[1].textContent !== value) box.children[1].textContent = value;
    const more = known && !known.busy ? extras(known.found, panel) : '';
    if (box.children[3].textContent !== more) box.children[3].textContent = more;
    box.classList.toggle('coins', /\d$/.test(value));
  }
  const currentPage = () => getAppMain().getRootViewController().getPresentedViewController().getCurrentViewController().getCurrentController();
  const navigation = () => currentPage().getNavigationController();
  const phone = () => typeof isPhone === 'function' && attempt(isPhone) === true;
  // Fast Buy: opens the offers of one card with the cheapest one already selected.
  // Buying stays a click on the Web App's own button.
  let opening = false;
  const priceOf = item => Number(item?._auction?.buyNowPrice) || 0;
  const onSale = item => item?._auction?._tradeState === 'active' && priceOf(item) > 0;
  async function openOffers(wish, round = 0) {
    const {def, guess, stop} = wish;
    let max = wish.max;
    try {
      if (opening) return;
      if (watch) closeOffers();
      opening = true;
      // Look first, so that nobody ends up on an empty page.
      const seen = guess ? [] : await market({defId: [def], maxBuy: max}, 900);
      let price = Math.min(...(seen || []).map(priceOf).filter(x => x > 0));
      if (seen && !seen.length) {
        const found = await lowest(def, 4);
        if (found && !found.price) return tell({state: 'nicht-offen', reason: 'leer', def});
        if (found) max = price = found.price;
      } else if (seen?.length > 20) {
        // More offers than one page holds: the cheapest one may be missing, so narrow it down.
        const found = await lowest(def, 4, {from: price});
        if (found?.price) price = found.price;
        max = price;
      }
      // Much more expensive than planned: ask in the plan before anything opens.
      if (stop > 0 && Number.isFinite(price) && price > stop) return tell({state: 'teuer', def, price});
      services.Item.clearTransferMarketCache();
      const criteria = Object.assign(new UTSearchCriteriaDTO(), {type: 'player', defId: [def], maxBuy: max});
      const view = phone() ? new UTMarketSearchResultsViewController() : new UTMarketSearchResultsSplitViewController();
      view.initWithSearchCriteria(criteria);
      const nav = navigation(), list = view._listController || view;
      const mine = watch = {def, view, nav, list, wish, round, item: null, below: attempt(currentPage)};
      attempt(() => list.onDataChange.observe(mine, (sender, data) => {
        // Only the first page that loads is chosen for the player, afterwards the list is theirs.
        if (watch !== mine || mine.item) return;
        if (data?.items?.length) attempt(() => select(mine));
        else reopen(mine);
      }));
      nav.pushViewController(view);
      tell({state: 'offen'});
    } catch { watch = null; tell({state: 'nicht-offen'}); }
    finally { opening = false; }
  }
  // Selects the cheapest offer like a tap on its row. On phones that opens its page with "Buy Now".
  function select(mine) {
    const pages = mine.list.paginationViewModel;
    const best = pages.getCurrentPageItems().filter(x => x.definitionId === mine.def && onSale(x)).sort((a, b) => priceOf(a) - priceOf(b))[0];
    if (!best) return false;
    const next = !!mine.item, top = mine.nav.childViewControllers?.at(-1);
    mine.item = best;
    if (next && phone() && top !== mine.view) {
      // The page of the lost offer is still open, so it shows the next one.
      const at = pages.getIndexByItemId(best.id);
      pages.setIndex(at);
      top.onIndexChange(at);
    } else mine.list._eRowSelected(null, null, {item: best});
    return true;
  }
  function reopen(mine) {
    closeOffers();
    if (mine.round < 2) openOffers(mine.wish, mine.round + 1);
    else tell({state: 'nicht-offen', reason: 'leer', def: mine.def});
  }
  // Somebody else was faster or the offer ran out: go to the next cheapest one.
  function checkOffer() {
    const mine = watch, auction = mine?.item?._auction;
    if (!auction || auction._tradeState === 'active' || /^(buynow|highest)$/i.test(String(auction._bidState || ''))) return;
    // Never change the card behind an open question or after the player went somewhere else.
    if (document.querySelector('.ea-dialog-view') || attempt(navigation) !== mine.nav) return;
    const top = mine.nav.childViewControllers?.at(-1);
    if (top !== mine.view && !(phone() && top?.viewmodel === attempt(() => mine.list.getIterator()))) return;
    attempt(() => services.Notification.queue(['That offer is gone. Here is the next one.', 1]));
    if (!attempt(() => select(mine))) reopen(mine);
  }
  function closeOffers() {
    const old = watch;
    watch = null;
    // Only leave the page this script opened itself.
    if (old) attempt(() => {
      // On phones the bought card has its own page on top of the offers.
      if (phone() && old.below && navigation() === old.nav && old.nav.childViewControllers.includes(old.view)) return old.nav.popToViewController(old.below, true);
      if (navigation() === old.nav && /Search Results|Suchergebnisse/i.test(document.querySelector('h1.title')?.textContent || '')) old.nav.popViewController(); });
  }
  // Sends a card the player just bought from Unassigned to the club. Duplicates have to stay there.
  async function stash(item) {
    const note = (text, type) => attempt(() => services.Notification.queue([text, type]));
    const name = item._staticData?.name || 'Card';
    if (attempt(() => item.isDuplicate()) === true) return note(name + ' is a duplicate and stays in Unassigned.', 1);
    await sleep(700);
    let moved = null;
    try { moved = await answer(services.Item.move(item, ItemPile.CLUB)); } catch {}
    if (moved?.success) note(name + ' is in your club.', 0);
    else note(name + ' is still in Unassigned.', 1);
  }
  async function checkPurchase() {
    for (const [id, item] of recent) {
      if (!/^buynow$/i.test(String(item._auction?._bidState || ''))) continue;
      recent.delete(id);
      bought.push(item);
      const planned = watch?.def === item.definitionId ? watch : null;
      await stash(item);
      if (planned && watch === planned) closeOffers();
      publish();
      if (planned) tell({state: 'gekauft', def: planned.def});
    }
  }
  // Puts the planned cards into the SBC that is open right now. Submitting stays with the player.
  async function insert({team, title, cards}) {
    const fail = (reason, more) => tell({state: 'nicht-eingesetzt', reason, ...more});
    try {
      const page = currentPage(), challengeId = page._challengeId || page._challenge?.id;
      const area = page.workAreaController || (page.viewModel?.selectItem ? page : null);
      if (team ? !page._squad || !challengeId : !area) return fail('seite');
      if (document.querySelector('h1.title')?.textContent.trim() !== title) return fail('seite');
      const R = repositories.Item;
      const piles = [['club', R.club], ['storage', R.storage], ['club', R.unassigned]];
      const all = new Map(bought.map(item => [item.id, {item, tab: 'club'}]));
      const collect = () => { for (const [tab, pile] of piles) for (const item of values(pile)) if (usable(item)) all.set(item.id, {item, tab}); };
      collect();
      // Not in the Web App's memory: ask EA before giving up. The club may still be loading.
      const lost = () => cards.filter(c => c.id && !all.has(c.id));
      if (lost().length) {
        const ask = async run => {
          const result = await answer(run());
          if (!result?.success) throw Error('Request refused');
          return result.response;
        };
        try {
          for (const item of await readStorage(ask)) if (usable(item)) all.set(item.id, {item, tab: 'storage'});
          collect();
          const defs = [...new Set(lost().map(c => c.def).filter(Boolean))];
          if (defs.length) {
            const found = await ask(() => services.Club.search(Object.assign(new UTSearchCriteriaDTO(), {type: 'player', count: 91, offset: 0, defId: defs})));
            for (const item of found?.items || []) if (usable(item)) all.set(item.id, {item, tab: 'club'});
            collect();
          }
        } catch { return fail('laden'); }
        if (currentPage() !== page) return fail('seite');
      }
      const taken = new Set(allSquads().filter(s => !s._isSBC && !s._isTOTW && s._type !== 'DRAFT_SQUAD').flatMap(s => (s._players || []).map(p => p?._item?.id)).filter(id => id > 0));
      const gone = lost().map(c => 'ea-' + c.id), used = cards.filter(c => c.id && taken.has(c.id)).map(c => 'ea-' + c.id);
      if (gone.length || used.length) return fail('karte', {gone, used});
      const planned = new Set(cards.filter(c => c.id).map(c => c.id));
      const missing = [...new Set(cards.filter(c => team && c.concept).map(c => c.def))], ideas = new Map();
      if (missing.length) {
        const result = await answer(services.Item.searchConceptItems(Object.assign(new UTSearchCriteriaDTO(), {type: 'player', count: 91, offset: 0, defId: missing})));
        for (const item of result?.response?.items || []) ideas.set(item.definitionId, item);
      }
      const picked = cards.map(c => {
        if (c.concept) return ideas.has(c.def) && team ? {item: ideas.get(c.def), slot: c.slot} : null;
        let hit = c.id && all.get(c.id);
        if (!c.id) {
          const same = [...all.values()].filter(x => x.item.definitionId === c.def && !planned.has(x.item.id) && !taken.has(x.item.id));
          hit = same.find(x => bought.includes(x.item)) || same[0];
          if (hit) planned.add(hit.item.id);
        }
        return hit && !taken.has(hit.item.id) ? {...hit, slot: c.slot} : null;
      });
      if (!picked.length || picked.some(x => !x)) return fail('karte');
      if (team) {
        const squad = page._squad, list = page._set.challenges;
        const current = Object.values(list?._collection ?? list).find(c => c.id === challengeId);
        const bricks = new Set([...(squad.simpleBrickIndices || []), ...(squad.customBrickIndices || [])]);
        const players = squad._players.map(p => bricks.has(p.index) ? p._item : null);
        for (const x of picked) players[x.slot] = x.item;
        const before = squad._players.map(p => p._item?.definitionId > 0 || bricks.has(p.index) ? p._item : null);
        squad.setPlayers(players, true);
        // The Web App itself has the last word: a full team that misses a requirement is taken out again.
        const full = picked.length === Math.min(11, squad._players.length) - bricks.size;
        if (full && attempt(() => current.meetsRequirements()) === false) {
          squad.setPlayers(before, true);
          return fail('regeln');
        }
        const saved = await answer(services.SBC.saveChallenge(current));
        if (!saved?.success) return fail('ea');
      } else {
        const model = area.viewModel;
        model.clearSelection();
        for (const {item, tab} of picked) {
          model._itemEntityMap.set(item.id, item);
          model._itemScoreMap.set(item.id, item.sbsScore);
          model._itemTabMap.set(item.id, tab);
          if (model.isItemSelectable(item)) model.selectItem(item);
        }
        const complete = model.getSelectedCount() === picked.length;
        if (!complete) model.clearSelection();
        for (const step of ['_refreshCurrentPage', '_refreshSelectionControls', '_updateProgressBar']) attempt(() => area[step]());
        if (!complete) return fail('ea');
      }
      publish();
      tell({state: 'eingesetzt', open: missing.length});
    } catch { fail('ea'); }
  }
  const names = {league: {}, nation: {}, team: {}};
  function learn(card) {
    if (typeof UTLocalizationUtil === 'undefined') return;
    const L = services.Localization;
    for (const [kind, read] of [['league', UTLocalizationUtil.leagueIdToName], ['nation', UTLocalizationUtil.nationIdToName], ['team', UTLocalizationUtil.teamIdToAbbr15]]) {
      const id = card[kind];
      if (!id || names[kind][id]) continue;
      const name = attempt(() => read.call(UTLocalizationUtil, id, L));
      if (typeof name === 'string' && name) names[kind][id] = name.slice(0, 80);
    }
  }
  function snapshot() {
    if (typeof repositories === 'undefined' || !repositories.Item?.club) return null;
    const R = repositories.Item;
    const cards = [];
    for (const [pile, source] of [[R.club, 'club'], [R.storage, 'lager'], [R.unassigned, 'offen']]) {
      for (const item of values(pile)) if (usable(item)) cards.push(own(item, source));
    }
    cards.forEach(learn);
    offers.forEach(learn);
    const squads = [];
    for (const group of values(repositories.Squad?.squads)) {
      for (const squad of values(group)) {
        if (squad._isSBC || squad._isTOTW || squad._type === 'DRAFT_SQUAD') continue;
        const ids = (squad._players || []).map(slot => slot?._item?.id).filter(id => id > 0).map(id => 'ea-' + id);
        squads.push({id: String(squad._id), name: String(squad._name || ''), active: squad._isActive === true, ids});
      }
    }
    for (const [key, offer] of offers) if (Date.now() - offer.at > HOUR) offers.delete(key);
    const total = Number(R.club.clubStats?._collection?.players?.count);
    return {names, progress, full: finished, stored, challenge: attempt(challenge) || null, cards, squads, total: total > 0 ? total : null, offers: [...offers.values()].slice(-1000)};
  }
  function publish() {
    hook();
    attempt(hookPacks);
    attempt(hookUnassigned);
    attempt(hookListing);
    attempt(begin);
    const data = attempt(snapshot);
    if (!data || (!data.cards.length && !data.offers.length)) return;
    const text = JSON.stringify(data);
    if (text === last) return;
    last = text;
    finished = stored = false;
    window.postMessage({kind: 'easy-fc-club', data}, location.origin);
  }
  window.addEventListener('message', event => {
    if (event.source !== window) return;
    if (event.data === 'easy-fc-ready') { last = ''; publish(); }
    const c = event.data?.kind === 'easy-fc-command' ? event.data : null;
    if (c?.command === 'prices') prices(c);
    if (c?.command === 'warm') prices({quiet: true});
    if (c?.command === 'forgotten') lists.clear();
    if (c?.command === 'open' && Number.isInteger(c.def) && Number.isInteger(c.max) && c.max > 0) openOffers({def: c.def, max: c.max, guess: !!c.guess, stop: Number(c.stop) || 0});
    if (c?.command === 'insert' && Array.isArray(c.cards) && c.cards.length <= 30) insert(c);
    if (c?.command === 'back') { closeOffers(); publish(); }
  });
  setInterval(publish, 2000);
  // A newly opened SBC is reported at once, not only with the next full snapshot.
  let rules = 'null';
  setInterval(() => {
    const now = JSON.stringify(attempt(challenge) || null);
    if (now === rules) return;
    rules = now;
    publish();
  }, 300);
  setInterval(checkPurchase, 400);
  setInterval(() => attempt(checkOffer), 400);
  setInterval(() => attempt(priceTag), 400);
  let prepared = false;
  setInterval(() => {
    if (progress !== 'fertig') return;
    attempt(loadPool);
    if (!prepared) { prepared = true; ahead().catch(() => {}); }
  }, 1000);
  publish();
})();

})();
