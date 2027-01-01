import { createFileRoute, useHydrated } from '@tanstack/react-router';
import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Volume2, VolumeX, Diamond, FlaskConical, Coins, Package, Sparkles, Shield, ScrollText, ChevronDown } from 'lucide-react';
import wheel from '../assets/clan-wheel.asset.json';
import keeper from '../assets/clan-keeper.asset.json';

const rewards = [
  {name:'5 br', detail:'Nadir mükafat', chance:1, icon:Diamond, type:'gem'},
  {name:'Əjdaha qutusu', detail:'50 minlik qutu', chance:4, icon:Package, type:'chest'},
  {name:'1 br', detail:'Brilyant', chance:5, icon:Diamond, type:'gem'},
  {name:'Təcrübə +20%', detail:'3 saat · çantaya düşür', chance:15, icon:FlaskConical, type:'potion'},
  {name:'Təcrübə +10%', detail:'3 saat · çantaya düşür', chance:12, icon:FlaskConical, type:'potion'},
  {name:'Can məcunu 20% ×5', detail:'Hər biri 3 saat', chance:23, icon:FlaskConical, type:'health'},
  {name:'250 000 qızıl', detail:'Qızıl mükafatı', chance:20, icon:Coins, type:'gold'},
  {name:'Boş', detail:'Bu dəfə bəxt gətirmədi', chance:20, icon:Shield, type:'empty'},
];
export const Route = createFileRoute('/')({
  head:()=>({meta:[{title:'Bəxt Çarxı · CLAN.AZ'},{name:'description',content:'Qədim çarxı fırlat, bəxtini sına. CLAN.AZ oyun üslubunda Bəxt Çarxının sınaq görünüşü.'},{property:'og:title',content:'Bəxt Çarxı · CLAN.AZ'},{property:'og:description',content:'Qədim xəzinənin sirrini aç.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]}),
  component: FortuneWheel,
});
function FortuneWheel(){
 const hydrated=useHydrated();
 const [sound,setSound]=useState(true);
 const [spinning,setSpinning]=useState(false);
 const [angle,setAngle]=useState(0);
 const [result,setResult]=useState<number|null>(null);
 const [rules,setRules]=useState(false);
 const timer=useRef<ReturnType<typeof setTimeout>|null>(null);
 const frame=useRef<number>(0);
 const audio=useRef<AudioContext|null>(null);
 useEffect(()=>()=>{if(timer.current)clearTimeout(timer.current); cancelAnimationFrame(frame.current); void audio.current?.close();},[]);
 function tick(){
  const ctx=audio.current; if(!ctx)return;
  const osc=ctx.createOscillator(), gain=ctx.createGain();
  osc.type='triangle';osc.frequency.setValueAtTime(1150,ctx.currentTime);osc.frequency.exponentialRampToValueAtTime(160,ctx.currentTime+.035);
  gain.gain.setValueAtTime(.10,ctx.currentTime);gain.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+.045);
  osc.connect(gain);gain.connect(ctx.destination);osc.start();osc.stop(ctx.currentTime+.05);
 }
 function spin(){
  if(spinning)return;
  setSpinning(true);setResult(null);
  if(sound){audio.current ??=new AudioContext();void audio.current.resume();}
  // Demonstration only: no charge, no persisted game reward or daily allowance.
  const roll=Math.random()*100; let total=0,selected=7;
  for(let i=0;i<rewards.length;i++){total+=rewards[i]?.chance??0;if(roll<total){selected=i;break;}}
  const offset=(360-((selected+.5)*45))%360;
  const target=angle+1800+((offset-angle%360+360)%360);
  const duration=window.matchMedia('(prefers-reduced-motion: reduce)').matches?200:4600;
  setAngle(target);
  const start=performance.now();let last=-1;
  function step(now:number){const t=Math.min((now-start)/duration,1), eased=1-Math.pow(1-t,3);const peg=Math.floor((angle+(target-angle)*eased)/15);if(peg!==last){if(sound)tick();last=peg;}if(t<1)frame.current=requestAnimationFrame(step);}
  frame.current=requestAnimationFrame(step);
  timer.current=setTimeout(()=>{setSpinning(false);setResult(selected);},duration);
 }
 return <div className="fortune-page">
  <header className="topbar"><a href="https://clan.az" className="wordmark">CLAN<span>.AZ</span><small>QANLI ƏFSANƏ</small></a><div className="top-caption">Qədim dünya. Yeni əfsanələr.</div><span className="preview-tag">SINAQ GÖRÜNÜŞÜ</span></header>
  <main className="page-wrap">
   <div className="breadcrumbs"><a href="https://clan.az"><ArrowLeft size={14}/> Oyuna qayıt</a><span>Qala / <b>Bəxt Çarxı</b></span></div>
   <section className="intro"><div className="eyebrow"><span/> QƏDİM XƏZİNƏ</div><h1>Bəxt Çarxı</h1><p>Qızılını taleyə həvalə et. Xəzinə səni gözləyir.</p></section>
   <section className="keeper-banner"><img src={keeper.url} alt="Qədim qala xəzinəsinin bələdçisi" width={2160} height={720} fetchPriority="high"/><div className="keeper-copy"><span className="eyebrow">XƏZİNƏNİN KEŞİKÇİSİ</span><h2>“Bəxt cəsurları sevir, döyüşçü.”</h2><p>Hər fırlanma yeni bir fürsətdir. Brilyantlar, məcunlar və Əjdahanın nadir qutusu… Çarxın sənin üçün nə saxladığını kəşf et.</p></div><span className="keeper-mark">✦</span></section>
   <div className="game-layout"><section className="wheel-panel"><div className="panel-top"><span><Sparkles size={15}/> TALEYİNİ SINA</span><button className="sound-button" onClick={()=>setSound(!sound)} aria-label={sound?'Səsi söndür':'Səsi aç'}>{sound?<Volume2 size={18}/>:<VolumeX size={18}/>}</button></div>
    <div className="wheel-stage"><div className="wheel-aura"/><div className="pointer"/><div className="rotor" style={{transform:`rotate(${angle}deg)`}}><img src={wheel.url} alt="Qızılı işləməli səkkiz bölməli Bəxt Çarxı" width={1024} height={1024} fetchPriority="high"/>{rewards.map((r,i)=>{const Icon=r.icon;const rad=(i+.5)*Math.PI/4;return <div key={r.name} className={`wheel-prize ${r.type}`} style={{left:`${50+30*Math.sin(rad)}%`,top:`${50-30*Math.cos(rad)}%`,transform:`translate(-50%,-50%) rotate(${(i+.5)*45}deg)`}}><Icon/><span>{i===5?'Can +20% ×5':i===1?'Əjdaha qutusu':r.name}</span></div>;})}</div><div className="wheel-center">✦</div></div>
    <div className="spin-area"><div className="price"><Coins size={19}/><strong>1 000 000</strong><span>qızıl / fırlatma</span></div><button className="spin-button" disabled={spinning||!hydrated} onClick={spin}><Sparkles size={19}/>{spinning?'ÇARX FIRLANIR…':'SINAQ FIRLATMASI'}<Sparkles size={19}/></button><div className="daily-limit">Gündə maksimum <b>2 fırlatma</b><span>•</span>Bakı vaxtı ilə yenilənir</div><div className="result" role="status">{result!==null?<><Sparkles size={17}/> {rewards[result]?.name} {result===7?'— yenidən bəxtini sına!':'— sınaq nəticəsi'}</>:<span>Çarxı fırlat və bəxtini kəşf et.</span>}</div></div>
   </section>
   <aside className="rewards-panel"><div className="section-heading"><span className="eyebrow">SƏNİ NƏ GÖZLƏYİR?</span><h2>Çarxın xəzinələri</h2><p>8 bölmə. Bir fırlanma. Sənin bəxtin.</p></div><div className="reward-list">{rewards.map((r,i)=>{const Icon=r.icon;return <div key={r.name} className={`reward-row ${i===1?'rare-row':''}`}><div className={`reward-icon ${r.type}`}><Icon size={24}/></div><div><h3>{r.name}{i===1&&<span className="rare-label">NADİR</span>}</h3><p>{r.detail}</p></div><span className="chance">{r.chance}%</span></div>;})}</div><div className="reward-note"><Package size={17}/><p>Məcunlar çantaya düşür. Təsir istifadə etdiyin andan başlayır. <b>VIP mükafatı yoxdur.</b></p></div></aside></div>
   <section className="rules-panel"><button onClick={()=>setRules(!rules)} aria-expanded={rules}><span><ScrollText size={18}/> Çarxın qaydaları</span><ChevronDown size={18} style={{transform:rules?'rotate(180deg)':'none'}}/></button>{rules&&<div className="rules-copy">Bir fırlatma 1 000 000 qızıldır. Gündəlik limit 2-dir. Məcunların təsiri 3 saat davam edir. Boş bölmədə mükafat verilmir. Buradakı fırlatma yalnız görünüş və səs sınağıdır; qızıl çıxılmır və mükafat verilmir.</div>}</section>
   <div className="demo-notice"><Shield size={15}/> Bu, ayrıca dizayn sınağıdır. Canlı oyundakı balansınıza və çantanıza təsir etmir.</div>
  </main><footer><span>CLAN.AZ <b>·</b> Qanlı Əfsanə</span><span>Hər döyüşçünün öz əfsanəsi var.</span></footer>
 </div>;
}
