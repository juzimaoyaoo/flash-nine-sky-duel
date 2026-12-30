<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; frame-src 'self' file:; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'">
<title>Flash Nine · Crowd Final</title>
<style>
*{box-sizing:border-box}body{--ice:#74e8ff;--hot:#ff9a71;--sun:#ffe479;--mint:#77ffd1;--dim:#b3c4e0;--edge:#374f75;--base:#070f26;--team:var(--ice);margin:0;min-height:100vh;background:radial-gradient(ellipse 58% 72% at 75% 30%,#193b76,transparent),linear-gradient(128deg,#09122c,#081937 56%,#050b1e);color:#f6faff;font:16px/1.42 system-ui,sans-serif;font-variant-numeric:tabular-nums}
body.orange{--team:var(--hot)}button,a,input{font:inherit;color:inherit}button,a{cursor:pointer;touch-action:manipulation}
button,a.link,input{border:1px solid #59709a;border-radius:11px;background:#112445;display:inline-flex;align-items:center;justify-content:center;min-height:45px;text-decoration:none;padding:9px 16px;font-weight:730}a{color:var(--ice)}button:hover:not(:disabled),a.link:hover{border-color:var(--ice);filter:brightness(1.15)}
button:disabled{opacity:.47;cursor:default}button.sun{background:var(--sun);color:#081b38;border-color:var(--sun)}
:focus-visible{outline:3px solid white;outline-offset:4px}button:active:not(:disabled){transform:translateY(2px)}
[hidden]{display:none!important}p,h1,h2,figure{margin:0}p{color:var(--dim)}.wrap{max-width:1150px;margin:auto;padding:0 32px 34px}
header,.strip,.row,footer,.bar,.seatline{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}header{min-height:80px;border-bottom:1px solid var(--edge);padding:12px 0}
.brand{font-size:25px;font-weight:950;letter-spacing:-1.6px;font-style:italic}.brand em{color:var(--ice)}
small,.tag,.mode{font-size:12px;letter-spacing:1.45px;font-weight:800;text-transform:uppercase}.mode{color:var(--mint)}.mode:before{content:"";display:inline-block;height:8px;width:8px;border-radius:50%;background:currentColor;box-shadow:0 0 16px;margin-right:9px}
.mode.warn,#message{color:#ffb695}#message:empty{display:none}#message{margin-top:15px;font-weight:650}
#host{padding:16px 0;border-bottom:1px solid var(--edge)}#host p{font-size:14px;margin-top:8px}.strip{justify-content:flex-start;gap:9px}input{color:var(--sun);font:700 20px ui-monospace,monospace;letter-spacing:2px;width:135px;text-align:center;background:#040c20}
#host label{font-size:13px;color:var(--dim);font-weight:750}#host select{color:white;background:#152e58;padding:10px;border-radius:10px;font:650 15px system-ui;border:1px solid #59709a;min-height:45px}
main{display:grid;grid-template-columns:1fr 1.15fr;gap:55px;align-items:center;padding:29px 0 30px}.lead{position:relative;min-width:0}
h1{font-weight:920;font-style:italic;letter-spacing:-.056em;line-height:.98;font-size:clamp(42px,5vw,72px);margin:17px 0;color:var(--team);text-transform:uppercase;text-wrap:balance}
#cue{font-size:clamp(15px,1.5vw,19px);color:#e8efff;max-width:38ch;line-height:1.45}
#trace{max-height:175px;margin:2px 0;width:100%;height:auto;overflow:visible}#trace .jet{animation:drift 4s ease-in-out infinite alternate;transform-origin:center}#trace .delay{animation-delay:-3s}
@keyframes drift{0%{translate:-4px 0}100%{translate:9px -6px}}@media(prefers-reduced-motion:reduce){*{animation:none!important}}
.tag{color:var(--sun)}#score{font-size:18px;font-weight:780;display:flex;align-items:baseline;gap:16px;margin:12px 0}#score strong{font-size:25px;color:var(--ice)}#score strong+strong{color:var(--hot)}
details{margin-top:16px;border-top:1px solid var(--edge);padding-top:12px}summary{cursor:pointer;font-weight:720;color:var(--ice)}details p{font-size:15px;margin-top:8px}
.deck{padding:20px;background:#081633cc;border:1px solid #5273a4;border-radius:22px;box-shadow:0 18px 70px #0002}#tiles{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:16px 0}
.tile{position:relative;display:grid;justify-items:center;min-height:109px;padding:8px 3px;background:linear-gradient(160deg,#1a325a,#0d1c37);border:2px solid #3b557e;border-radius:14px;line-height:1.22}
.tile .no{position:absolute;top:8px;left:9px;color:var(--dim);font:700 13px ui-monospace,monospace}
.icon{height:33px;width:36px;display:block}.tile strong{font-size:17px;font-weight:840}.tile span:last-child{color:#c2d4ef;font-size:13px;font-weight:600}
.tile[aria-pressed=true]{background:#143c49;border-color:var(--mint)}.tile[aria-pressed=true]:after{content:'✓';color:var(--mint);position:absolute;right:7px;top:5px;font-size:18px;font-weight:900}
.gold{color:var(--sun)}.bank{color:var(--mint)}.bar{gap:10px;flex-wrap:nowrap}.bar button{min-height:52px}#lock{flex:1;font-size:18px}#note{font-size:14px;margin-top:13px}#count{color:var(--sun);font-size:16px;font-weight:800}
#wait,#empty{text-align:center;padding:52px 16px}.big{font-size:66px;line-height:1.15;color:var(--sun);font-weight:900;letter-spacing:-3px;margin:10px auto}
#wait p{max-width:30ch;margin:12px auto 22px}#seat{display:inline-block}#winners{max-height:360px;overflow:auto;margin-top:13px}
.seatline{display:grid;grid-template-columns:36px minmax(63px,1fr) 1.4fr 70px;padding:12px 9px;border-top:1px solid var(--edge);gap:6px;font-size:15px}
.seatline.mine{background:#234367}.seatline.win{color:var(--sun)}.seatline strong{text-align:right;font-size:20px}.seatline button{min-height:36px;padding:5px 7px;font-size:15px}
#review{border-top:1px solid var(--edge);padding-top:12px;margin-top:12px;font-size:15px}#review b{color:var(--mint)}
#actions{display:flex;gap:10px;align-items:center;flex-wrap:wrap}footer{border-top:1px solid var(--edge);padding-top:17px;color:var(--dim);font-size:14px}#reveal{background:var(--mint);border-color:var(--mint);color:#06172b}
iframe{border:0;width:100%;aspect-ratio:16/9;display:block;margin:13px auto}#flight{padding:8px 0 0}#flight p{font-size:14px}
@media(max-width:830px){main{grid-template-columns:1fr;gap:17px;padding:21px 0}.wrap{max-width:570px;padding:0 16px 24px}header{min-height:58px}.deck{padding:14px}#trace{display:none}.brand{font-size:20px}.mode{font-size:10px;letter-spacing:.7px}h1{font-size:38px;margin:8px 0}#score{margin:8px 0 0;gap:12px}#score strong{font-size:19px}#cue{max-width:none}.tile{min-height:98px}.tile strong{font-size:15px}.tile .no{font-size:11px;left:5px;top:6px}.tile span:last-child{font-size:12px}.icon{height:27px;width:28px}#tiles{gap:7px;margin:11px 0}.strip{gap:7px}#host button,#host a.link,#host input{font-size:14px;padding:8px 11px;min-height:43px}#host input{width:111px}details{margin-top:11px;padding-top:8px}#host select{font-size:13px}.seatline{font-size:13px;grid-template-columns:27px 1fr 1fr 59px}.seatline strong{font-size:16px}.deck small{font-size:11px}.tile[aria-pressed=true]:after{font-size:15px;right:3px}}
@media(max-width:375px){.wrap{padding:0 9px 22px}.tile{min-height:89px}.brand{font-size:18px}.tile .no{font-size:10px}.icon{width:24px}.deck{padding:11px}.bar button{padding:9px 11px}}
</style>
<div class=wrap>
<header><div class=brand>FLASH <em>NINE</em>　/　CROWD FINAL</div><span id=mode class=mode>Local rehearsal</span></header>
<section id=host hidden aria-label="Booth controls">
<div class=row><div class=strip id=setup>
<label for=code>Race</label><input id=code value="0022341" inputmode=numeric maxlength=7 autocomplete=off aria-label="Seven digit race">
<select id=fixture aria-label="Practice race"><option value="0022341">Film race</option><option value="0002112">Twin 1A</option><option value="0002794">Twin 1B</option><option value="0001936">Twin 2A</option><option value="0002090">Twin 2B</option></select>
<button id=captured hidden>Use last race</button><button class=sun id=open>Open round</button></div>
<div id=actions><button id=race>Fly a new race</button><button id=reveal hidden>Reveal scores</button><a class=link id=join target="_blank" rel="noopener" hidden>Open fan screen ↗</a></div></div>
<p id=hostnote></p><div id=flight hidden><p>Finish nine gates. The booth keeps the code until you open the next round.</p><div id=pit></div></div>
</section>
<p id=message role=alert></p>
<details id=previous hidden><summary id=lastlabel>Previous results</summary><div id=history style="max-height:210px;overflow:auto"></div></details>
<main>
<div class=lead>
<div class=tag id=tag>THE CROWD GETS THE LAST MOVE</div>
<h1 id=head>Turn a loss around.</h1><p id=cue>Play the race from the other side. Find the smallest change that puts your jet in front.</p>
<svg id=trace viewBox="0 0 480 160" fill="none" aria-hidden="true"><defs>
<linearGradient id=t1><stop stop-color="#43d7ff" stop-opacity="0"/><stop offset="1" stop-color="#73ebff"/></linearGradient>
<linearGradient id=t2><stop stop-color="#ff994f" stop-opacity="0"/><stop offset="1" stop-color="#ffbd72"/></linearGradient>
<path id=plane d="M-55 -8L-38 -5L-59 -34L-49 -35L-14 -14L27 -10L55 0L27 10L-14 14L-49 35L-59 34L-38 5L-55 8Z"/>
<g id=body><use href="#plane" stroke="#f2faff" stroke-width="2"/><path d="M-21 -3L9 -7L38 0L9 7L-21 3Z" fill="#edfeff"/><path d="M-7 0L10 -4L22 0L10 4Z" fill="#101f3d"/><path d="M-46 -30L-30 -6L-5 -9ZM-46 30L-30 6L-5 9Z" fill="#0a2869"/></g></defs>
<g stroke="#77b6ff" opacity=".26" stroke-dasharray="3 9"><path d="M0 40H468M0 80H460M0 120H460"/></g>
<g class=jet><path d="M0 117L317 44" stroke="url(#t1)" stroke-width="14"/><path d="M0 130L316 51" stroke="url(#t1)" stroke-width="3"/><use href="#body" fill="#19bfff" transform="translate(367 34) rotate(-12) scale(.91)"/></g>
<g class="jet delay"><path d="M18 54L209 110" stroke="url(#t2)" stroke-width="10"/><path d="M5 43L217 105" stroke="url(#t2)" stroke-width="3"/><use href="#body" fill="#ff8055" transform="translate(256 120) rotate(16) scale(.8)"/></g></svg>
<div id=score></div>
<details><summary>How do the points work?</summary><p><b class=bank>Bank</b> saves your cargo plus 100. <b class=gold>Gold</b> adds 200 to cargo, then 260, 320 and finally 380 for every further pickup in the streak. Banking ends a streak.</p>
<p>When both pilots chase gold, both drop their cargo and streak. The pilot with fewer saved points gets 250. Equal banks get nothing extra. The final gate saves remaining cargo.</p></details>
</div>
<section class=deck aria-label="Crowd board">
<div class=row><small id=state aria-live=polite>Before the round</small><span id=count>0 locked</span></div>
<div id=empty><p id=intro>Start with the film race or fly a new one.</p></div>
<p id=mine style="font-size:14px;margin-top:6px"></p><div id=play hidden><div id=tiles></div>
<div class=bar><button id=clear>Reset</button><button id=lock class=sun disabled>Lock picks</button></div><p id=note aria-live=polite></p></div>
<div id=wait hidden><small>Answer locked</small><div id=seat class=big></div><p id=keep>Results appear here when the host reveals the round.</p><button id=pass hidden>Pass to next fan →</button></div>
<div id=finish hidden><h2 id=winner></h2><p id=outcome></p><div id=winners></div><p id=review></p></div>
</section>
</main>
<footer><span id=privacy></span><a id=classic href="Crowd-Run.html">Play Flash Nine ↗</a></footer></div>
<script>
const CONFIG=/*CONFIG*/null
/*OFFLINE*/
</script><script>
/*ARENA*/
</script></html>
