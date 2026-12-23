import React from 'react';
import { Icon } from '../components/Icon.jsx';
import { PageHero, Cta, Faq } from '../components/Shared.jsx';
import { usePageMeta, useMainInit } from '../components/hooks.js';

const STEPS = [
  ['Discovery', 'We start with a conversation. We dig into your business, audience, competitors and goals so every decision that follows is grounded in strategy.', ['Kickoff call', 'Goals & audience', 'Scope & timeline']],
  ['Strategy & Planning', 'We map out the sitemap, features and content structure, then deliver a clear proposal with milestones and a fixed estimate.', ['Sitemap', 'Feature list', 'Proposal']],
  ['Design', 'Wireframes become polished, on-brand designs. You review and refine with us until every screen feels exactly right.', ['Wireframes', 'UI design', 'Feedback rounds']],
  ['Development', 'We build with clean PHP and MySQL, sharing previews along the way so you always see progress and can steer the result.', ['Front-end build', 'Back-end & database', 'Integrations']],
  ['Testing & Launch', 'We test across devices and browsers, tune performance and security, then take your site live smoothly.', ['QA testing', 'Speed & SEO checks', 'Go-live']],
  ['Support & Growth', 'Launch is the beginning. We provide post-launch support and can continue improving your site as your business grows.', ['Free support window', 'Maintenance plans', 'Ongoing improvements']],
];

export default function Process() {
  usePageMeta('Our Process Avarik Web Development Studio', 'See how Avarik takes your website from idea to launch: discovery, design, development, testing and ongoing support.', 'process');
  useMainInit([]);
  return (
    <>
      <PageHero slug="process" title={<>A clear process from <em>idea to launch.</em></>} subtitle="No guesswork, no surprises. Here is exactly how we turn your vision into a high-performing website." />

      <section className="section">
        <div className="container" style={{ maxWidth: '960px' }}>
          <div className="section-head reveal">
            <p className="eyebrow">Step by step</p>
            <h2>Six stages, <em>zero surprises</em></h2>
          </div>
          <div className="timeline">
            {STEPS.map(([title, desc, meta], i) => (
              <div className="step reveal" key={title}>
                <div className="step-num">{i + 1}</div>
                <div className="step-body">
                  <h3>{title}</h3>
                  <p>{desc}</p>
                  <div className="step-meta">
                    {meta.map((m) => <span key={m}>{m}</span>)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section section-light">
        <div className="container">
          <div className="section-head center reveal">
            <p className="eyebrow">What you can expect</p>
            <h2>Our <em>working principles</em></h2>
          </div>
          <div className="grid grid-3">
            <div className="card reveal"><div className="card-icon"><Icon name="compass" size={26} /></div><h3>Total transparency</h3><p>Fixed estimates, clear milestones and regular updates, so you always know where your project stands.</p></div>
            <div className="card reveal" style={{ '--d': '.08s' }}><div className="card-icon"><Icon name="users" size={26} /></div><h3>You stay involved</h3><p>Feedback rounds at every stage mean the final result reflects your vision, not our assumptions.</p></div>
            <div className="card reveal" style={{ '--d': '.16s' }}><div className="card-icon"><Icon name="rocket" size={26} /></div><h3>On-time delivery</h3><p>We plan realistically and communicate early, so launch day arrives when we said it would.</p></div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head center reveal">
            <p className="eyebrow">FAQ</p>
            <h2>Process <em>questions</em></h2>
          </div>
          <Faq />
        </div>
      </section>

      <Cta title={<>Ready to kick off <em>your project?</em></>} button="Book a free call" />
    </>
  );
}
