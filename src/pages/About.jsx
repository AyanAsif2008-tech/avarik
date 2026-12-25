import React from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '../components/Icon.jsx';
import { PageHero, Cta } from '../components/Shared.jsx';
import { usePageMeta, useMainInit, delay } from '../components/hooks.js';

const VALUES = [
  ['pen', 'Craft first', 'We sweat the details, from spacing and typography to database queries.'],
  ['zap', 'Performance matters', 'Every millisecond counts, so speed is a feature we design for.'],
  ['users', 'Partnership', 'We work with you, not just for you. Your goals are our goals.'],
  ['shield', 'Integrity', 'Honest advice, fair pricing and no hidden surprises. Ever.'],
];
const TEAM = [
  { name: 'Ayan Asif', role: 'Co-Founder & Lead Developer', image: '/assets/img/ayan.png', about: 'Building innovative digital solutions and scalable web applications with a focus on performance, functionality and user experience.', linkedin: 'https://www.linkedin.com/in/ayan-asif-55a475388', github: 'https://github.com/AyanAsif2008-tech', instagram: 'https://www.instagram.com/avarik.digital' },
  { name: 'Ravi Kumar', role: 'Founder & Business Development Lead', image: '/assets/img/ravi.jpeg', about: 'Driving business growth through strategic partnerships, client relationships and innovative ideas that turn opportunities into success.', linkedin: 'https://www.linkedin.com/in/ravi-kumar-892058454/', github: 'https://github.com/ravikumar01-eng', instagram: 'https://www.instagram.com/avarik.digital' },
  { name: 'Abdul Rafay', role: 'Co-Founder & Marketing Lead', image: '/assets/img/rafay.jpg', about: 'Strengthening brand identity, expanding market reach and creating effective marketing strategies to drive engagement and business growth.', linkedin: 'https://www.linkedin.com/in/abdul-rafay-35b8983a2/', github: '', instagram: 'https://www.instagram.com/avarik.digital' },
];

const CARD_RESET = `
    /* About page ke cards se border aur hover glowing effect hatane ke liye */
    .card,
    .card:hover,
    .team-card,
    .team-card:hover {
        border: none !important;
        outline: none !important;
        box-shadow: none !important;
        filter: none !important;
        transform: none !important;
    }

    .card::before,
    .card::after,
    .card:hover::before,
    .card:hover::after,
    .team-card::before,
    .team-card::after,
    .team-card:hover::before,
    .team-card:hover::after {
        content: none !important;
        display: none !important;
        box-shadow: none !important;
        background: none !important;
    }
`;

export default function About() {
  usePageMeta('About Us — Avarik Web Development Studio', 'Meet Avarik: a web development studio of designers and developers building fast, beautiful, conversion-focused websites and web apps.', 'about');
  useMainInit([]);
  return (
    <>
      <PageHero slug="about" title={<>We are Avarik: a studio that builds the <em>web, beautifully.</em></>} subtitle="A small, focused team of designers and developers obsessed with craft, performance and the results our clients get." />

      <style>{CARD_RESET}</style>

      {/* Story */}
      <section className="section">
        <div className="container split">
          <div className="reveal">
            <p className="eyebrow">Our story</p>
            <h2>Born from a belief that great web work should be <em>accessible</em></h2>
            <p>Avarik started with a simple frustration: too many businesses were stuck choosing between cheap, cookie-cutter websites and expensive agencies that treated them like a ticket number.</p>
            <p>We set out to build something different: a studio where every client gets senior attention, clean custom code and a website that genuinely moves the needle. Today we partner with startups, local businesses and growing brands to launch products they are proud of.</p>
            <Link to="/portfolio" className="btn btn-primary">See our work <Icon name="arrow" size={16} /></Link>
          </div>
          <div className="split-media reveal" style={{ '--d': '.1s' }}>
            <div className="media-frame story-clean">
              <img src="/assets/img/About.png" alt="Avarik AR logo mark" />
            </div>
          </div>
        </div>
      </section>

      {/* Mission / vision */}
      <section className="section section-light">
        <div className="container">
          <div className="section-head center reveal">
            <p className="eyebrow">Purpose</p>
            <h2>What drives <em>everything we do</em></h2>
          </div>
          <div className="grid grid-3">
            <div className="card reveal"><div className="card-icon"><Icon name="target" size={26} /></div><h3>Our Mission</h3><p>To help ambitious businesses grow by delivering websites and web applications that are fast, beautiful and built to perform.</p></div>
            <div className="card reveal" style={{ '--d': '.08s' }}><div className="card-icon"><Icon name="eye" size={26} /></div><h3>Our Vision</h3><p>To be the studio founders trust first when they want a digital product built with care, honesty and technical excellence.</p></div>
            <div className="card reveal" style={{ '--d': '.16s' }}><div className="card-icon"><Icon name="heart" size={26} /></div><h3>Our Promise</h3><p>Clear communication, honest timelines and craftsmanship in every line of code, from the first call to long after launch.</p></div>
          </div>
        </div>
      </section>

      {/* Values */}
      <section className="section">
        <div className="container">
          <div className="section-head reveal">
            <p className="eyebrow">Our values</p>
            <h2>The principles we <em>build by</em></h2>
          </div>
          <div className="grid grid-4">
            {VALUES.map(([ic, t, d], i) => (
              <div className="card reveal" style={{ '--d': delay(i, 0.07) }} key={t}>
                <div className="card-icon"><Icon name={ic} size={26} /></div>
                <h3 style={{ fontSize: '1.2rem' }}>{t}</h3>
                <p>{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Team */}
      <section className="section">
        <div className="container">
          <div className="section-head center reveal">
            <p className="eyebrow">The team</p>
            <h2>The people behind <em>Avarik</em></h2>
            <p>Meet the minds, creativity and people behind our work.</p>
          </div>

          <div className="grid grid-3 ">
            {TEAM.map((m, i) => (
              <div className="card team-card reveal" style={{ '--d': delay(i, 0.07) }} key={m.name}>
                <div className="avatar"><img src={m.image} alt={m.name} /></div>
                <h3>{m.name}</h3>
                <span className="team-role">{m.role}</span>
                <p className="team-about">{m.about}</p>
                <div className="team-socials">
                  <a href={m.linkedin} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn"><i className="ri-linkedin-fill"></i></a>
                  <a href={m.github} target="_blank" rel="noopener noreferrer" aria-label="GitHub"><i className="ri-github-fill"></i></a>
                  <a href={m.instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram"><i className="ri-instagram-line"></i></a>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <Cta title={<>Let's create something <em>together.</em></>} button="Get in touch" />
    </>
  );
}
