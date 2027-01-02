import { createFileRoute, useHydrated } from '@tanstack/react-router';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Swords, RotateCcw, Shield } from 'lucide-react';
import bodyA from '../assets/fighter-a-body.png.asset.json';
import weaponA from '../assets/fighter-a-weapon.png.asset.json';
import bodyB from '../assets/fighter-b-body.png.asset.json';
import weaponB from '../assets/fighter-b-weapon.png.asset.json';
import cageArena from '../assets/modern-cage.webp.asset.json';
import { isWounded } from '../lib/battle-appearance';

type Side = 'a' | 'b';
type Zone = 'head' | 'chest' | 'belt' | 'legs';
type Kind = 'hit' | 'crit' | 'dodge' | 'block';
type Fx = { id: number; attacker: Side; zone: Zone; kind: Kind; dmg: number };
type Hp = { a: number; b: number };
const MAX_HP = 1200;
const GUARD_COUNT = 2;
const ZONE_ORDER: Zone[] = ['head', 'chest', 'belt', 'legs'];
// y: height of the zone on the figure; hit/wind/parry: weapon angles for that zone.
const ZONES: Record<Zone, { label: string; y: number; hit: number; wind: number; parry: number }> = {
  head: { label: 'Baş', y: 9, hit: -90, wind: -150, parry: -110 },
  chest: { label: 'Sinə', y: 31, hit: -58, wind: -125, parry: -80 },
  belt: { label: 'Bel', y: 46, hit: -42, wind: -110, parry: -45 },
  legs: { label: 'Ayaq', y: 72, hit: -10, wind: -85, parry: 0 },
};
const fighters = {
  a: { name: 'Admin', body: bodyA.url, weapon: weaponA.url, alt: 'Zümrüd dəstli döyüşçü' },
  b: { name: 'Vampir', body: bodyB.url, weapon: weaponB.url, alt: 'Qırmızı dəstli rəqib vampir' },
};

export const Route = createFileRoute('/doyus')({
  head: () => ({
    meta: [
      { title: 'Canlı döyüş səhnəsi · CLAN.AZ' },
      { name: 'description', content: 'CLAN.AZ döyüş raundlarının hərəkətli görünüşünün sınağı: 4 zərbə yeri, 2 müdafiə, silahla zərbə və blok.' },
      { property: 'og:title', content: 'Canlı döyüş səhnəsi · CLAN.AZ' },
      { property: 'og:description', content: 'Döyüş raundlarının hərəkətli sınaq görünüşü.' },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary' },
    ],
  }),
  component: BattleDemo,
});

function describe(fx: Fx) {
  const zone = ZONES[fx.zone].label;
  const crit = fx.kind === 'crit' ? 'Kritik! ' : '';
  if (fx.attacker === 'a') {
    if (fx.kind === 'block') return `${zone} — Vampir silahı ilə blokladı.`;
    if (fx.kind === 'dodge') return `${zone} — Vampir yayındı.`;
    return `${zone} — ${crit}sən ${fx.dmg} zərbə vurdun.`;
  }
  if (fx.kind === 'block') return `${zone} — sən silahınla blokladın.`;
  if (fx.kind === 'dodge') return `${zone} — sən yayındın.`;
  return `${zone} — ${crit}Vampir sənə ${fx.dmg} zərbə vurdu.`;
}

function randomZones(count: number): Zone[] {
  return [...ZONE_ORDER].sort(() => Math.random() - 0.5).slice(0, count);
}

function TorchFlame({ active, side }: { active: boolean; side: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const element = canvas.current;
    const ctx = element?.getContext('2d');
    if (!element || !ctx) return;
    const width = 48, height = 80;
    const heat = new Float32Array(width * height);
    const pixels = ctx.createImageData(width, height);
    let frame = 0, last = 0;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const draw = () => {
      for (let x = 0; x < width; x++) {
        const distance = Math.abs(x - width / 2) / (width * .32);
        heat[(height - 1) * width + x] = Math.max(0, 1 - distance * distance) * (.65 + Math.random() * .35);
      }
      for (let y = 0; y < height - 1; y++) {
        for (let x = 1; x < width - 1; x++) {
          const below = (y + 1) * width + x + Math.floor(Math.random() * 3) - 1;
          heat[y * width + x] = Math.max(0, ((heat[below] ?? 0) * 2 + (heat[below - 1] ?? 0) + (heat[below + 1] ?? 0)) / 4 - .009 - Math.random() * .012);
        }
      }
      for (let i = 0; i < heat.length; i++) {
        const value = heat[i] ?? 0, offset = i * 4;
        pixels.data[offset] = 255;
        pixels.data[offset + 1] = Math.min(255, value * 390);
        pixels.data[offset + 2] = Math.max(0, (value - .6) * 600);
        pixels.data[offset + 3] = Math.min(255, value * 700);
      }
      ctx.putImageData(pixels, 0, 0);
    };
    // Warm up once so paused/reduced-motion visitors also see a complete flame.
    for (let i = 0; i < height; i++) draw();
    const tick = (time: number) => {
      if (time - last >= 1000 / 24) { last = time; draw(); }
      frame = requestAnimationFrame(tick);
    };
    if (active && !reduced) frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [active, side]);
  return <canvas ref={canvas} width={48} height={80} className="torch-flame" data-testid={`flame-${side}`} />;
}

function BattleDemo() {
  const hydrated = useHydrated();
  const [hp, setHp] = useState<Hp>({ a: MAX_HP, b: MAX_HP });
  const [fx, setFx] = useState<Fx | null>(null);
  const [busy, setBusy] = useState(false);
  const [aim, setAim] = useState<Zone>('head');
  const [guard, setGuard] = useState<Zone[]>(['head', 'chest']);
  const [log, setLog] = useState<{ id: number; text: string }[]>([]);
  const counter = useRef(0);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const [visible, setVisible] = useState(true);
  const [round, setRound] = useState(0);
  useEffect(() => {
    const visibility = () => {
      setVisible(!document.hidden);
    };
    document.addEventListener('visibilitychange', visibility);
    return () => {
      timers.current.forEach(clearTimeout);
      document.removeEventListener('visibilitychange', visibility);
    };
  }, []);
  const over = hp.a <= 0 || hp.b <= 0;
  const ready = guard.length === GUARD_COUNT;

  // Demonstration only: random outcome, the live battle formula is not touched.
  function strike(attacker: Side, zone: Zone, guarded: Zone[], current: Hp): Hp {
    const roll = Math.random();
    const base = 90 + Math.floor(Math.random() * 90);
    const kind: Kind = guarded.includes(zone) ? 'block' : roll < 0.1 ? 'dodge' : roll < 0.25 ? 'crit' : 'hit';
    const dmg = kind === 'crit' ? base * 2 : kind === 'hit' ? base : 0;
    const target: Side = attacker === 'a' ? 'b' : 'a';
    const next = { ...current, [target]: Math.max(0, current[target] - dmg) };
    const event: Fx = { id: ++counter.current, attacker, zone, kind, dmg };
    setFx(event);
    setHp(next);
    setLog((l) => [{ id: event.id, text: describe(event) }, ...l].slice(0, 6));
    return next;
  }
  function attack() {
    if (busy || over || !ready) return;
    setBusy(true);
    const nextRound = round + 1;
    setRound(nextRound);
    const myGuard = guard;
    const after = strike('a', aim, randomZones(GUARD_COUNT), hp);
    timers.current.push(
      setTimeout(() => {
        if (after.b > 0) strike('b', randomZones(1)[0] ?? 'chest', myGuard, after);
        timers.current.push(setTimeout(() => setBusy(false), 1700));
      }, 2000),
    );
  }
  function toggleGuard(zone: Zone) {
    setGuard((g) => (g.includes(zone) ? g.filter((z) => z !== zone) : g.length < GUARD_COUNT ? [...g, zone] : g));
  }
  function reset() {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setHp({ a: MAX_HP, b: MAX_HP });
    setFx(null);
    setLog([]);
    setBusy(false);
    setRound(0);
  }
  function figure(side: Side) {
    const f = fighters[side];
    const wounded = isWounded(hp[side], MAX_HP);
    const attacking = fx?.attacker === side;
    const targeted = fx !== null && fx.attacker !== side;
    const motion = attacking ? 'lunge' : targeted ? (fx.kind === 'dodge' ? 'evade' : fx.kind === 'block' ? 'guard' : 'struck') : '';
    const weaponMotion = attacking ? 'swing' : targeted && fx.kind === 'block' ? 'parry' : '';
    const z = fx ? ZONES[fx.zone] : ZONES.chest;
    const vars = { '--zy': `${z.y}%`, '--hit': `${z.hit}deg`, '--wind': `${z.wind}deg`, '--parry': `${z.parry}deg` } as CSSProperties;
    return (
      <div className={`fighter fighter-${side}${wounded ? ' wounded' : ''}`} data-testid={`fighter-${side}`} data-wounded={wounded}>
        <div className="fighter-name">{f.name}</div>
        <div className="hp-bar" role="progressbar" aria-label={`${f.name} canı`} aria-valuemin={0} aria-valuemax={MAX_HP} aria-valuenow={hp[side]}>
          <span style={{ width: `${(hp[side] / MAX_HP) * 100}%` }} />
        </div>
        <div className="hp-text">{hp[side]} / {MAX_HP}</div>
        <div className="fighter-body" style={vars} data-zone={fx?.zone ?? 'chest'}>
          <div key={fx?.id ?? 0} className={`fighter-figure ${motion}`} data-motion={motion}>
            <div className="fighter-breath">
              <div className="fighter-rig">
                <div className="fighter-parts" role="img" aria-label={f.alt}>
                  <div className="body-part part-head fighter-head">
                    <img src={f.body} alt="" width={140} height={280} />
                    {wounded && <span className="face-wound" data-testid={`face-wound-${side}`} aria-hidden="true"><i /><i /></span>}
                  </div>
                  {['torso', 'arm-right', 'leg-left', 'leg-right'].map((part) => (
                    <img key={part} src={f.body} alt="" width={140} height={280} className={`body-part part-${part}`} />
                  ))}
                  <div className="body-part part-arm-left weapon-arm">
                    <img src={f.body} alt="" width={140} height={280} className="weapon-arm-image" />
                    <img src={f.weapon} alt="" width={140} height={280} className={`fighter-weapon ${weaponMotion}`} data-motion={weaponMotion} />
                  </div>
                </div>
              </div>
            </div>
          </div>
          {targeted && fx.kind !== 'dodge' && <span key={`s${fx.id}`} className={`impact ${fx.kind}`} />}
          {targeted && (
            <span key={`t${fx.id}`} className={`float-text ${fx.kind}`}>
              {fx.kind === 'dodge' ? 'YAYINDI' : fx.kind === 'block' ? 'BLOK!' : fx.kind === 'crit' ? `KRİT! -${fx.dmg}` : `-${fx.dmg}`}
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
          <p>Dəmir qəfəs. Canlı alov. Hər raundda yeni qarşılaşma.</p>
        </section>
        <section className="arena-panel">
          <div className="cage-stage modern-cage" data-effects={visible} role="group" aria-label="Qəfəsdə 1-ə-1 döyüş">
            <img className="modern-cage-art" src={cageArena.url} alt="Ay işığında dəmir qəfəs və daş döyüş meydanı" width={960} height={720} fetchPriority="high" />
            <div className="cage-title"><span />RAUND {Math.max(1, round)}<span /></div>
            <div className="cage-atmosphere" aria-hidden="true">
              {['left', 'right'].map((side) => <div key={side} className={`arena-torch torch-${side}`}><span className="torch-light" /><TorchFlame active={visible} side={side} /><i className="torch-ember ember-one" /><i className="torch-ember ember-two" /><i className="torch-ember ember-three" /></div>)}
              <div className="floor-firelight" />
              <div className="arena-mist" />
            </div>
            <div className="arena">{figure('a')}{figure('b')}</div>
            <div className="modern-cage-front" aria-hidden="true" />
          </div>
          <div className="arena-status" role="status">
            {hp.b <= 0 ? 'Qələbə! Vampir məğlub oldu.' : hp.a <= 0 ? 'Məğlub oldun.' : (log[0]?.text ?? 'Yerləri seç və zərbə vur.')}
          </div>
          <div className="zone-pick" role="group" aria-label="Zərbə yeri">
            <b>Zərbə yeri</b>
            <div>
              {ZONE_ORDER.map((z) => (
                <button key={z} type="button" className="zone-chip attack" aria-pressed={aim === z} disabled={busy} onClick={() => setAim(z)}>{ZONES[z].label}</button>
              ))}
            </div>
          </div>
          <div className="zone-pick" role="group" aria-label="Müdafiə yerləri">
            <b>Müdafiə ({guard.length}/{GUARD_COUNT})</b>
            <div>
              {ZONE_ORDER.map((z) => (
                <button key={z} type="button" className="zone-chip defend" aria-pressed={guard.includes(z)} disabled={busy} onClick={() => toggleGuard(z)}>{ZONES[z].label}</button>
              ))}
            </div>
          </div>
          {over ? (
            <button className="spin-button" onClick={reset}><RotateCcw size={18} />YENİDƏN BAŞLA</button>
          ) : (
            <button className="spin-button" disabled={busy || !hydrated || !ready} onClick={attack}><Swords size={18} />{busy ? 'RAUND GEDİR…' : ready ? 'ZƏRBƏ VUR' : '2 MÜDAFİƏ YERİ SEÇ'}</button>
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
