import React from 'react';
import { Link } from 'react-router-dom';
import { Icon, SvgIcon, WhatsappIcon } from './Icon.jsx';
import { projectImage, projectLink } from '../lib/util.js';
import { useProjects, delay } from './hooks.js';

const pad2 = (n) => String(n).padStart(2, '0');
const accentOf = (p) => (/^#[0-9a-fA-F]{6}$/.test((p && p.accent) || '') ? p.accent : '#C6F432');

export function Project({ p, num = 0 }) {
  const accent = accentOf(p);
  const tags = String(p.tags || '').split(',').map((t) => t.trim()).filter(Boolean);
  const img = projectImage(p);
  const url = projectLink(p);
  const domain = String(p.title || '').replace(/[^a-z0-9]+/gi, '').toLowerCase() + '.com';
  return (
    <article className="project sc-slide" style={{ '--accent': accent }} data-category={p.category}>
      <div className="sc-info">
        <div className="sc-head">
          <span className="sc-num" aria-hidden="true">{pad2(Math.max(1, num))}</span>
          <div className="sc-title">
            <h3>{p.title}</h3>
            <p className="sc-cat">{p.category}</p>
          </div>
        </div>
        <p className="sc-desc">{p.description}</p>
        {tags.length > 0 && <div className="sc-meta"></div>}
      </div>
      <div className={'sc-media' + (img ? ' has-image' : '')}>
        {img ? (
          url ? (
            <a className="sc-shot" href={url} target="_blank" rel="noopener noreferrer" aria-label={'Visit ' + p.title}>
              <img src={img} alt={p.title + ' website screenshot'} loading="lazy" />
            </a>
          ) : (
            <div className="sc-shot"><img src={img} alt={p.title + ' website screenshot'} loading="lazy" /></div>
          )
        ) : (
          <div className="browser">
            <div className="browser-bar"><i></i><i></i><i></i><span>{domain}</span></div>
            <div className="browser-body">
              <div className="sk-hero"></div>
              <div className="sk w80"></div>
              <div className="sk w60"></div>
              <div className="sk-row"><div></div><div></div><div></div></div>
            </div>
          </div>
        )}
      </div>
    </article>
  );
}

/** Project showcase: one project at a time (slider behaviour is bound by initMain). */
export function Showcase({ projects }) {
  return (
    <div className="showcase reveal" data-showcase role="region" aria-roledescription="carousel" aria-label="Projects">
      <button className="sc-arrow sc-prev" type="button" aria-label="Previous project"><Icon name="arrow-left" size={24} /></button>
      <div className="sc-stage" aria-live="polite">
        {projects.map((p, i) => <Project key={p.id || i} p={p} num={i + 1} />)}
      </div>
      <button className="sc-arrow sc-next" type="button" aria-label="Next project"><Icon name="arrow" size={24} /></button>
      <p className="sc-count" aria-hidden="true"><span className="sc-cur">01</span> / <span className="sc-total">{pad2(projects.length)}</span></p>
    </div>
  );
}

export function Cta({ title = <>Ready to build something <em>remarkable?</em></>, button = 'Start a Project' }) {
  return (
    <section className="section" style={{ paddingTop: 0 }}>
      <div className="container">
        <div className="cta-band reveal">
          <h2>{title}</h2>
          <Link to="/contact" className="btn btn-dark btn-lg">{button} <Icon name="arrow" size={18} /></Link>
        </div>
      </div>
    </section>
  );
}

export function PageHero({ slug, title, subtitle }) {
  return (
    <section className={'page-hero hero-' + slug}>
      <div className="hero-bg">
        <div className="hero-aurora"></div>
        <div className="orb orb-1"></div>
        <HeroArt slug={slug} />
      </div>
      <div className="container">
        <h1 className="reveal" style={{ '--d': '.08s' }}>{title}</h1>
        <p className="reveal" style={{ '--d': '.16s' }}>{subtitle}</p>
      </div>
    </section>
  );
}

function PortfolioArt() {
  const { projects } = useProjects();
  const withImg = projects.filter((p) => projectImage(p) !== '');
  const without = projects.filter((p) => projectImage(p) === '');
  const shots = withImg.concat(without).slice(0, 3);
  const layers = [['w3', 0], ['w2', 1], ['w1', 2]];
  return (
    <div className="art-stage">
      {layers.map(([w, idx]) => {
        const sp = shots[idx];
        if (!sp) return null;
        const simg = projectImage(sp);
        return (
          <div className={'art-win ' + w} key={w}>
            {simg ? <img className="art-shot" src={simg} alt="" /> : <div className="art-shot art-shot-empty" style={{ '--c': accentOf(sp) }}><span>{sp.title}</span></div>}
          </div>
        );
      })}
    </div>
  );
}

const TILES = [['code', 50, 22, 'big'], ['layout', 76, 40, ''], ['cart', 24, 42, 'blue'], ['database', 50, 58, 'blue'], ['search', 80, 76, ''], ['wrench', 22, 76, '']];

function AboutArt() {
  return (
    <div className="about-hero-media">
      <div className="media-frame story-clean">
        <svg className="about-story-desk" viewBox="0 0 600 420" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
          <defs>
            <linearGradient id="dkTop" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2d2f36" /><stop offset="1" stopColor="#1a1b1f" /></linearGradient>
            <linearGradient id="dkEdge" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3c3e46" /><stop offset="1" stopColor="#121316" /></linearGradient>
            <linearGradient id="dkLeg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#25262b" /><stop offset="1" stopColor="#25262b" stopOpacity="0" /></linearGradient>
            <linearGradient id="dkMon" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#3d3f46" /><stop offset="1" stopColor="#141518" /></linearGradient>
            <linearGradient id="dkLeaf" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#6f9a10" /><stop offset="1" stopColor="#C6F432" /></linearGradient>
            <radialGradient id="dkGlow" cx=".5" cy=".5" r=".5"><stop offset="0" stopColor="#C6F432" stopOpacity=".30" /><stop offset=".55" stopColor="#3DA9FF" stopOpacity=".16" /><stop offset="1" stopColor="#3DA9FF" stopOpacity="0" /></radialGradient>
            <radialGradient id="dkFloor" cx=".5" cy=".5" r=".5"><stop offset="0" stopColor="#C6F432" stopOpacity=".28" /><stop offset="1" stopColor="#C6F432" stopOpacity="0" /></radialGradient>
            <pattern id="dkKeys" width="9" height="6" patternUnits="userSpaceOnUse"><rect x="1" y="1" width="7" height="4" rx="1.2" fill="#363840" /></pattern>
            <clipPath id="dkClip"><rect x="160" y="80" width="280" height="168" rx="6" /></clipPath>
          </defs>
          <ellipse className="dk-glow" cx="300" cy="190" rx="270" ry="170" fill="url(#dkGlow)" />
          <rect x="40" y="396" width="12" height="24" fill="url(#dkLeg)" />
          <rect x="548" y="396" width="12" height="24" fill="url(#dkLeg)" />
          <polygon points="70,330 530,330 592,386 8,386" fill="url(#dkTop)" />
          <path d="M70 330 H530 L592 386" fill="none" stroke="rgba(198,244,50,.35)" strokeWidth="1.2" />
          <rect x="8" y="386" width="584" height="12" rx="4" fill="url(#dkEdge)" />
          <ellipse cx="300" cy="352" rx="150" ry="16" fill="url(#dkFloor)" />
          <rect x="288" y="256" width="24" height="76" fill="url(#dkMon)" />
          <rect x="236" y="330" width="128" height="10" rx="5" fill="url(#dkMon)" />
          <rect x="236" y="330" width="128" height="2" rx="1" fill="rgba(255,255,255,.28)" />
          <rect x="150" y="70" width="300" height="190" rx="13" fill="url(#dkMon)" stroke="rgba(255,255,255,.18)" />
          <rect x="160" y="80" width="280" height="168" rx="6" fill="#0B0B0C" />
          <circle cx="300" cy="254" r="1.8" fill="#C6F432" />
          <g clipPath="url(#dkClip)">
            <image href="/assets/img/code.png" x="160" y="80" width="280" height="168" preserveAspectRatio="xMidYMid slice" />
            <g className="dk-cursor"><path d="M372 176 l0 15 l4 -4 l3 7 l3 -1.5 l-3 -7 l5.5 0 z" fill="#fff" stroke="#0B0B0C" strokeWidth="1" /></g>
          </g>
          <polygon points="196,356 404,356 421,377 179,377" fill="#1a1b1f" stroke="rgba(255,255,255,.14)" />
          <polygon points="200,358 400,358 415,375 185,375" fill="url(#dkKeys)" />
          <rect x="252" y="369" width="96" height="4" rx="2" fill="#41444c" />
          <rect x="384" y="360" width="14" height="4" rx="1.5" fill="#C6F432" />
          <g className="dk-mouse">
            <path d="M452 352 C452 340 468 340 470 330" fill="none" stroke="#2c2e34" strokeWidth="2" />
            <rect x="443" y="352" width="18" height="26" rx="9" fill="#202126" stroke="rgba(255,255,255,.2)" />
            <path d="M452 352 V362" stroke="rgba(255,255,255,.2)" />
            <rect x="450.5" y="354" width="3" height="6" rx="1.5" fill="#C6F432" />
          </g>
          <g transform="translate(512 364)">
            <ellipse cx="0" cy="2" rx="14" ry="4" fill="rgba(0,0,0,.45)" />
            <path d="M13 -20 q11 1 10 10 q-1 8 -11 8" fill="none" stroke="#C6F432" strokeWidth="3" />
            <rect x="-13" y="-26" width="26" height="26" rx="3" fill="#C6F432" />
            <ellipse cx="0" cy="-26" rx="13" ry="4" fill="#9bc21c" />
            <ellipse cx="0" cy="-26" rx="10.5" ry="2.8" fill="#2a1b12" />
            <g className="dk-steam"><path d="M-4 -32 q-4 -6 0 -11" /><path d="M2 -32 q-4 -6 0 -11" /><path d="M8 -32 q-4 -6 0 -11" /></g>
          </g>
          <g className="dk-plant">
            <path d="M62 330 C42 304 30 286 40 252 C60 270 64 300 62 330z" fill="url(#dkLeaf)" />
            <path d="M62 330 C70 296 88 280 110 270 C106 298 86 318 62 330z" fill="url(#dkLeaf)" opacity=".92" />
            <path d="M62 330 C56 296 60 270 74 244 C86 272 78 304 62 330z" fill="url(#dkLeaf)" opacity=".85" />
          </g>
          <path d="M44 330 H80 L75 360 H49z" fill="#d8dbe0" />
          <path d="M44 330 H80 L79 335 H45z" fill="#b6bac2" />
        </svg>
      </div>
    </div>
  );
}

/** Decorative, page-specific artwork for the inner-page hero backgrounds. */
export function HeroArt({ slug }) {
  let art = null;
  switch (slug) {
    case 'about': art = <AboutArt />; break;
    case 'services':
      art = (
        <div className="art-stage">
          <svg className="links" viewBox="0 0 100 100" preserveAspectRatio="none">
            <line x1="50" y1="22" x2="76" y2="40" /><line x1="50" y1="22" x2="24" y2="42" />
            <line x1="76" y1="40" x2="50" y2="58" /><line x1="24" y1="42" x2="50" y2="58" />
            <line x1="50" y1="58" x2="80" y2="76" /><line x1="50" y1="58" x2="22" y2="76" />
            <line x1="76" y1="40" x2="80" y2="76" /><line x1="24" y1="42" x2="22" y2="76" />
          </svg>
          {TILES.map(([ic, x, y, cls], i) => (
            <div className={'art-tile ' + cls} key={ic} style={{ left: x + '%', top: y + '%', animationDelay: '-' + +(i * 0.9).toFixed(2) + 's' }}><Icon name={ic} size={cls === 'big' ? 40 : 30} /></div>
          ))}
        </div>
      );
      break;
    case 'portfolio': art = <PortfolioArt />; break;
    case 'process':
      art = (
        <svg viewBox="0 0 600 420" preserveAspectRatio="xMidYMid meet">
          <path className="track" d="M60,330 C115,330 125,215 180,215 S255,275 310,275 S380,150 430,150 S500,100 550,100" />
          <path className="route" pathLength="1" d="M60,330 C115,330 125,215 180,215 S255,275 310,275 S380,150 430,150 S500,100 550,100" />
          {[[60, 330, 1], [180, 215, 2], [310, 275, 3], [430, 150, 4]].map(([x, y, n]) => (
            <g className={'node n' + n} transform={`translate(${x} ${y})`} key={n}>
              <circle className="halo" r="22" /><circle className="core" r="17" /><text>{n}</text>
            </g>
          ))}
          <g className="node goal n5" transform="translate(550 100)">
            <circle className="halo" r="30" /><circle className="core" r="24" />
            <g style={{ color: '#0B0B0C' }}><SvgIcon name="rocket" size={34} /></g>
          </g>
        </svg>
      );
      break;
    case 'contact':
      art = (
        <svg viewBox="0 0 600 420" preserveAspectRatio="xMidYMid meet">
          <circle className="wave" cx="300" cy="210" r="110" />
          <circle className="wave w2" cx="300" cy="210" r="110" />
          <circle className="wave w3" cx="300" cy="210" r="110" />
          <circle className="orbit-ring" cx="300" cy="210" r="150" />
          <g className="orbit">
            <g transform="translate(300 60)"><g className="chan"><circle r="26" /><g><SvgIcon name="mail" size={30} /></g></g></g>
            <g transform="translate(430 285)"><g className="chan"><circle r="26" /><g><SvgIcon name="phone" size={30} /></g></g></g>
            <g transform="translate(170 285)"><g className="chan wa"><circle r="26" /><g transform="translate(-14 -14)"><WhatsappIcon size={28} /></g></g></g>
          </g>
          <g className="hub"><circle cx="300" cy="210" r="46" /><g transform="translate(300 210)"><SvgIcon name="mail" size={44} /></g></g>
        </svg>
      );
      break;
    default: return <div className={'hero-art art-' + slug} aria-hidden="true"></div>;
  }
  return <div className={'hero-art art-' + slug} aria-hidden="true">{art}</div>;
}

const FAQS = [
  ['How long does a typical website take?', 'A business website usually takes 1 to 2 weeks, depending on requirements, from kickoff to launch. Larger custom web applications and e-commerce builds take 3 to 4 weeks depending on scope. We agree on a clear timeline before we start.'],
  ['What technologies do you use?', 'We build on PHP and MySQL with modern HTML, CSS and JavaScript. This stack is fast, affordable to host, and easy to maintain, and it runs everywhere from shared hosting to cloud servers.'],
  ['Will my website work on mobile devices?', 'Absolutely. Every site we build is fully responsive and tested on phones, tablets and desktops before launch.'],
  ['Do you offer support after launch?', 'Yes. Every project includes a free support window after launch, and we offer monthly maintenance plans for updates, backups, security and performance monitoring.'],
  ['How does pricing work?', 'We quote per project after understanding your goals, so you pay for what you actually need. You get a fixed, transparent estimate with milestones: no surprises.'],
  ['Can you redesign or fix my existing website?', 'Of course. We regularly modernise outdated sites, improve speed and SEO, and fix bugs, without starting from scratch if that is not necessary.'],
];

export function Faq() {
  return (
    <div className="faq">
      {FAQS.map(([q, a], i) => (
        <details className="reveal" style={{ '--d': delay(i, 0.05) }} key={q}>
          <summary>{q}</summary>
          <p>{a}</p>
        </details>
      ))}
    </div>
  );
}

export function SectionHead({ center = false, eyebrow, title, children, style }) {
  return (
    <div className={'section-head' + (center ? ' center' : '') + ' reveal'} style={style}>
      <p className="eyebrow">{eyebrow}</p>
      <h2>{title}</h2>
      {children}
    </div>
  );
}
