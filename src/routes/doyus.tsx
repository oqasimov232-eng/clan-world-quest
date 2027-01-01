import { createFileRoute, useHydrated } from '@tanstack/react-router';
import { useEffect, useRef, useState } from 'react';
import { Swords, RotateCcw, Shield } from 'lucide-react';
import hero from '../assets/fighter-zumrud.asset.json';
import rival from '../assets/fighter-rival.asset.json';

type Side = 'a' | 'b';
type Fx = { id: number; attacker: Side; kind: 'hit' | 'crit' | 'dodge'; dmg: number };
type Hp = { a: number; b: number };
const MAX_HP = 1200;
const fighters = {
  a: { name: 'Admin', img: hero.url, alt: 'Zümrüd dəstli döyüşçü' },
  b: { name: 'Vampir', img: rival.url, alt: 'Qırmızı dəstli rəqib vampir' },
};

export const Route = createFileRoute('/doyus')({
  head: () => ({
    meta: [
      { title: 'Canlı döyüş səhnəsi · CLAN.AZ' },
      { name: 'description', content: 'CLAN.AZ döyüş raundlarının hərəkətli görünüşünün sınağı: zərbə, kritik və yayınma.' },
      { property: 'og:title', content: 'Canlı döyüş səhnəsi · CLAN.AZ' },
      { property: 'og:description', content: 'Döyüş raundlarının hərəkətli sınaq görünüşü.' },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary' },
    ],
  }),
  component: BattleDemo,
});

function describe(fx: Fx) {
  if (fx.attacker === 'a') {
    if (fx.kind === 'dodge') return 'Vampir zərbəndən yayındı.';
    return `${fx.kind === 'crit' ? 'Kritik! ' : ''}Sən Vampirə ${fx.dmg} zərbə vurdun.`;
  }
  if (fx.kind === 'dodge') return 'Sən zərbədən yayındın.';
  return `${fx.kind === 'crit' ? 'Kritik! ' : ''}Vampir sənə ${fx.dmg} zərbə vurdu.`;
}

function BattleDemo() {
  const hydrated = useHydrated();
  const [hp, setHp] = useState<Hp>({ a: MAX_HP, b: MAX_HP });
  const [fx, setFx] = useState<Fx | null>(null);
  const [busy, setBusy] = useState(false);
  const [log, setLog] = useState<{ id: number; text: string }[]>([]);
  const counter = useRef(0);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const over = hp.a <= 0 || hp.b <= 0;

  // Demonstration only: random outcome, the live battle formula is not touched.
  function strike(attacker: Side, current: Hp): Hp {
    const roll = Math.random();
    const base = 90 + Math.floor(Math.random() * 90);
    const kind = roll < 0.15 ? 'dodge' : roll < 0.3 ? 'crit' : 'hit';
    const dmg = kind === 'dodge' ? 0 : kind === 'crit' ? base * 2 : base;
    const target: Side = attacker === 'a' ? 'b' : 'a';
    const next = { ...current, [target]: Math.max(0, current[target] - dmg) };
    const event: Fx = { id: ++counter.current, attacker, kind, dmg };
    setFx(event);
    setHp(next);
    setLog((l) => [{ id: event.id, text: describe(event) }, ...l].slice(0, 6));
    return next;
  }
  function attack() {
    if (busy || over) return;
    setBusy(true);
    const after = strike('a', hp);
    timers.current.push(
      setTimeout(() => {
        if (after.b > 0) strike('b', after);
        timers.current.push(setTimeout(() => setBusy(false), 800));
      }, 1100),
    );
  }
  function reset() {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setHp({ a: MAX_HP, b: MAX_HP });
    setFx(null);
    setLog([]);
    setBusy(false);
  }
  function figure(side: Side) {
    const f = fighters[side];
    const attacking = fx?.attacker === side;
    const targeted = fx !== null && fx.attacker !== side;
    const motion = attacking ? 'lunge' : targeted ? (fx.kind === 'dodge' ? 'evade' : 'struck') : '';
    return (
      <div className={`fighter fighter-${side}`}>
        <div className="fighter-name">{f.name}</div>
        <div className="hp-bar" role="progressbar" aria-label={`${f.name} canı`} aria-valuemin={0} aria-valuemax={MAX_HP} aria-valuenow={hp[side]}>
          <span style={{ width: `${(hp[side] / MAX_HP) * 100}%` }} />
        </div>
        <div className="hp-text">{hp[side]} / {MAX_HP}</div>
        <div className="fighter-body">
          <div key={fx?.id ?? 0} className={`fighter-figure ${motion}`}>
            <img src={f.img} alt={f.alt} width={140} height={280} />
          </div>
          {targeted && fx.kind !== 'dodge' && <span key={`s${fx.id}`} className="slash" />}
          {targeted && (
            <span key={`t${fx.id}`} className={`float-text ${fx.kind}`}>
              {fx.kind === 'dodge' ? 'YAYINDI' : fx.kind === 'crit' ? `KRİT! -${fx.dmg}` : `-${fx.dmg}`}
            </span>
          )}
        </div>
      </div>
    );
  }
  return (
    <div className="fortune-page">
      <header className="topbar">
        <a href="https://clan.az" className="wordmark">CLAN<span>.AZ</span><small>QANLI ƏFSANƏ</small></a>
        <div className="top-caption">Qədim dünya. Yeni əfsanələr.</div>
        <span className="preview-tag">SINAQ GÖRÜNÜŞÜ</span>
      </header>
      <main className="page-wrap">
        <section className="intro">
          <div className="eyebrow"><span /> DÖYÜŞ MEYDANI</div>
          <h1>Canlı döyüş</h1>
          <p>Raund yazısı əvəzinə hərəkətli zərbə, kritik və yayınma.</p>
        </section>
        <section className="arena-panel">
          <div className="arena">{figure('a')}{figure('b')}</div>
          <div className="arena-status" role="status">
            {hp.b <= 0 ? 'Qələbə! Vampir məğlub oldu.' : hp.a <= 0 ? 'Məğlub oldun.' : (log[0]?.text ?? 'Zərbə vur və raundu izlə.')}
          </div>
          {over ? (
            <button className="spin-button" onClick={reset}><RotateCcw size={18} />YENİDƏN BAŞLA</button>
          ) : (
            <button className="spin-button" disabled={busy || !hydrated} onClick={attack}><Swords size={18} />{busy ? 'RAUND GEDİR…' : 'ZƏRBƏ VUR'}</button>
          )}
          <ol className="round-log" aria-label="Son raundlar">
            {log.slice(1).map((l) => <li key={l.id}>{l.text}</li>)}
          </ol>
        </section>
        <div className="demo-notice"><Shield size={15} /> Bu, ayrıca görünüş sınağıdır. Canlı oyundakı döyüş hesablamasına toxunmur.</div>
      </main>
    </div>
  );
}
