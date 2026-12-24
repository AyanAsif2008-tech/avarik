import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '../components/Icon.jsx';
import { Showcase, Cta, Faq } from '../components/Shared.jsx';
import { useProjects, usePageMeta, useMainInit, delay } from '../components/hooks.js';
import { initHero } from '../legacy/hero.js';

const TECH = ['PHP', 'MySQL', 'JavaScript', 'React', 'Node.js', 'HTML5', 'CSS3', 'REST APIs', 'Laravel', 'SEO'];
const SERVICES = [
  ['layout', 'Website Design', 'Modern, responsive interfaces designed around your brand and your customers, built to look stunning on every screen.'],
  ['code', 'Custom Development', 'Clean, secure PHP & MySQL development tailored to your exact business logic, with no bloated templates.'],
  ['cart', 'E-Commerce Stores', 'High-converting online stores with secure checkout, inventory management and payment integrations.'],
  ['database', 'Web Applications', 'Dashboards, portals and internal tools that automate your workflow and scale with your growth.'],
  ['video', 'Video Editing', 'Creative video editing for social media, promotional campaigns and engaging brand content.'],
  ['wrench', 'Software Development', 'Custom software, web apps and scalable systems engineered around your workflows to boost speed and reliability.'],
];
const WHY = [
  ['zap', 'Lightning fast', 'Performance-first builds that score high on speed tests.'],
  ['shield', 'Secure by default', 'Secure code that protects your forms and data.'],
  ['smartphone', 'Fully responsive', 'Pixel-perfect on phones, tablets and desktops.'],
  ['users', 'Real partnership', 'Direct access to the people building your product.'],
];

export default function Home() {
  usePageMeta('Avarik Web Development Studio', 'Avarik is a web development studio building fast, beautiful, conversion focused websites, e-commerce stores and web applications with PHP & MySQL', 'index');
  const { projects, loading } = useProjects({ featured: true, limit: 3 });
  useMainInit([loading]);
  useEffect(() => initHero(), []);

  return (
    <>
      {/* ============ HERO ============ */}
      <section className="hero">
        <div className="hero-bg"><div className="orb orb-1"></div><div className="orb orb-2"></div></div>
        <div className="container hero-inner">
          <div className="hero-copy">
            <h1 className="reveal" style={{ '--d': '.08s' }}>We craft websites that <em>grow</em> your business.</h1>
            <p className="lead reveal" style={{ '--d': '.16s' }}>Avarik is a web development studio. We design and build fast, beautiful, conversion-focused websites and web applications that turn visitors into loyal customers.</p>
            <div className="hero-actions reveal" style={{ '--d': '.24s' }}>
              <Link to="/contact" className="btn btn-primary btn-lg">Start a Project <Icon name="arrow" size={18} /></Link>
              <Link to="/portfolio" className="btn btn-ghost btn-lg">View Our Work</Link>
            </div>
          </div>

          <div className="hero-3d reveal" style={{ '--d': '.2s' }} aria-hidden="true">
            <div className="h3d-stage">
              <div className="h3d-scene">
                <span className="h3d-ring h3d-ring-a"><i></i></span>
                <span className="h3d-ring h3d-ring-b"><i></i></span>
                <div className="h3d-cube">
                  <div className="h3d-face h3d-f-front"><b>A</b></div>
                  <div className="h3d-face h3d-f-back"><Icon name="code" size={64} /></div>
                  <div className="h3d-face h3d-f-right"><Icon name="layout" size={64} /></div>
                  <div className="h3d-face h3d-f-left"><Icon name="database" size={64} /></div>
                  <div className="h3d-face h3d-f-top"><Icon name="zap" size={64} /></div>
                  <div className="h3d-face h3d-f-bottom"><Icon name="smartphone" size={64} /></div>
                </div>
                <div className="h3d-card h3d-card-b"><span className="h3d-col" style={{ '--h': '38%' }}></span><span className="h3d-col" style={{ '--h': '62%' }}></span><span className="h3d-col" style={{ '--h': '48%' }}></span><span className="h3d-col" style={{ '--h': '86%' }}></span></div>
                <div className="h3d-chip h3d-chip-a"><Icon name="code" size={22} /></div>
                <div className="h3d-chip h3d-chip-c"><Icon name="rocket" size={22} /></div>
                <span className="h3d-floor"></span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ============ TECH MARQUEE ============ */}
      <div className="marquee" aria-label="Technologies we work with">
        <div className="marquee-track">
          {[0, 1].map((r) => TECH.map((t) => <span key={r + t}>{t}</span>))}
        </div>
      </div>

      {/* ============ SERVICES ============ */}
      <section className="section">
        <div className="container">
          <div className="section-head reveal">
            <p className="eyebrow">What we do</p>
            <h2>Everything you need to <em>win online</em></h2>
            <p>From a sharp brand website to a full custom web application, we handle design, development and launch under one roof.</p>
          </div>
          <div className="grid grid-3">
            {SERVICES.map(([ic, t, d], i) => (
              <div className="card reveal" style={{ '--d': delay(i, 0.07) }} key={t}>
                <div className="card-icon"><Icon name={ic} size={26} /></div>
                <h3>{t}</h3>
                <p>{d}</p>
                <Link to="/services" className="more">Explore {t.toLowerCase()}<Icon name="arrow" size={16} /></Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ============ ABOUT PREVIEW ============ */}
      <section className="section section-light">
        <div className="container split">
          <div className="split-media reveal">
            <div className="media-frame why-visual-clean">
              <img src="/assets/img/why-avarik.jpg" alt="Avarik N logo mark" />
            </div>
          </div>

          <div className="reveal" style={{ '--d': '.1s' }}>
            <p className="eyebrow">Why Avarik</p>
            <h2>A studio that treats your project <em>like its own</em></h2>
            <p>We are a focused team of designers and developers who care about craft. No templates, no shortcuts, just thoughtful, performance-driven websites built around your goals.</p>
            <ul className="checklist">
              <li><span className="tick"><Icon name="check" size={16} /></span><span><strong>Design that converts</strong>: beautiful and strategic, not just pretty.</span></li>
              <li><span className="tick"><Icon name="check" size={16} /></span><span><strong>Built for speed</strong>: lightweight code that loads in a blink.</span></li>
              <li><span className="tick"><Icon name="check" size={16} /></span><span><strong>Transparent process</strong>: clear milestones, honest timelines, no surprises.</span></li>
              <li><span className="tick"><Icon name="check" size={16} /></span><span><strong>Support after launch</strong>: we stay with you as you grow.</span></li>
            </ul>
            <Link to="/about" className="btn btn-dark">About Avarik <Icon name="arrow" size={16} /></Link>
          </div>
        </div>
      </section>

      {/* ============ FEATURED WORK ============ */}
      <section className="section">
        <div className="container">
          <div className="section-head reveal">
            <p className="eyebrow">Selected work</p>
            <h2>Projects we're <em>proud of</em></h2>
            <p>A glimpse at the websites and platforms we've built for ambitious brands.</p>
          </div>
          <Showcase projects={projects} />
          <div style={{ textAlign: 'center', marginTop: '50px' }} className="reveal">
            <Link to="/portfolio" className="btn btn-ghost btn-lg">View Full Portfolio <Icon name="arrow-ur" size={18} /></Link>
          </div>
        </div>
      </section>

      {/* ============ PROCESS PREVIEW ============ */}
      <section className="section section-alt">
        <div className="container">
          <div className="section-head center reveal">
            <p className="eyebrow">How we work</p>
            <h2>A simple process, <em>brilliant results</em></h2>
          </div>
          <div className="mini-steps">
            <div className="mini-step reveal"><h4>Discover</h4><p>We learn your goals, audience and competition.</p></div>
            <div className="mini-step reveal" style={{ '--d': '.08s' }}><h4>Design</h4><p>Wireframes and visuals shaped around your brand.</p></div>
            <div className="mini-step reveal" style={{ '--d': '.16s' }}><h4>Develop</h4><p>Clean, fast, secure code with regular previews.</p></div>
            <div className="mini-step reveal" style={{ '--d': '.24s' }}><h4>Launch</h4><p>Testing, go-live and ongoing support.</p></div>
          </div>
          <div style={{ textAlign: 'center', marginTop: '50px' }} className="reveal">
            <Link to="/process" className="btn btn-primary">See the full process <Icon name="arrow" size={16} /></Link>
          </div>
        </div>
      </section>

      {/* ============ WHY ============ */}
      <section className="section">
        <div className="container">
          <div className="section-head center reveal">
            <p className="eyebrow">The Avarik difference</p>
            <h2>Why clients <em>choose us</em></h2>
          </div>
          <div className="grid grid-4">
            {WHY.map(([ic, t, d], i) => (
              <div className="card reveal" style={{ '--d': delay(i, 0.07) }} key={t}>
                <div className="card-icon"><Icon name={ic} size={26} /></div>
                <h3 style={{ fontSize: '1.2rem' }}>{t}</h3>
                <p>{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ============ FAQ ============ */}
      <section className="section">
        <div className="container">
          <div className="section-head center reveal">
            <p className="eyebrow">FAQ</p>
            <h2>Questions? <em>Answered.</em></h2>
          </div>
          <Faq />
        </div>
      </section>

      <Cta />
    </>
  );
}
