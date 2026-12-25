import React from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '../components/Icon.jsx';
import { PageHero, Cta, Faq } from '../components/Shared.jsx';
import { usePageMeta, useMainInit } from '../components/hooks.js';

const SERVICES = [
  ['web-design', 'layout', 'Website Design', 'Beautiful, on-brand interfaces that guide visitors toward action. We design with strategy, not just aesthetics.', ['Custom UI/UX design', 'Responsive layouts for every device', 'Brand-aligned visual systems', 'Interactive prototypes']],
  ['development', 'code', 'Custom Development', 'Hand-written PHP and MySQL code tailored to your needs: secure, scalable and easy to maintain.', ['PHP & MySQL back ends', 'Admin panels & content management', 'Third-party API integrations', 'Clean, documented code']],
  ['ecommerce', 'cart', 'E-Commerce', 'Online stores that make buying effortless, with checkout flows engineered to reduce drop-off.', ['Product & inventory management', 'Secure payment integration', 'Order tracking & emails', 'Discounts & customer accounts']],
  ['web-apps', 'database', 'Web Applications', 'Custom portals, dashboards and internal tools that streamline operations and delight users.', ['Role-based user access', 'Dashboards & reporting', 'Booking & management systems', 'Automation of manual workflows']],
  ['seo', 'search', 'SEO & Performance', 'Get found and load fast. Technical SEO and speed work that help you rank and convert.', ['Technical SEO audit & fixes', 'Page speed optimisation', 'Meta, schema & sitemap setup', 'Analytics & tracking']],
  ['software', 'wrench', 'Software Development', 'Tailored software systems, dashboards and internal tools designed to streamline operations and scale with your business.', ['Role-based web & admin systems', 'Relational database & API setup', 'Automated workflows & reports', 'Clean architecture & handover']],
  ['video-editing', 'video', 'Video Editing & Motion Graphics', 'Engaging, professionally edited videos that capture attention, communicate your message and strengthen your brand identity.', ['Social media reels & short-form videos', 'Promotional & marketing videos', 'Professional transitions, effects & sound design']],
];

export default function Services() {
  usePageMeta('Services Avarik Web Development Studio', 'Website design, custom PHP & MySQL development, e-commerce, web applications, SEO and maintenance from Avarik web development studio.', 'services');
  useMainInit([]);
  return (
    <>
      <PageHero slug="services" title={<>Services built to help your business <em>grow online.</em></>} subtitle="From first sketch to final launch, we cover every part of your web presence with design, development and support." />

      <section className="section section-light">
        <div className="container">
          <div className="section-head reveal">
            <p className="eyebrow">Our expertise</p>
            <h2>Seven ways we <em>move you forward</em></h2>
          </div>
          {SERVICES.map(([id, ic, title, desc, points], i) => (
            <div className="service-row reveal" id={id} key={id}>
              <div className="card-icon"><Icon name={ic} size={32} /></div>
              <div>
                <p className="eyebrow">0{i + 1}</p>
                <h3>{title}</h3>
                <p>{desc}</p>
                <Link to="/contact" className="btn btn-dark" style={{ marginTop: '10px' }}>Discuss this service <Icon name="arrow" size={16} /></Link>
              </div>
              <ul>
                {points.map((pt) => <li key={pt}><Icon name="check" size={18} /> {pt}</li>)}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* Packages */}
      <section className="section">
        <div className="container">
          <div className="section-head center reveal">
            <p className="eyebrow">Packages</p>
            <h2>Flexible ways to <em>work together</em></h2>
            <p>Every project is quoted individually. These starting points help you see what's possible. Contact us for an exact estimate.</p>
          </div>
          <div className="grid grid-3 pricing">
            <div className="card price-card reveal">
              <div className="tier">Starter</div>
              <h3>Business Website</h3>
              <p>Perfect for new businesses that need a professional online presence.</p>
              <ul>
                <li><Icon name="check" size={16} /> Up to 5 custom pages</li>
                <li><Icon name="check" size={16} /> Responsive design</li>
                <li><Icon name="check" size={16} /> Contact form with database</li>
                <li><Icon name="check" size={16} /> Basic SEO setup</li>
              </ul>
              <Link to="/contact" className="btn btn-ghost">Request a quote</Link>
            </div>
            <div className="card price-card featured reveal" style={{ '--d': '.08s' }}>
              <div className="tier">Most popular</div>
              <h3>Growth Website</h3>
              <p>For brands that want a premium site with advanced features.</p>
              <ul>
                <li><Icon name="check" size={16} /> Up to 12 custom pages</li>
                <li><Icon name="check" size={16} /> Admin panel</li>
                <li><Icon name="check" size={16} /> Advanced animations & UX</li>
                <li><Icon name="check" size={16} /> SEO & speed optimisation</li>
              </ul>
              <Link to="/contact" className="btn btn-dark">Request a quote</Link>
            </div>
            <div className="card price-card reveal" style={{ '--d': '.16s' }}>
              <div className="tier">Custom</div>
              <h3>Web Application</h3>
              <p>Full custom platforms, portals and e-commerce built for scale.</p>
              <ul>
                <li><Icon name="check" size={16} /> Custom features & logic</li>
                <li><Icon name="check" size={16} /> User accounts & roles</li>
                <li><Icon name="check" size={16} /> Payment & API integrations</li>
                <li><Icon name="check" size={16} /> Dedicated project manager</li>
              </ul>
              <Link to="/contact" className="btn btn-ghost">Request a quote</Link>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="section section-alt">
        <div className="container">
          <div className="section-head center reveal">
            <p className="eyebrow">FAQ</p>
            <h2>Common <em>questions</em></h2>
          </div>
          <Faq />
        </div>
      </section>

      <Cta />
    </>
  );
}
