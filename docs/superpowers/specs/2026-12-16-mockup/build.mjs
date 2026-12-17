import fs from 'node:fs';
import * as LK from './looks.mjs';
const K='#1B0F14',M='#FFB51F',P='#4A1030',R='#FFB9CC',S='#9CD0F5',T='#FF6F42',L='#CDBDF7',W='#FFFFFF',G='#5C4A52';
const FD="'Familjen Grotesk', 'Helvetica Neue', Arial, sans-serif", FL="Literata, Georgia, serif", FM="'IBM Plex Mono', Menlo, monospace";
const qr=JSON.parse(fs.readFileSync('qr.json'));
// ---- the record: six rings, each a wave shaped by its answer
const RC=[M,'#A85C7E',R,T,S,L];
const shape=[[6,12,2],[1,31,5],[4,6,1],[8,17,3],[3,4,1],[5,9,4]];
const wave=(i,g)=>{const [a,k,m]=shape[i],base=70+i*21+g*5.4;let d='',px,py;const n=i===3?150:i===1?96:110;
 for(let s=0;s<=n;s++){const t=2*Math.PI*s/n,r=base+a*Math.sin(k*t)*(.45+.55*Math.sin(m*t+i)),x=200+r*Math.cos(t),y=200+r*Math.sin(t);
  if(!s)d=`M${x.toFixed(1)} ${y.toFixed(1)}`;else d+=`l${(x-px).toFixed(1)} ${(y-py).toFixed(1)}`;px=s?px+ +(x-px).toFixed(1):+x.toFixed(1);py=s?py+ +(y-py).toFixed(1):+y.toFixed(1);}
 return d+'z';};
const rings=RC.map((c,i)=>({c,d:[0,1,2].map(g=>LK.wave(i,g)).join('')}));
const disc=(style,op=i=>1,spin=true)=>`<svg viewBox="0 0 400 400" aria-hidden="true" style="display: block; ${style}"><circle cx="200" cy="200" r="198" fill="${K}"></circle><g class="${spin?'spin':''}">${rings.map((r,i)=>`<path d="${r.d}" fill="none" stroke="${r.c}" stroke-width="${i===1?1.5:2.6}" style="opacity: ${op(i)}; transition: opacity .7s cubic-bezier(.16,1,.3,1)"></path>`).join('')}<circle cx="200" cy="200" r="48" fill="${T}"></circle><circle cx="200" cy="172" r="3" fill="${K}"></circle></g><circle cx="200" cy="200" r="6" fill="${K}"></circle></svg>`;
const qrsvg=(size)=>`<svg viewBox="-4 -4 ${qr.n+8} ${qr.n+8}" role="img" aria-label="QR code for the full review" style="display: block; flex: none; width: ${size}px; height: ${size}px; background: ${W}; border-radius: 6px"><path d="${qr.d}" fill="${K}"></path></svg>`;
const ic={play:`<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M7 4.5v15l13-7.5z" fill="currentColor"></path></svg>`,
 pause:`<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M6 5h4v14H6zM14 5h4v14h-4z" fill="currentColor"></path></svg>`,
 back:`<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"></path></svg>`,
 next:`<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"></path></svg>`,
 x:`<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"></path></svg>`,
 plus:`<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"></path></svg>`};
const btn=(bg,fg,x='')=>`display: inline-flex; align-items: center; justify-content: center; gap: 8px; min-height: 56px; padding: 0 26px; border: 0; border-radius: 28px; background: ${bg}; color: ${fg}; font: 700 18px/1 ${FD}; text-decoration: none; cursor: pointer; box-sizing: border-box; ${x}`;
const ghost=(fg,x='')=>`display: inline-flex; align-items: center; min-height: 44px; padding: 0; border: 0; background: transparent; color: ${fg}; font: 500 16px/1.3 ${FD}; text-decoration: underline; text-underline-offset: 4px; text-decoration-thickness: 1.5px; cursor: pointer; ${x}`;
const round=(bg,fg,s=56)=>`display: inline-flex; align-items: center; justify-content: center; flex: none; width: ${s}px; height: ${s}px; border: 0; border-radius: 50%; background: ${bg}; color: ${fg}; cursor: pointer; text-decoration: none`;
const MOTION=`/* the page is a record: it settles on load, then turns with the scroll */
.turn{transform-origin:200px 200px;animation:settle 1.6s cubic-bezier(.16,1,.3,1) both}
@keyframes settle{from{rotate:-70deg}}
@keyframes turn{to{transform:rotate(80deg)}}
@supports (animation-timeline:scroll()){.turn{animation:settle 1.6s cubic-bezier(.16,1,.3,1) both,turn linear both;animation-timeline:auto,scroll(root);animation-range:normal,0 900px}}
.needle{transition:transform .35s cubic-bezier(.16,1,.3,1)}
/* a new look spreads out from its first card */
@keyframes spread{from{transform:translateX(var(--from))}}
.spread>*{animation:spread .6s cubic-bezier(.16,1,.3,1)}
.spread>:nth-child(1){--from:0px}.spread>:nth-child(2){--from:-110px}.spread>:nth-child(3){--from:-220px}.spread>:nth-child(4){--from:-330px}
/* the letter is written from the top down */
.wait .ink,.write .ink{-webkit-mask:linear-gradient(#000 84%,transparent) 0 0/100% 0 no-repeat;mask:linear-gradient(#000 84%,transparent) 0 0/100% 0 no-repeat}
@keyframes write{to{-webkit-mask-size:100% 120%;mask-size:100% 120%}}
.write .ink{animation:write 2.6s cubic-bezier(.35,.1,.5,1) forwards}
/* the card plays its first seconds once, like the video, and rests on June */
.s{position:absolute;inset:0;visibility:hidden}.wait .s0{visibility:visible}
@keyframes hold{from,to{visibility:visible}}
.go .s0{animation:hold 1.2s}.go .s1{animation:hold 2.4s}.go .s2{animation:hold 3.6s}
.bar b{display:block;height:100%;background:currentColor;transform-origin:0 50%}.wait .bar b{transform:scaleX(0)}
@keyframes fill{from{transform:scaleX(0)}}
.go .bar b{animation:fill 1.2s linear both}.go .bar:nth-child(2) b{animation-delay:1.2s}.go .bar:nth-child(3) b{animation-delay:2.4s}.go .bar:nth-child(4) b{animation-delay:3.6s}
`;
const file=(name,title,w,h,body,script='class Component extends DCLogic { renderVals() { return {}; } }',more='')=>fs.writeFileSync(`project/${name}.dc.html`,`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${title}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Familjen+Grotesk:wght@400..700&amp;family=IBM+Plex+Mono:wght@400;700&amp;family=Literata:opsz,wght@7..72,400..600&amp;display=swap">${more}
<style>
body{margin:0}
a{color:inherit}a:hover{color:inherit}
button:hover,a:hover{filter:brightness(1.06)}
:focus-visible{outline:3px solid currentColor;outline-offset:3px}
::selection{background:${T};color:${K}}
textarea::placeholder,input::placeholder{color:inherit;opacity:.7}
@keyframes come{from{opacity:0;transform:translateY(14px)}}
.come{animation:come .55s cubic-bezier(.16,1,.3,1)}
.mb:focus-within{outline:3px solid currentColor;outline-offset:2px}
@keyframes spin{to{transform:rotate(360deg)}}
.spin{transform-origin:200px 200px;animation:spin 60s linear infinite}
${name==='Main'?'.hero-disc{top:50%}@media (max-width:719px){.hero-disc{top:79vw}}\n'+MOTION:''}@media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
</style>
</helmet>
${body}
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":${w},"height":${h}}}'>
${script}
</script>
</body>
</html>
`);

const HOME_H=5408;
// ---- 1 home
const mini=(html,k,x='')=>`<div style="position: relative; flex: none; width: ${Math.round(390*k)}px; height: ${Math.round(844*k)}px; border-radius: 14px; overflow: hidden; ${x}"><div style="position: absolute; left: 0; top: 0; width: 390px; height: 844px; transform: scale(${k}); transform-origin: 0 0">${html}</div></div>`;
const pad='padding: 96px clamp(20px, 5vw, 64px); box-sizing: border-box', H2=(x='')=>`margin: 0; font-size: clamp(44px, 6vw, 80px); line-height: .94; letter-spacing: -.04em; font-weight: 700; text-wrap: balance; ${x}`, PX=(x='')=>`margin: 0; max-width: 32em; font-size: 20px; line-height: 1.45; text-wrap: pretty; ${x}`;
const rail='display: flex; gap: 20px; overflow-x: auto; padding-bottom: 8px';
const WORDS=['Stubborn','Heavy','Lucky','Slow','Loud','New','Brave'];
const LOOKNOTE={Record:'Good months push the grooves out. Hard ones pull them in.',Receipt:'One long receipt, printed month by month. The ink fades through the hardest one.',Postcards:'Twelve stamps. The sun sits higher in better months.',Merge:'For developers. The year as a branch, a hard month as a conflict.',Poster:'The better the month, the taller its name.',Garden:'Every month grows a flower. The hardest one is still a seedling.'};
file('Main','Sonanno home',1280,HOME_H,`<div style="background: ${W}; color: ${K}; font-family: ${FD}">${LK.recordDefs}
<div style="position: relative; min-height: 800px; overflow: hidden; background: ${M}; display: flex; flex-direction: column">
<header style="position: relative; z-index: 2; display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 24px clamp(20px, 5vw, 64px)"><span style="font-size: 26px; font-weight: 700; letter-spacing: -.02em">Sonanno</span><a href="Email.dc.html" style="${btn(W,K,'min-height: 44px; padding: 0 20px; font-size: 16px')}">Sign in</a></header>
<main style="flex: 1; display: flex; flex-wrap: wrap; align-items: center">
<div style="position: relative; z-index: 2; flex: 1 1 340px; max-width: 640px; box-sizing: border-box; padding: 12px 0 40px clamp(20px, 5vw, 64px); padding-right: 20px; display: flex; flex-direction: column; gap: 20px">
<h1 style="margin: 0; font-size: clamp(60px, 9vw, 116px); line-height: .9; letter-spacing: -.04em; font-weight: 700">Share your year.</h1>
<p style="margin: 0; max-width: 30em; font-size: 20px; line-height: 1.4">Seven quick questions, three of them just taps. Get cards, music and a letter written to you, ready to send or keep.</p>
<div style="display: flex; flex-direction: column; gap: 14px; margin-top: 12px">
<h2 style="margin: 0; font-size: 26px; line-height: 1.15; font-weight: 700; letter-spacing: -.015em">One word for your 2026?</h2>
<div style="display: flex; flex-wrap: wrap; gap: 10px">${WORDS.map((t,i)=>`<a href="Questions.dc.html" onMouseEnter="{{ on${i} }}" onFocus="{{ on${i} }}" onMouseLeave="{{ off }}" onBlur="{{ off }}" style="${btn(W,K,'min-height: 52px; padding: 0 22px; font-size: 19px')}">${t}</a>`).join('')}</div>
<div style="display: flex; flex-wrap: wrap; gap: 10px; max-width: 460px"><input type="text" maxlength="14" aria-label="Your own word for 2026" placeholder="Or type your own" value="{{ typed }}" onChange="{{ type }}" style="flex: 1 1 200px; min-width: 0; min-height: 56px; box-sizing: border-box; padding: 0 20px; border: 2px solid ${K}; border-radius: 28px; background: transparent; color: ${K}; font: 500 18px/1.2 ${FD}"><a href="Questions.dc.html" style="${btn(K,M)}">Start</a></div>
<p style="margin: 0; font-size: 15px; line-height: 1.45">Your answers stay on this device until you sign in.</p>
<a href="Email.dc.html" style="${ghost(K,'align-self: flex-start')}">Already wrote your review? Paste it instead</a>
</div></div>
<div style="position: relative; flex: 1 1 360px; align-self: stretch; min-height: 380px"><div class="hero-disc" style="position: absolute; left: 2%; width: 150%; transform: translateY(-50%)">${disc('width: 100%; height: auto').replace('class="spin"','class="turn"').replace(/<circle cx="200" cy="172"[^>]*><\/circle>/,`<text x="200" y="184" text-anchor="middle" font-size="12" font-weight="500" fill="${K}">2026</text><text ref="{{ rLabel }}" x="200" y="224" text-anchor="middle" font-size="{{ labelSize }}" font-weight="700" letter-spacing="-.4" fill="${K}" style="transform-box: fill-box; transform-origin: 50% 50%">{{ label }}</text>`)}</div>
<a href="Listen.dc.html" style="${btn(W,K,'position: absolute; z-index: 3; left: 12%; bottom: 40px')}">${ic.play} Play a sample year</a></div>
</main></div>

<section style="background: ${K}; color: ${W}; ${pad}; display: flex; flex-wrap: wrap; align-items: center; gap: 48px 72px">
<div ref="{{ rBars }}" style="flex: 1 1 420px; min-width: 0; display: flex; flex-direction: column; gap: 24px"><h2 style="${H2()}">Drag a month. Watch the record change.</h2><p style="${PX()}">Your months shape the pictures and the music: loud where the year was good, quiet where it was hard.</p>
<div style="display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 12px 8px; max-width: 560px"><sc-for list="{{ bars }}" as="b" hint-placeholder-count="12"><div style="display: flex; flex-direction: column; align-items: center; gap: 6px"><div class="mb" style="position: relative; width: 100%; height: 112px; border-radius: 12px; background: rgba(255,255,255,.16); overflow: hidden"><div class="fill" style="position: absolute; inset: 0; transform-origin: 50% 100%; transform: {{ b.h }}; background: {{ b.c }}"></div><input type="range" min="1" max="10" step="1" aria-label="{{ b.name }}" value="{{ b.v }}" onChange="{{ b.set }}" style="position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; cursor: ns-resize; touch-action: none; writing-mode: vertical-lr; direction: rtl"></div><span aria-hidden="true" style="font-size: 16px; font-weight: 500">{{ b.n }}</span></div></sc-for></div></div>
<svg ref="{{ rYear }}" viewBox="-174 -174 348 348" role="img" aria-label="A record whose grooves follow the twelve months" style="flex: 1 1 320px; min-width: 0; max-width: 520px; height: auto; display: block"><circle r="159" fill="#33222A"></circle><sc-for list="{{ grooves }}" as="g" hint-placeholder-count="14"><path class="groove" d="{{ g.d }}" fill="none" stroke="{{ g.c }}" stroke-width="3"></path></sc-for><circle r="27" fill="${T}"></circle><circle r="5" fill="${K}"></circle><g class="needle" style="transform: {{ needle }}"><circle cy="-167" r="5" fill="${W}"></circle></g></svg>
</section>

<section style="${pad}; display: flex; flex-direction: column; gap: 28px">
<h2 style="${H2()}">One year, six looks.</h2>
<div role="group" aria-label="Look" style="display: flex; flex-wrap: wrap; gap: 10px"><sc-for list="{{ looks }}" as="k" hint-placeholder-count="6"><button type="button" aria-pressed="{{ k.on }}" onClick="{{ k.pick }}" style="min-height: 52px; padding: 0 22px; border: 2px solid ${K}; border-radius: 26px; background: {{ k.bg }}; color: {{ k.fg }}; font: 700 18px/1 ${FD}; cursor: pointer">{{ k.n }}</button></sc-for></div>
<p style="${PX('min-height: 1.45em')}">{{ note }}</p>
${LK.LOOKS.map((l,i)=>`<sc-if value="{{ k${i} }}" hint-placeholder-val="{{ ${i===0} }}"><div class="spread" style="${rail}">${['cover','months','august','who'].map((c)=>mini(l.cards[c],.7)).join('')}</div></sc-if>`).join('')}
</section>

<section style="background: ${S}; ${pad}; display: flex; flex-wrap: wrap; align-items: center; gap: 48px 72px">
<div style="flex: 1 1 340px; min-width: 0; display: flex; flex-direction: column; gap: 24px"><h2 style="${H2()}">Add what else made the year.</h2><p style="${PX()}">Books you read. Places you went. Films, songs, anything you can list. If you write code, connect GitHub for the projects you worked on most, or WakaTime for your hours.</p></div>
<div style="flex: 999 1 560px; min-width: 0; ${rail}">${mini(LK.LOOKS[4].cards.books,.57)}${mini(LK.LOOKS[2].cards.books,.57)}${mini(LK.LOOKS[3].cards.books,.57)}</div>
</section>

<section style="background: ${P}; color: ${R}; ${pad}; display: flex; flex-wrap: wrap; align-items: center; gap: 48px 80px">
<div ref="{{ rLetter }}" style="flex: 1 1 400px; min-width: 0; max-width: 560px; box-sizing: border-box; padding: 40px clamp(24px, 4vw, 48px); background: ${W}; color: ${K}; font: 400 19px/1.6 ${FL}"><div class="ink" style="display: flex; flex-direction: column; gap: 16px"><span style="font-size: 26px">Dear Kemi,</span><span>You finished four small canvases. You told me “they are not good, but I loved making them.” You made them anyway.</span><span>August was heavy. You were tired all the time and you doubted yourself. You did not hide it, so neither will I.</span><span>Then there were the Sundays, you and your mum cooking together.</span><span>With you,<br>Your 2026</span></div></div>
<div style="flex: 1 1 360px; min-width: 0; display: flex; flex-direction: column; gap: 24px"><h2 style="${H2()}">Then your year writes to you.</h2><p style="${PX()}">AI writes the letter from the lines you keep, and only from those. Ask for another, or take parts out. Nobody sees it until you share it.</p></div>
</section>

<section style="background: ${T}; ${pad}; display: flex; flex-wrap: wrap; align-items: center; gap: 48px 72px">
<div style="flex: 1 1 400px; min-width: 0; display: flex; flex-direction: column; gap: 28px"><h2 style="${H2()}">Send it to the people who were there.</h2>
<dl style="margin: 0; display: flex; flex-direction: column; gap: 18px; font-size: 20px; line-height: 1.4">${[['A video with sound','Sixty seconds, for WhatsApp, Instagram and TikTok. Use the music made from your year, or your own song.'],['A link','They press play and hear it. Switch it off whenever you want.'],['Your own website','Paste one line, or download the whole page and keep it.']].map(([a,b])=>`<div style="max-width: 32em"><dt style="font-size: 24px; font-weight: 700; letter-spacing: -.015em">${a}</dt><dd style="margin: 2px 0 0">${b}</dd></div>`).join('')}</dl></div>
<div style="position: relative; flex: 0 1 400px; min-width: 0; display: flex; justify-content: center"><div ref="{{ rStory }}" style="position: relative; flex: none; border-radius: 14px; overflow: hidden; color: ${K}">${mini(LK.REC.june,.74)}${[['done',2],['months',1],['cover',0]].map(([c,n])=>`<div class="s s${n}" aria-hidden="true">${mini(LK.REC[c],.74)}</div>`).join('')}<div aria-hidden="true" style="position: absolute; left: 14px; right: 14px; top: 12px; display: flex; gap: 5px">${'<i class="bar" style="flex: 1; height: 4px; border-radius: 2px; background: rgba(27,15,20,.28); overflow: hidden"><b></b></i>'.repeat(4)}</div></div><a href="Listen.dc.html" style="${btn(W,K,'position: absolute; z-index: 3; left: 50%; bottom: 32px; transform: translateX(-50%); white-space: nowrap')}">${ic.play} Play a sample year</a></div>
</section>

<section style="background: ${M}; ${pad}; padding-bottom: 40px; display: flex; flex-direction: column; gap: 28px">
<h2 style="${H2('max-width: 11em')}">So, one word for your 2026?</h2>
<div style="display: flex; flex-wrap: wrap; gap: 12px">${WORDS.map((t)=>`<a href="Questions.dc.html" style="${btn(W,K,'min-height: 60px; padding: 0 28px; border-radius: 30px; font-size: 22px')}">${t}</a>`).join('')}</div>
<p style="${PX()}">Your answers stay on this device until you sign in. Writing you paste in is never kept. One button deletes everything.</p>
<footer style="display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px 32px; margin-top: 48px; padding-top: 20px; border-top: 2px solid ${K}"><span style="font-size: 22px; font-weight: 700; letter-spacing: -.02em">Sonanno</span><nav aria-label="Footer" style="display: flex; flex-wrap: wrap; gap: 4px 28px">${['Samples','How it works','Privacy','Source code'].map((t)=>`<a href="#" style="${ghost(K)}">${t}</a>`).join('')}</nav></footer>
</section>
</div>`,`class Component extends DCLogic {
constructor(props) {
super(props); this.state = { f: ${JSON.stringify(LK.F)}, m: 11, look: 'Record', typed: '', word: '' }; this.n = {}; this.v = {};
['Label', 'Year', 'Bars', 'Letter', 'Story'].forEach((k) => { this.v['r' + k] = (e) => { this.n[k] = e; }; });
${JSON.stringify(WORDS)}.forEach((w, i) => { this.v['on' + i] = () => this.stamp(w); });
this.v.off = () => this.setState({ word: '' });
this.v.type = (e) => this.setState({ typed: e.target.value, word: '' });
}
// the fourteen grooves for twelve scores, as path data
shape(f) {
const feel = (t) => { const x = t * 12, i = Math.floor(x) % 12, u = (1 - Math.cos(Math.PI * (x - Math.floor(x)))) / 2; return (f[i] * (1 - u) + f[(i + 1) % 12] * u) / 10; };
const pts = Array.from({ length: 72 }, (_, p) => [feel(p / 72), Math.sin(Math.PI * p / 36), -Math.cos(Math.PI * p / 36)]);
return Array.from({ length: 14 }, (_, k) => pts.map(([v, x, y], p) => { const r = 34 + (k + 1) * (2.4 + 6.2 * v); return (p ? 'L' : 'M') + (r * x).toFixed(1) + ' ' + (r * y).toFixed(1); }).join('') + 'z');
}
calm() { return !window.matchMedia || window.matchMedia('(prefers-reduced-motion: reduce)').matches; }
stamp(word) {
this.setState({ word });
if (!this.calm() && this.n.Label.animate) this.n.Label.animate([{ transform: 'scale(1.35)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], { duration: 220, easing: 'cubic-bezier(.16,1,.3,1)' });
}
// draws scores straight onto the page while the year plays; state always holds the real answer
draw(f, m) {
this.n.Bars.querySelectorAll('.fill').forEach((e, i) => { e.style.transform = 'scaleY(' + f[i] / 10 + ')'; });
const d = this.shape(f); this.n.Year.querySelectorAll('.groove').forEach((e, i) => e.setAttribute('d', d[i]));
this.n.Year.querySelector('.needle').style.transform = 'rotate(' + m * 30 + 'deg)';
}
playYear() {
const F = this.state.f, needle = this.n.Year.querySelector('.needle'); let t0 = 0; needle.style.transition = 'none';
const tick = (now) => {
t0 = t0 || now; const t = (now - t0) / 200;
if (t >= 12.6) { this.still(); return; }
this.draw(F.map((v, i) => 5 + (v - 5) * (1 - Math.pow(1 - Math.max(0, Math.min(1, (t - i) / 1.6)), 3))), Math.min(11, t)); this.raf = requestAnimationFrame(tick);
};
this.raf = requestAnimationFrame(tick);
}
// stop the play, at its end or because a month was touched, and show the real scores
still() {
if (!this.live) return; this.live = false; cancelAnimationFrame(this.raf); this.io.unobserve(this.n.Year);
this.draw(this.state.f, this.state.m); this.n.Year.querySelector('.needle').style.transition = '';
}
componentDidMount() {
if (this.calm() || !window.IntersectionObserver) return;
const jobs = new Map(), swap = (e, name) => () => { e.classList.remove('wait'); e.classList.add(name); };
this.io = new IntersectionObserver((xs) => xs.forEach((x) => { if (x.isIntersecting) { this.io.unobserve(x.target); jobs.get(x.target)(); } }), { threshold: 0.45 });
// only what is still below the screen waits; anything already visible stays finished
const later = (e, ready, play) => { if (e.getBoundingClientRect().top > window.innerHeight) { ready(); jobs.set(e, play); this.io.observe(e); } };
later(this.n.Year, () => { this.live = true; this.draw(Array(12).fill(5), 0); }, () => this.live && this.playYear());
later(this.n.Letter, () => this.n.Letter.classList.add('wait'), swap(this.n.Letter, 'write'));
later(this.n.Story, () => this.n.Story.classList.add('wait'), swap(this.n.Story, 'go'));
}
componentWillUnmount() { cancelAnimationFrame(this.raf); if (this.io) this.io.disconnect(); }
renderVals() {
const { f, m, look, typed, word } = this.state, N = ${JSON.stringify(LK.MON)}, hi = f.indexOf(Math.max(...f)), lo = f.indexOf(Math.min(...f)), C = ['${M}', '#A85C7E', '${R}', '${T}', '${S}', '${L}', '${W}'], notes = ${JSON.stringify(LOOKNOTE)};
const label = word || typed.trim() || 'Your word';
const v = { ...this.v, typed, label, labelSize: Math.min(20, 138 / label.length).toFixed(1), grooves: this.shape(f).map((d, k) => ({ d, c: C[k >> 1] })), needle: 'rotate(' + m * 30 + 'deg)', note: notes[look],
bars: f.map((x, i) => ({ n: N[i].slice(0, 3), name: 'How ' + N[i] + ' felt, 1 to 10', v: x, h: 'scaleY(' + x / 10 + ')', c: i === hi ? '${T}' : i === lo ? '#D97FA6' : '${M}', set: (e) => { this.still(); const n = f.slice(); n[i] = +e.target.value; this.setState({ f: n, m: i }); } })),
looks: Object.keys(notes).map((n) => { const on = look === n; return { n, on, bg: on ? '${K}' : 'transparent', fg: on ? '${W}' : '${K}', pick: () => this.setState({ look: n }) }; }) };
Object.keys(notes).forEach((n, i) => { v['k' + i] = look === n; });
return v;
}
}`,`\n<link rel="stylesheet" href="${LK.ALLFONTS}">`);

// ---- 2 questions
const SLIDE=`position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; cursor: ns-resize; touch-action: none; writing-mode: vertical-lr; direction: rtl`;
file('Questions','Question by question',390,844,`<div style="position: relative; width: 390px; height: 844px; box-sizing: border-box; overflow: hidden; background: {{ ground }}; color: {{ ink }}; font-family: ${FD}; transition: background .7s cubic-bezier(.16,1,.3,1), color .4s">
<div style="position: relative; z-index: 2; padding: 20px 24px 0; display: flex; flex-direction: column; gap: 14px">
<div style="display: flex; align-items: center; justify-content: space-between; min-height: 44px"><sc-if value="{{ first }}" hint-placeholder-val="{{ true }}"><a href="Main.dc.html" aria-label="Back" style="display: inline-flex; align-items: center; width: 44px; height: 44px; color: inherit">${ic.back}</a></sc-if><sc-if value="{{ notFirst }}" hint-placeholder-val="{{ false }}"><button type="button" aria-label="Back" onClick="{{ back }}" style="display: inline-flex; align-items: center; width: 44px; height: 44px; padding: 0; border: 0; background: transparent; color: inherit; cursor: pointer">${ic.back}</button></sc-if><span style="font-size: 16px; font-weight: 500">{{ count }}</span></div>
<h1 style="margin: 0; font-size: 41px; line-height: 1.02; letter-spacing: -.035em; font-weight: 700; text-wrap: balance">{{ question }}</h1>
<sc-if value="{{ months }}" hint-placeholder-val="{{ true }}"><p style="margin: 0; font-size: 18px; line-height: 1.35">Drag each one up or down.</p><div style="display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 10px 6px"><sc-for list="{{ bars }}" as="b" hint-placeholder-count="12"><div style="display: flex; flex-direction: column; align-items: center; gap: 4px"><div class="mb" style="position: relative; width: 100%; height: 104px; border-radius: 12px; background: rgba(27,15,20,.14); overflow: hidden"><div style="position: absolute; left: 0; right: 0; bottom: 0; height: {{ b.h }}; background: {{ b.c }}"></div><input type="range" min="1" max="10" step="1" aria-label="{{ b.name }}" value="{{ b.v }}" onChange="{{ b.set }}" style="${SLIDE}"></div><span aria-hidden="true" style="font-size: 15px; font-weight: 500">{{ b.n }}</span></div></sc-for></div></sc-if>
<sc-if value="{{ words }}" hint-placeholder-val="{{ false }}"><div style="display: flex; flex-wrap: wrap; gap: 8px"><sc-for list="{{ chips }}" as="c" hint-placeholder-count="6"><button type="button" aria-pressed="{{ c.on }}" onClick="{{ c.pick }}" style="min-height: 46px; padding: 0 17px; border: 2px solid {{ ink }}; border-radius: 23px; background: {{ c.bg }}; color: {{ c.fg }}; font: 500 17px/1 ${FD}; cursor: pointer">{{ c.t }}</button></sc-for></div>
<sc-if value="{{ hasOne }}" hint-placeholder-val="{{ true }}"><input type="text" aria-label="{{ question }}" value="{{ one }}" onChange="{{ setOne }}" style="display: block; width: 100%; height: 58px; box-sizing: border-box; padding: 0 18px; border: 2px solid {{ ink }}; border-radius: 18px; background: ${W}; color: ${K}; font: 700 20px/1.2 ${FD}"></sc-if>
<div style="display: flex; flex-direction: column; gap: 6px"><label for="more" style="font-size: 17px; font-weight: 500">{{ hint }}</label><textarea id="more" rows="3" value="{{ more }}" onChange="{{ setMore }}" style="display: block; width: 100%; height: 88px; box-sizing: border-box; padding: 13px 18px; border: 2px solid {{ ink }}; border-radius: 18px; background: transparent; color: inherit; font: 500 18px/1.4 ${FD}; resize: none"></textarea></div></sc-if>
<div style="display: flex; align-items: center; justify-content: space-between; margin-top: 4px"><button type="button" onClick="{{ next }}" style="${ghost('inherit')}">{{ skip }}</button><sc-if value="{{ going }}" hint-placeholder-val="{{ true }}"><button type="button" onClick="{{ next }}" style="${btn('{{ ink }}','{{ ground }}')}">Next</button></sc-if><sc-if value="{{ last }}" hint-placeholder-val="{{ false }}"><a href="Listen.dc.html" style="${btn('{{ ink }}','{{ ground }}')}">See my year</a></sc-if></div>
</div>
<svg viewBox="-160 -160 320 320" aria-hidden="true" style="position: absolute; z-index: 1; left: {{ dl }}; top: {{ dt }}; width: 470px; height: 470px; display: block; transition: top .8s cubic-bezier(.16,1,.3,1)"><circle r="159" fill="${K}"></circle><sc-for list="{{ grooves }}" as="g" hint-placeholder-count="14"><path d="{{ g.d }}" fill="none" stroke="{{ g.c }}" stroke-width="3" style="opacity: {{ g.o }}; transition: opacity .7s"></path></sc-for><circle r="27" fill="${T}"></circle><circle r="5" fill="${K}"></circle></svg>
</div>`,`class Component extends DCLogic {
constructor(props) { super(props); this.state = { step: 0, f: ${JSON.stringify(LK.F)}, a: [null,
{ one: '4 small canvases', more: 'They are not good, but I loved making them.' },
{ one: 'Promoted to team lead', more: 'I could not stop smiling for a week.' },
{ on: ['Tired'], more: 'I was tired all the time and I doubted myself.' },
{ one: 'Mum', more: 'We cooked together every Sunday.' },
{ on: ['Making things', 'Friends'], more: 'Paint more. Call my friends more often.' }] }; }
renderVals() {
const st = this.state, s = st.step, f = st.f, N = ${JSON.stringify(LK.MON)}, hi = f.indexOf(Math.max(...f)), lo = f.indexOf(Math.min(...f));
const C = ['${M}', '#A85C7E', '${R}', '${T}', '${S}', '${L}', '${W}'];
const q = [
['How did each month feel?', '${S}', '${K}'],
['What did you finish?', '${T}', '${K}', ['A project', 'A course', 'A painting', 'A move', 'A habit', 'A hard thing'], 'How did it feel? One line is plenty.'],
[N[hi] + ' was your best month. What happened?', '${L}', '${K}', ['New job', 'Good news', 'A trip', 'Met someone'], 'Say a bit more, if you want.'],
[N[lo] + ' was the lowest. What was hard?', '${P}', '${R}', ['Tired', 'Work', 'Money', 'Health', 'Lost someone', 'Rather not say'], 'In your own words, if you want.'],
['Who was there for you?', '${R}', '${P}', ['Mum', 'Dad', 'A friend', 'My partner', 'My team', 'Just me'], 'What did they do?'],
['What do you want more of next year?', '${M}', '${K}', ['Making things', 'Friends', 'Rest', 'Travel', 'Money', 'Quiet'], 'Anything to add?']][s];
const a = st.a[s] || {}, many = !!a.on, put = (u) => { const n = st.a.slice(); n[s] = { ...a, ...u }; this.setState({ a: n }); };
const feel = (t) => { const x = t * 12, i = Math.floor(x) % 12, u = (1 - Math.cos(Math.PI * (x - Math.floor(x)))) / 2; return (f[i] * (1 - u) + f[(i + 1) % 12] * u) / 10; };
const grooves = []; for (let k = 0; k < 14; k++) { let d = ''; for (let p = 0; p < 72; p++) { const t = p / 72, r = 34 + (k + 1) * (2.4 + 6.7 * feel(t)); d += (p ? 'L' : 'M') + (r * Math.sin(2 * Math.PI * t)).toFixed(1) + ' ' + (-r * Math.cos(2 * Math.PI * t)).toFixed(1); } grooves.push({ d: d + 'z', c: C[k >> 1], o: s === 0 || (k >> 1) <= s + 1 ? 1 : 0.18 }); }
return { question: q[0], ground: q[1], ink: q[2], hint: q[4], count: (s + 2) + ' of 7', months: s === 0, words: s > 0, first: s === 0, notFirst: s > 0, going: s < 5, last: s === 5, skip: s === 5 ? '' : 'Skip',
dl: '-40px', dt: s === 0 ? '556px' : '612px', grooves,
bars: f.map((v, i) => ({ n: N[i].slice(0, 3), name: 'How ' + N[i] + ' felt, 1 to 10', v, h: v * 10 + '%', c: i === hi ? '${T}' : i === lo ? '#A85C7E' : '${K}', set: (e) => { const n = f.slice(); n[i] = +e.target.value; this.setState({ f: n }); } })),
chips: (q[3] || []).map((t) => { const on = many ? a.on.includes(t) : a.one === t; return { t, on, bg: on ? q[2] : 'transparent', fg: on ? q[1] : q[2], pick: () => many ? put({ on: on ? a.on.filter((x) => x !== t) : a.on.concat(t) }) : put({ one: t }) }; }),
hasOne: s > 0 && !many, one: a.one || '', more: a.more || '', setOne: (e) => put({ one: e.target.value }), setMore: (e) => put({ more: e.target.value }),
next: () => this.setState({ step: Math.min(5, s + 1) }), back: () => this.setState({ step: Math.max(0, s - 1) }) };
}
}`);

// ---- 3 listen
const DECK=['cover','months','done','june','august','who','books','end'];
file('Listen','Cards and music',390,844,`<div style="position: relative; width: 390px; height: 844px; box-sizing: border-box; overflow: hidden; background: ${K}; color: {{ ink }}; font-family: ${FD}">${LK.recordDefs}
${DECK.map((c,i)=>`<sc-if value="{{ c${i} }}" hint-placeholder-val="{{ ${i===0} }}"><div class="come" style="position: absolute; inset: 0">${LK.REC[c]}${c==='end'?`<a href="Email.dc.html" style="${btn(K,M,'position: absolute; z-index: 3; left: 24px; top: 316px')}">Open my letter</a>`:''}</div></sc-if>`).join('\n')}
<div style="position: absolute; z-index: 4; left: 24px; right: 24px; top: 20px; display: flex; gap: 5px" role="img" aria-label="{{ place }}"><sc-for list="{{ bars }}" as="b" hint-placeholder-count="8"><i style="flex: 1; height: 4px; border-radius: 2px; background: currentColor; opacity: {{ b.o }}"></i></sc-for></div>
<div style="position: absolute; z-index: 4; left: 24px; right: 24px; bottom: 28px; display: flex; align-items: center; justify-content: space-between">
<button type="button" aria-label="Previous card" onClick="{{ prev }}" style="${round(W,K)}">${ic.back}</button>
<button type="button" onClick="{{ toggle }}" style="${btn(W,K,'min-width: 170px; min-height: 64px; border-radius: 32px')}"><sc-if value="{{ stopped }}" hint-placeholder-val="{{ true }}">${ic.play} Play my year</sc-if><sc-if value="{{ playing }}" hint-placeholder-val="{{ false }}">${ic.pause} Pause</sc-if></button>
<button type="button" aria-label="Next card" onClick="{{ next }}" style="${round(W,K)}">${ic.next}</button>
</div></div>`,`class Component extends DCLogic {
constructor(props) { super(props); this.state = { i: 0, playing: false }; }
componentWillUnmount() { this.stop(); }
go(n) { this.setState({ i: Math.max(0, Math.min(7, n)) }); this.at = 0; }
stop() { clearInterval(this.timer); if (this.ac) { this.ac.close(); this.ac = null; } }
toggle() {
if (this.state.playing) { this.stop(); this.setState({ playing: false }); return; }
const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
const ac = this.ac = new AC(), out = ac.createGain(), lp = ac.createBiquadFilter(), comp = ac.createDynamicsCompressor();
out.gain.value = 0.5; lp.type = 'lowpass'; lp.frequency.value = 2400; lp.connect(comp); comp.connect(out); out.connect(ac.destination);
// each card: chord root, third, how many notes, loudness, brightness
const part = [[60, 4, 0.35, 0.7, 1800], [60, 4, 0.4, 0.8, 2200], [65, 4, 0.7, 1, 3200], [55, 4, 0.95, 1.1, 4200], [57, 3, 0.08, 0.45, 600], [53, 4, 0.35, 0.8, 1500], [65, 4, 0.65, 1, 3000], [60, 4, 0.15, 0.6, 1400]];
const hz = (n) => 440 * Math.pow(2, (n - 69) / 12);
const note = (n, t, len, vol, wave) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = wave; o.frequency.value = hz(n); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.4, len / 4)); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(g); g.connect(lp); o.start(t); o.stop(t + len + 0.1); };
let when = ac.currentTime + 0.1; this.at = 0; let beat = 0;
const tick = () => { while (this.ac && when < ac.currentTime + 0.25) {
const p = part[this.state.i], shift = [0, 5, -3, 7][Math.floor(beat / 16) % 4], root = p[0] + (p[0] + shift > 70 ? shift - 12 : shift);
lp.frequency.setTargetAtTime(p[4], when, 0.6);
if (beat % 16 === 0) { [0, p[1], 7, 12].forEach((k) => note(root + k - 12, when, 2.9, 0.05 * p[3], 'triangle')); note(root - 24, when, 2.4, 0.14 * p[3], 'sine'); }
if (Math.random() < p[2]) note(root + [0, p[1], 7, 12, 14, 16 - (4 - p[1])][Math.floor(Math.random() * 6)] + 12, when, 0.5, 0.06 * p[3], 'triangle');
when += 0.17; beat++; this.at++;
if (this.at >= 36 && this.state.i < 7) { this.at = 0; this.setState((s) => ({ i: Math.min(7, s.i + 1) })); }
} };
this.timer = setInterval(tick, 60); tick(); this.setState({ playing: true });
}
renderVals() {
const i = this.state.i, v = { ink: ['${K}', '${K}', '${K}', '${K}', '${R}', '${P}', '${W}', '${K}'][i], place: 'Card ' + (i + 1) + ' of 8', playing: this.state.playing, stopped: !this.state.playing,
bars: Array.from({ length: 8 }, (_, n) => ({ o: n <= i ? 1 : 0.25 })), toggle: () => this.toggle(), next: () => this.go(i + 1), prev: () => this.go(i - 1) };
for (let n = 0; n < 8; n++) v['c' + n] = n === i;
return v;
}
}`);

// ---- 4 email
const field=`width: 100%; min-height: 60px; box-sizing: border-box; padding: 0 20px; border: 2px solid ${K}; border-radius: 30px; background: ${W}; color: ${K}; font: 500 19px/1.2 ${FD}`;
file('Email','Sign in by email',390,844,`<div style="width: 390px; height: 844px; box-sizing: border-box; overflow: hidden; background: ${R}; color: ${P}; font-family: ${FD}; padding: 12px 24px 24px; display: flex; flex-direction: column; gap: 13px">
<a href="Listen.dc.html" aria-label="Back to my cards" style="display: inline-flex; align-items: center; width: 44px; height: 44px; color: inherit">${ic.back}</a>
<sc-if value="{{ asking }}" hint-placeholder-val="{{ true }}">
<h1 style="margin: 0; font-size: 48px; line-height: .98; letter-spacing: -.035em; text-wrap: balance">Where should the letter go?</h1>
<p style="margin: 0; font-size: 18px; line-height: 1.45">We email you a six-digit code. There is no password to remember.</p>
<label for="name" style="font-size: 17px; font-weight: 700">Your first name, for the cover</label>
<input id="name" type="text" autocomplete="given-name" value="{{ name }}" onChange="{{ typeName }}" style="${field}">
<label for="email" style="font-size: 17px; font-weight: 700">Your email</label>
<input id="email" type="email" value="{{ email }}" onChange="{{ typeEmail }}" style="${field}">
<button type="button" onClick="{{ send }}" style="${btn(P,R)}">Send my code</button>
</sc-if>
<sc-if value="{{ sent }}" hint-placeholder-val="{{ false }}">
<h1 style="margin: 0; font-size: 48px; line-height: .98; letter-spacing: -.035em; text-wrap: balance">Check your email.</h1>
<p style="margin: 0; font-size: 18px; line-height: 1.45">We sent a code to {{ email }}. It works for ten minutes.</p>
<label for="code" style="font-size: 17px; font-weight: 700; margin-top: 8px">Six-digit code</label>
<input id="code" type="text" inputmode="numeric" value="{{ code }}" onChange="{{ typeCode }}" style="${field}; font-size: 26px; letter-spacing: .3em">
<a href="Studio.dc.html" style="${btn(P,R)}">Open my studio</a>
<button type="button" onClick="{{ again }}" style="${ghost('inherit','align-self: center')}">Use a different email</button>
</sc-if>
<div style="margin-top: auto; padding: 20px 22px; border-radius: 24px; background: ${W}; color: ${K}; display: flex; flex-direction: column; gap: 10px; font-size: 16px; line-height: 1.45"><strong style="font-size: 18px">What we keep</strong><span>Your email, cards, letter and add-ons.</span><span>We never keep the writing you paste in.</span><span>One button deletes everything.</span></div>
<a href="Listen.dc.html" style="${ghost('inherit','align-self: center')}">Not now, back to my cards</a>
</div>`,`class Component extends DCLogic {
constructor(props) { super(props); this.state = { sent: false, name: 'Kemi', email: 'kemi@example.com', code: '482913' }; }
renderVals() { const s = this.state; return { asking: !s.sent, sent: s.sent, email: s.email, code: s.code, name: s.name, typeName: (e) => this.setState({ name: e.target.value }),
typeEmail: (e) => this.setState({ email: e.target.value }), typeCode: (e) => this.setState({ code: e.target.value }),
send: () => this.setState({ sent: true }), again: () => this.setState({ sent: false }) }; }
}`);

// ---- 5 studio
const h2=`margin: 0; font-size: 28px; line-height: 1.1; letter-spacing: -.02em; font-weight: 700`;
const inp=`min-height: 48px; box-sizing: border-box; padding: 0 16px; border: 1.5px solid #8A7780; border-radius: 14px; background: ${W}; color: ${K}; font: 500 16px/1.3 ${FD}`;
file('Studio','Studio',1280,1664,`<div style="min-height: 100vh; background: ${W}; color: ${K}; font-family: ${FD}; display: flex; flex-direction: column">
<header style="display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px 20px; padding: 16px clamp(20px, 4vw, 48px); background: ${M}"><span style="font-size: 24px; font-weight: 700; letter-spacing: -.02em">Sonanno</span><span style="display: flex; flex-wrap: wrap; align-items: center; gap: 4px 24px; font-size: 16px"><span>Saved</span><button type="button" style="${ghost(K)}">Account and delete</button></span></header>
<div style="flex: 1; display: flex; flex-wrap: wrap">
<main style="flex: 999 1 560px; min-width: 0; box-sizing: border-box; padding: 36px clamp(20px, 4vw, 48px) 48px; display: flex; flex-direction: column; gap: 40px">
<section style="display: flex; flex-direction: column; gap: 6px"><h1 style="margin: 0; font-size: clamp(38px, 4.6vw, 56px); line-height: 1; letter-spacing: -.035em">Is this your year?</h1><p style="margin: 6px 0 10px; max-width: 38em; font-size: 18px; line-height: 1.45">Move a line if it landed in the wrong place, or take it out. The letter is written from what you leave here.</p>
<sc-for list="{{ lines }}" as="l" hint-placeholder-count="6"><div style="display: flex; flex-wrap: wrap; align-items: center; gap: 8px 16px; padding: 12px 0; border-top: 1.5px solid #E6DCE0"><span aria-hidden="true" style="flex: none; width: 18px; height: 18px; border-radius: 50%; box-sizing: border-box; border: 5px solid {{ l.c }}; background: ${K}"></span><span style="flex: 1 1 260px; min-width: 0; font-size: 18px; line-height: 1.4">{{ l.t }}</span><select aria-label="Where this line goes" value="{{ l.k }}" onChange="{{ l.move }}" style="${inp}; min-height: 44px; width: 148px"><option value="done">Finished</option><option value="wow">Best month</option><option value="hard">Hard part</option><option value="who">A person</option><option value="learn">A lesson</option><option value="next">Next year</option></select><button type="button" aria-label="Take this line out" onClick="{{ l.cut }}" style="${round('#F5EEF1',K,44)}">${ic.x}</button></div></sc-for>
</section>
<section style="display: flex; flex-direction: column; gap: 16px"><h2 style="${h2}">Add something only you have</h2><p style="margin: 0; font-size: 17px; line-height: 1.45">Add as many as you like, or none. <strong>{{ total }}</strong></p>
<div style="display: flex; flex-wrap: wrap; gap: 10px"><sc-for list="{{ adds }}" as="a" hint-placeholder-count="6"><button type="button" aria-pressed="{{ a.on }}" onClick="{{ a.pick }}" style="display: inline-flex; align-items: center; min-height: 48px; padding: 0 20px; border: 1.5px solid ${K}; border-radius: 24px; background: {{ a.bg }}; color: {{ a.fg }}; font: 500 17px/1 ${FD}; cursor: pointer">{{ a.n }}</button></sc-for></div>
<sc-for list="{{ open }}" as="o" hint-placeholder-count="2"><div style="display: flex; flex-wrap: wrap; align-items: center; gap: 10px 18px; padding: 16px 20px; border-radius: 20px; background: {{ o.tint }}"><strong style="flex: none; min-width: 120px; font-size: 18px">{{ o.n }}</strong><span style="flex: 1 1 240px; font-size: 17px; line-height: 1.4">{{ o.d }}</span><button type="button" style="${btn(K,W,'min-height: 44px; padding: 0 18px; font-size: 16px')}">{{ o.act }}</button></div></sc-for>
</section>
<section style="display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px 24px; padding: 20px 24px; border-radius: 20px; background: ${L}"><div style="flex: 1 1 260px; display: flex; flex-direction: column; gap: 4px"><h2 style="${h2}; font-size: 24px">Sound: made from your year</h2><p style="margin: 0; font-size: 17px; line-height: 1.4">Or bring your own song.</p></div><a href="Sound.dc.html" style="${btn(K,W,'min-height: 48px; padding: 0 20px; font-size: 17px')}">Change the sound</a></section>
</main>
<aside style="flex: 1 1 440px; min-width: 0; box-sizing: border-box; padding: 36px clamp(20px, 3vw, 40px) 48px; background: ${P}; color: ${R}; display: flex; flex-direction: column; align-items: center; gap: 24px">
<div role="group" aria-label="Look" style="display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; max-width: 360px"><sc-for list="{{ looks }}" as="k" hint-placeholder-count="6"><button type="button" aria-pressed="{{ k.on }}" onClick="{{ k.pick }}" style="min-height: 44px; padding: 0 18px; border: 1.5px solid ${R}; border-radius: 22px; background: {{ k.bg }}; color: {{ k.fg }}; font: 700 16px/1 ${FD}; cursor: pointer">{{ k.n }}</button></sc-for></div>
<div style="position: relative; width: 360px; max-width: 100%; height: 640px; border-radius: 10px; overflow: hidden; box-shadow: 0 10px 22px rgba(0,0,0,.3)">
${LK.recordDefs}${LK.LOOKS.map((l,i)=>`<sc-if value="{{ k${i} }}" hint-placeholder-val="{{ ${i===0} }}"><div style="position: absolute; left: 0; top: 0; width: 390px; height: 844px; transform: scale(.9231); transform-origin: 0 0">${l.cards.cover}</div></sc-if>`).join('')}</div>
<a href="Letter.dc.html" style="${btn(M,K,'position: relative; width: 360px; max-width: 100%')}">Write my letter</a>
<p style="margin: 0; max-width: 360px; font-size: 16px; line-height: 1.45; text-align: center">AI writes it from the lines you kept. You can ask for another one or take parts out.</p>
</aside></div>
<section style="background: ${S}; padding: 40px clamp(20px, 4vw, 48px); display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 28px 64px"><div style="flex: 1 1 320px; max-width: 640px; display: flex; flex-direction: column; gap: 12px"><h2 style="${h2}">Already wrote the full thing?</h2><p style="margin: 0; font-size: 17px; line-height: 1.45">Add its link. Your last card, picture and video carry this code, so people can scan through to it.</p><label for="full" style="font-size: 16px; font-weight: 700">Link to your review</label><input id="full" type="url" value="https://example.com/my-2026" style="${inp}; width: 100%"><a href="#paste" style="${ghost(K,'align-self: flex-start')}">Or paste the writing and we sort it into cards</a></div>${qrsvg(176)}</section></div>`,`class Component extends DCLogic {
constructor(props) { super(props); this.state = { look: 'Record', on: ['Books', 'Places', 'Coding hours'], lines: [
['done', '4 small canvases. They are not good, but I loved making them.'],
['wow', 'June. Promoted to team lead. I could not stop smiling for a week.'],
['hard', 'August. I was tired all the time and I doubted myself.'],
['who', 'Mum. We cooked together every Sunday.'],
['next', 'Paint more. Call my friends more often.']] }; }
renderVals() {
const s = this.state, col = { done: '${M}', hard: '#A85C7E', who: '${R}', wow: '${T}', learn: '${S}', next: '${L}' };
const info = { Books: ['Americanah, Stay With Me, Half of a Yellow Sun', 'Add a book', '${S}'], Places: ['Ibadan, Lagos, Accra', 'Add a place', '${L}'], 'GitHub projects': ['Connect once. We read your commits per project, then let go of the access.', 'Connect GitHub', '${R}'], 'Coding hours': ['Connect once. We read your WakaTime total for the year.', 'Connect WakaTime', '${R}'], 'What I learned': ['One thing you know now and did not in January.', 'Write it', '${S}'], Films: ['Type the ones that stayed with you.', 'Add a film', '${M}'], 'Something else': ['Runs, concerts, recipes. Name it and list it.', 'Start a list', '${M}'] };
return {
lines: s.lines.map((l, i) => ({ t: l[1], k: l[0], c: col[l[0]], cut: () => this.setState({ lines: s.lines.filter((x, n) => n !== i) }), move: (e) => { const n = s.lines.map((x) => x.slice()); n[i][0] = e.target.value; this.setState({ lines: n }); } })),
total: (() => { const n = 3 + s.lines.length + s.on.length; return n + ' cards, ' + Math.min(60, n * 6) + ' seconds.' + (n > 10 ? ' They play a little faster so it still fits a WhatsApp Status.' : ' That fits a WhatsApp Status.'); })(),
adds: ['Books', 'Places', 'Films', 'What I learned', 'GitHub projects', 'Coding hours', 'Something else'].map((n) => { const on = s.on.includes(n); return { n, on, bg: on ? '${K}' : '${W}', fg: on ? '${W}' : '${K}', pick: () => this.setState({ on: on ? s.on.filter((x) => x !== n) : s.on.concat(n) }) }; }),
open: s.on.map((n) => ({ n, d: info[n][0], act: info[n][1], tint: info[n][2] })),
looks: ${JSON.stringify(LK.LOOKS.map((l)=>l.id))}.map((n) => ({ n, on: s.look === n, bg: s.look === n ? '${R}' : 'transparent', fg: s.look === n ? '${P}' : '${R}', pick: () => this.setState({ look: n }) })),
${LK.LOOKS.map((l,i)=>`k${i}: s.look === '${l.id}'`).join(', ')}
};
}
}`,`
<link rel="stylesheet" href="${LK.ALLFONTS}">`);

// ---- 6 letter
file('Letter','The letter',390,844,`<div style="width: 390px; height: 844px; box-sizing: border-box; overflow: hidden; background: ${W}; color: ${K}; display: flex; flex-direction: column">
<div style="flex: none; display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 12px 24px; font: 500 15px/1.3 ${FD}"><a href="Studio.dc.html" aria-label="Back to the studio" style="display: inline-flex; align-items: center; width: 44px; height: 44px">${ic.back}</a><span>Written by AI from your answers</span></div>
<div style="flex: 1; min-height: 0; overflow-y: auto; padding: 4px 28px 20px; font: 400 18px/1.58 ${FL}; display: flex; flex-direction: column; gap: 14px"><p style="margin: 0; font-size: 26px; line-height: 1.2">Dear Kemi,</p>
<sc-for list="{{ paras }}" as="p" hint-placeholder-count="5"><div style="display: flex; align-items: flex-start; gap: 10px"><p style="margin: 0; flex: 1; min-width: 0">{{ p.t }}</p><sc-if value="{{ p.edit }}" hint-placeholder-val="{{ false }}"><button type="button" aria-label="Take this part out" onClick="{{ p.cut }}" style="${round(R,P,44)}">${ic.x}</button></sc-if></div></sc-for>
<p style="margin: 0">With you,<br>Your 2026</p></div>
<div style="flex: none; padding: 14px 24px 26px; background: ${S}; display: flex; flex-direction: column; gap: 6px"><div style="display: flex; justify-content: space-between"><button type="button" onClick="{{ rewrite }}" style="${ghost(K)}">Write it again</button><button type="button" onClick="{{ toggle }}" style="${ghost(K)}">{{ label }}</button></div><a href="Share.dc.html" style="${btn(K,W)}">Share my year</a></div>
</div>`,`class Component extends DCLogic {
constructor(props) { super(props); this.texts = [[
'You finished four small canvases. You told me “they are not good, but I loved making them.” You made them anyway.',
'August was heavy. You were tired all the time and you doubted yourself. You did not hide it, so neither will I.',
'Then there were the Sundays, you and your mum cooking together. And the promotion to team lead, when you could not stop smiling for a week.',
'Paint more. Call your friends.'], [
'Let me start with Sundays. You and your mum, cooking together, every one of them.',
'I was there in August too, when you were tired all the time and you doubted yourself.',
'I was also there the week you could not stop smiling, after they made you team lead.',
'You finished four small canvases this year. “They are not good, but I loved making them.” Keep that sentence.',
'You want to paint more and call your friends more often. Start with either one.']];
this.state = { v: 0, edit: false, cut: [] }; }
renderVals() { const s = this.state; return {
paras: this.texts[s.v].map((t, i) => ({ t, i, edit: s.edit, cut: () => this.setState({ cut: s.cut.concat(i) }) })).filter((p) => !s.cut.includes(p.i)),
label: s.edit ? 'Done' : 'Take a part out', toggle: () => this.setState({ edit: !s.edit }), rewrite: () => this.setState({ v: 1 - s.v, cut: [], edit: false }) }; }
}`);

// ---- 7 share
file('Share','Share',390,844,`<div style="width: 390px; height: 844px; box-sizing: border-box; overflow: hidden; background: ${T}; color: ${K}; font-family: ${FD}; padding: 12px 24px 24px; display: flex; flex-direction: column; gap: 14px">
<a href="Letter.dc.html" aria-label="Back to the letter" style="display: inline-flex; align-items: center; width: 44px; height: 44px; flex: none">${ic.back}</a>
<h1 style="margin: 0; font-size: 47px; line-height: .98; letter-spacing: -.035em">Send your year.</h1>
<div style="flex: 1; min-height: 0; display: flex; align-items: center; gap: 18px"><a href="Listen.dc.html" aria-label="Play my video" style="position: relative; flex: none; width: 158px; height: 280px; border-radius: 12px; overflow: hidden; background: ${M}">${LK.recordDefs}<span style="position: absolute; left: 0; top: 0; display: block; width: 390px; height: 844px; transform: scale(.4052); transform-origin: 0 0">${LK.REC.cover}</span><span style="position: absolute; z-index: 3; left: 12px; top: 112px; display: flex; align-items: center; justify-content: center; width: 56px; height: 56px; border-radius: 50%; background: ${W}; color: ${K}">${ic.play}</span></a>
<div style="flex: 1; min-width: 0; display: flex; flex-direction: column; align-items: flex-start; gap: 8px"><strong style="font-size: 23px; line-height: 1.1; letter-spacing: -.015em">Your video is ready</strong><span style="font-size: 17px; line-height: 1.4">60 seconds, with sound. Fits a WhatsApp Status.</span><a href="Sound.dc.html" style="${ghost(K)}">Change the sound</a><button type="button" style="${ghost(K)}">Send a picture instead</button></div></div>
<button type="button" style="${btn(K,W,'flex: none; min-height: 62px; border-radius: 31px; font-size: 20px')}">Share my video</button>
<p style="margin: 0; font-size: 16px; line-height: 1.4; text-align: center; text-wrap: balance">Opens your phone’s share list: WhatsApp, Instagram, TikTok and the rest.</p>
<div style="flex: none; display: flex; align-items: center; gap: 10px; min-height: 58px; padding: 0 7px 0 20px; border-radius: 29px; background: ${W}"><span style="flex: 1; min-width: 0; font-size: 17px; font-weight: 500; opacity: {{ fade }}">{{ link }}</span><button type="button" onClick="{{ copy }}" style="${btn(K,W,'min-height: 44px; padding: 0 20px; font-size: 16px')}">{{ copyLabel }}</button></div>
<div style="flex: none; display: flex; align-items: center; justify-content: space-between; gap: 12px"><span id="sw" style="font-size: 17px; line-height: 1.35">{{ status }}</span><button type="button" role="switch" aria-checked="{{ on }}" aria-labelledby="sw" onClick="{{ flip }}" style="flex: none; width: 64px; height: 44px; padding: 0; border: 0; background: transparent; cursor: pointer"><span style="display: block; width: 64px; height: 36px; border-radius: 18px; background: {{ track }}; box-sizing: border-box; padding: 4px"><span style="display: block; width: 28px; height: 28px; border-radius: 50%; background: ${W}; transform: {{ knob }}; transition: transform .25s cubic-bezier(.16,1,.3,1)"></span></span></button></div>
<div style="flex: none; display: flex; gap: 10px"><button type="button" style="${btn('transparent',K,`flex: 1; padding: 0 8px; border: 2px solid ${K}; font-size: 17px`)}">WhatsApp link</button><a href="OwnSite.dc.html" style="${btn('transparent',K,`flex: 1; padding: 0 8px; border: 2px solid ${K}; font-size: 17px`)}">My website</a></div>
<a href="Friend.dc.html" style="${ghost(K,'align-self: center')}">See what they will see</a>
</div>`,`class Component extends DCLogic {
constructor(props) { super(props); this.state = { on: true, copied: false }; }
renderVals() { const s = this.state; return { on: s.on, link: s.on ? 'sonanno.example/7kq2m' : 'Link is off', fade: s.on ? 1 : 0.75,
copyLabel: s.on ? (s.copied ? 'Copied' : 'Copy') : 'Off', copy: () => s.on && this.setState({ copied: true }),
status: s.on ? 'Anyone with the link can open it' : 'Nobody can open it now', track: s.on ? '${K}' : '#8E3A20', knob: s.on ? 'translateX(28px)' : 'translateX(0)',
flip: () => this.setState({ on: !s.on, copied: false }) }; }
}`);

// ---- 7b sound
const opt=`width: 100%; min-height: 52px; padding: 0; border: 0; background: transparent; color: inherit; text-align: left; display: flex; align-items: center; gap: 14px; cursor: pointer; font: 700 22px/1.15 ${FD}; letter-spacing: -.015em`;
const dot=(f)=>`<span aria-hidden="true" style="flex: none; width: 26px; height: 26px; box-sizing: border-box; border-radius: 50%; border: 3px solid currentColor; display: flex; align-items: center; justify-content: center"><span style="width: 12px; height: 12px; border-radius: 50%; background: currentColor; opacity: {{ ${f} }}"></span></span>`;
file('Sound','Pick the sound',390,844,`<div style="width: 390px; height: 844px; box-sizing: border-box; overflow: hidden; background: ${L}; color: ${K}; font-family: ${FD}; padding: 12px 24px 28px; display: flex; flex-direction: column; gap: 14px">
<a href="Share.dc.html" aria-label="Back to sharing" style="display: inline-flex; align-items: center; width: 44px; height: 44px; flex: none">${ic.back}</a>
<h1 style="margin: 0 0 4px; font-size: 47px; line-height: .98; letter-spacing: -.035em">Pick the sound.</h1>
<section style="padding: 14px 20px 18px; border-radius: 22px; background: {{ bgA }}; color: {{ fgA }}; display: flex; flex-direction: column; gap: 8px"><button type="button" aria-pressed="{{ a }}" onClick="{{ pickA }}" style="${opt}">${dot('oa')} Made from your year</button><svg viewBox="0 0 302 44" aria-hidden="true" style="display: block; width: 100%; height: 44px"><sc-for list="{{ mine }}" as="m" hint-placeholder-count="48"><rect x="{{ m.x }}" y="{{ m.y }}" width="4" height="{{ m.h }}" rx="2" fill="currentColor"></rect></sc-for></svg><p style="margin: 0; font-size: 16px; line-height: 1.4">Loud in June, quiet in August. Yours to post anywhere.</p></section>
<section style="padding: 14px 20px 18px; border-radius: 22px; background: {{ bgB }}; color: {{ fgB }}; display: flex; flex-direction: column; gap: 8px"><button type="button" aria-pressed="{{ b }}" onClick="{{ pickB }}" style="${opt}">${dot('ob')} Your own song</button>
<div style="display: flex; align-items: center; justify-content: space-between; gap: 10px; font-size: 16px"><span>my-song.mp3</span><button type="button" style="${ghost('inherit')}">Choose another</button></div>
<svg viewBox="0 0 302 52" aria-hidden="true" style="display: block; width: 100%; height: 52px"><sc-for list="{{ song }}" as="m" hint-placeholder-count="60"><rect x="{{ m.x }}" y="{{ m.y }}" width="3.4" height="{{ m.h }}" rx="1.7" fill="{{ m.c }}" opacity="{{ m.o }}"></rect></sc-for></svg>
<input type="range" min="0" max="144" step="1" aria-label="Where the minute starts" value="{{ from }}" onChange="{{ move }}" style="width: 100%; height: 44px; margin: 0; accent-color: ${T}; cursor: pointer">
<p style="margin: 0; font-size: 16px; line-height: 1.4"><strong>{{ window }}</strong> The song stays on your phone. It goes in your video, not on your link.</p></section>
<div style="display: flex; flex-direction: column; gap: 8px"><label for="sotY" style="font-size: 18px; font-weight: 700">Song of the year, as a card</label><input id="sotY" type="url" placeholder="Spotify, Apple Music or YouTube link" style="width: 100%; height: 56px; box-sizing: border-box; padding: 0 18px; border: 2px solid ${K}; border-radius: 18px; background: ${W}; color: ${K}; font: 500 17px/1.2 ${FD}"></div>
<a href="Share.dc.html" style="${btn(K,W,'margin-top: auto; flex: none')}">Make my video</a>
</div>`,`class Component extends DCLogic {
constructor(props) { super(props); this.state = { pick: 'b', from: 48 }; }
renderVals() {
const s = this.state, a = s.pick === 'a', f = ${JSON.stringify(LK.F)}, mmss = (n) => Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0');
const bar = (n, h, H, step) => ({ x: n * step, y: (H - h) / 2, h });
return { a, b: !a, oa: a ? 1 : 0, ob: a ? 0 : 1, bgA: a ? '${K}' : '${W}', fgA: a ? '${W}' : '${K}', bgB: a ? '${W}' : '${K}', fgB: a ? '${K}' : '${W}',
pickA: () => this.setState({ pick: 'a' }), pickB: () => this.setState({ pick: 'b' }), from: s.from, move: (e) => this.setState({ from: +e.target.value, pick: 'b' }),
window: mmss(s.from) + ' to ' + mmss(s.from + 60) + '.',
mine: Array.from({ length: 48 }, (_, n) => bar(n, 4 + f[n >> 2] * (3 + (n * 7 % 5) * 0.35), 44, 6.3)),
song: Array.from({ length: 60 }, (_, n) => { const t = n * 3.4, on = t >= s.from && t <= s.from + 60; return { ...bar(n, 10 + (Math.abs(Math.sin(n * 1.7) + Math.sin(n * 0.43)) * 20), 52, 5.05), c: on ? '${T}' : 'currentColor', o: on ? 1 : 0.4 }; }) };
}
}`);

// ---- 8 friend
file('Friend','What a friend sees',390,844,`<div style="position: relative; width: 390px; height: 844px; box-sizing: border-box; overflow: hidden; background: ${M}; color: ${K}; font-family: ${FD}">
<div style="position: relative; z-index: 2; padding: 32px 24px 0"><h1 style="margin: 0; font-size: 58px; line-height: .94; letter-spacing: -.04em">Kemi sent you their year.</h1><p style="margin: 16px 0 0; font-size: 19px; line-height: 1.4">About a minute, best with sound on.</p></div>
<div style="position: absolute; z-index: 1; left: -65px; top: 268px">${disc('width: 520px; height: 520px')}</div>
<a href="Listen.dc.html" aria-label="Play Kemi’s year" style="${round(W,K,96)}; position: absolute; z-index: 3; left: 147px; top: 480px"><svg viewBox="0 0 24 24" width="44" height="44" aria-hidden="true"><path d="M7 4.5v15l13-7.5z" fill="currentColor"></path></svg></a>
<div style="position: absolute; z-index: 3; left: 0; right: 0; bottom: 0; padding: 20px 24px 28px; background: ${P}; color: ${R}; display: flex; align-items: center; justify-content: space-between; gap: 14px"><span style="font-size: 18px; line-height: 1.3; font-weight: 500">What would yours sound like?</span><a href="Main.dc.html" style="${btn(M,K,'flex: none; padding: 0 22px')}">Make mine</a></div>
</div>`);

// ---- 9 own site
file('OwnSite','On your own site',390,844,`<div style="width: 390px; height: 844px; box-sizing: border-box; overflow: hidden; background: ${S}; color: ${K}; font-family: ${FD}; padding: 12px 24px 28px; display: flex; flex-direction: column; gap: 16px">
<a href="Share.dc.html" aria-label="Back to sharing" style="display: inline-flex; align-items: center; width: 44px; height: 44px; flex: none">${ic.back}</a>
<h1 style="margin: 0; font-size: 46px; line-height: .98; letter-spacing: -.035em; text-wrap: balance">Put it on your own site.</h1>
<div role="img" aria-label="A personal website with Kemi’s year placed in the page" style="flex: 1; min-height: 0; overflow: hidden; border-radius: 14px; background: ${W}; padding: 16px 18px 0; display: flex; flex-direction: column; gap: 12px"><div style="display: flex; justify-content: space-between; font-size: 15px"><strong>Kemi</strong><span>Paintings &nbsp; Notes &nbsp; 2026</span></div><div style="position: relative; flex: 1; overflow: hidden; border-radius: 8px 8px 0 0; background: ${M}"><div style="position: absolute; left: 118px; top: 22px">${disc('width: 320px; height: 320px')}</div><div style="position: absolute; left: 16px; top: 14px; font-size: 30px; line-height: .95; letter-spacing: -.035em; font-weight: 700">Kemi’s<br>2026</div><div style="position: absolute; left: 16px; bottom: 16px; display: flex; align-items: center; justify-content: center; width: 52px; height: 52px; border-radius: 50%; background: ${W}">${ic.play}</div></div></div>
<section style="display: flex; flex-direction: column; gap: 8px"><h2 style="margin: 0; font-size: 22px; line-height: 1.15; letter-spacing: -.01em">Paste one line</h2><p style="margin: 0; font-size: 16px; line-height: 1.4">Works where your site allows embeds. Turn your link off and it disappears.</p><div style="display: flex; align-items: center; gap: 10px; min-height: 56px; padding: 0 6px 0 18px; border-radius: 28px; background: ${W}"><code style="flex: 1; min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; font: 400 14px/1.4 ${FM}">&lt;iframe src="https://sonanno.example/7kq2m"&gt;&lt;/iframe&gt;</code><button type="button" onClick="{{ copy }}" style="${btn(K,W,'flex: none; min-height: 44px; padding: 0 18px; font-size: 16px')}">{{ label }}</button></div></section>
<section style="display: flex; flex-direction: column; gap: 8px"><h2 style="margin: 0; font-size: 22px; line-height: 1.15; letter-spacing: -.01em">Or download the page</h2><p style="margin: 0; font-size: 16px; line-height: 1.4">One file with your cards, music and letter inside. It keeps working without us.</p><button type="button" style="${btn(K,W,'font-size: 17px')}">Download my page</button></section>
</div>`,`class Component extends DCLogic {
constructor(props) { super(props); this.state = { copied: false }; }
renderVals() { return { label: this.state.copied ? 'Copied' : 'Copy', copy: () => this.setState({ copied: true }) }; }
}`);

const STUDIO_H=1664,BX=1360;
const B=(x,y,w,h,title,x2={})=>({x,y,w,h,title,is_interactive:true,...x2}), Y2=1290;
const PG={page:'looks',is_interactive:undefined};
const boards={'Main.dc.html':B(0,0,1280,HOME_H,'Landing page',{expand:'fill'}),'Questions.dc.html':B(1360,0,390,844,'Questions 2 to 7'),'Listen.dc.html':B(1830,0,390,844,'Cards and music'),'Email.dc.html':B(2300,0,390,844,'Sign in by email'),
'Studio.dc.html':B(BX,Y2,1280,STUDIO_H,'Studio',{expand:'fill'}),'Letter.dc.html':B(2720,Y2,390,844,'The letter'),'Sound.dc.html':B(3190,Y2,390,844,'Pick the sound'),'Share.dc.html':B(3660,Y2,390,844,'Share'),'Friend.dc.html':B(4130,Y2,390,844,'What a friend sees'),'OwnSite.dc.html':B(4600,Y2,390,844,'On your own site')};
LK.LOOKS.forEach((l,i)=>boards[`Look${l.id}.dc.html`]=B(0,i*964,2500,844,l.id,PG));
fs.writeFileSync('project/canvas.json',JSON.stringify({v:3,createdOnFiles:{v:1,at:'2026-12-16T09:51:33.752Z'},title:'Sonanno flow',launch:{view:'canvas',page:'looks'},pages:[{id:'flow',name:'Flow'},{id:'looks',name:'Looks'}],boards,order:Object.keys(boards),
notes:{before:{x:0,y:-250,text:'Before sign-in: anyone can answer, see cards and hear music',kind:'title1',maxW:2690},after:{x:BX,y:Y2-250,text:'After sign-in: studio, letter, sound, sharing, your own site',kind:'title1',maxW:3630},
sample:{x:2770,y:0,w:280,text:'Kemi and the answers are made up. What you type in the questions does not carry over to the later screens in this mockup.'},
looks:{x:2580,y:0,w:300,page:'looks',text:'Every picture here is drawn from the same twelve month scores. Kemi, the projects, commits and hours are made up.'}},designSystems:[]},null,1));
for(const f of fs.readdirSync('project'))console.log(f,fs.statSync('project/'+f).size);
