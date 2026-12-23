import React, { useState } from 'react';
import { Icon, WhatsappIcon } from '../components/Icon.jsx';
import { PageHero, Faq } from '../components/Shared.jsx';
import { usePageMeta, useMainInit } from '../components/hooks.js';
import { SITE } from '../config.js';
import { api } from '../lib/api.js';
import { whatsappUrl } from '../lib/util.js';

const SERVICES = ['Website Design', 'Custom Development', 'E-Commerce Store', 'Web Application', 'SEO & Performance', 'Software Development', 'Video Editing', 'Other'];
const BUDGETS = ['Under $300', '$300 – $800', '$800 – $2000', '$2000+', 'Not sure yet'];
const EMPTY = { name: '', email: '', phone: '', service: '', budget: '', message: '', website: '' };

export default function Contact() {
  usePageMeta('Contact Us Avarik Web Development Studio', 'Get in touch with Avarik. Tell us about your project and we will reply within 24 hours.', 'contact');
  useMainInit([]);

  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [notice, setNotice] = useState(null);   // success flash
  const [failed, setFailed] = useState(null);   // error flash
  const [sending, setSending] = useState(false);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    if (sending) return;
    setSending(true);
    setErrors({}); setNotice(null); setFailed(null);
    try {
      const d = await api('/contact', { method: 'POST', body: form });
      setNotice(d.message || 'Thank you! Your message has been sent.');
      setForm(EMPTY);
    } catch (err) {
      if (err.data && err.data.errors) setErrors(err.data.errors);
      else setFailed(err.message);
    } finally {
      setSending(false);
    }
  }

  const phone = SITE.phone.replace(/\s+/g, '');

  return (
    <>
      <PageHero slug="contact" title={<>Let's talk about <em>your project.</em></>} subtitle="Tell us what you are building. We reply to every enquiry within 24 hours, usually much sooner." />

      <section className="section">
        <div className="container contact-grid">

          {/* Info */}
          <div className="reveal">
            <p className="eyebrow">Get in touch</p>
            <h2>We'd love to <em>hear from you</em></h2>
            <p className="lead">Have a question, an idea or a full brief? Send us a message and let's find the best way to bring it to life.</p>

            <div className="info-list">
              <div className="info-item">
                <div className="card-icon"><Icon name="mail" size={22} /></div>
                <div><h4>Email us</h4><a href={'mailto:' + SITE.email}>{SITE.email}</a></div>
              </div>
              <div className="info-item">
                <div className="card-icon"><Icon name="phone" size={22} /></div>
                <div><h4>Call us</h4><a href={'tel:' + phone}>{SITE.phone}</a></div>
              </div>
              <div className="info-item">
                <div className="card-icon" style={{ background: '#25D366', color: '#fff' }}><WhatsappIcon size={22} /></div>
                <div><h4>WhatsApp</h4><a href={whatsappUrl()} target="_blank" rel="noopener">Chat with us instantly</a></div>
              </div>
              <div className="info-item">
                <div className="card-icon"><Icon name="pin" size={22} /></div>
                <div><h4>Studio</h4><p>{SITE.address}</p></div>
              </div>
              <div className="info-item">
                <div className="card-icon"><Icon name="clock" size={22} /></div>
                <div><h4>Working hours</h4><p>Mon – Sat, 10:00 AM – 7:00 PM</p></div>
              </div>
            </div>
          </div>

          {/* Form */}
          <div className="form-card reveal" style={{ '--d': '.1s' }} id="form">
            <h3>Send us a message</h3>

            <div style={{ marginTop: '20px' }}>
              {notice && <div className="alert alert-success" role="status"><Icon name="check" size={20} /> <span>{notice}</span></div>}
              {failed && <div className="alert alert-error" role="alert"><span>{failed}</span></div>}
            </div>

            <form id="contactForm" onSubmit={submit} noValidate>
              <div className="hp" aria-hidden="true"><label>Leave this empty <input type="text" name="website" tabIndex={-1} autoComplete="off" value={form.website} onChange={set('website')} /></label></div>

              <div className="form-grid">
                <div className={'field ' + (errors.name ? 'has-error' : '')}>
                  <label htmlFor="name">Full name</label>
                  <input type="text" id="name" name="name" value={form.name} onChange={set('name')} placeholder="John Doe" required maxLength={120} autoComplete="name" />
                  {errors.name && <span className="err">{errors.name}</span>}
                </div>
                <div className={'field ' + (errors.email ? 'has-error' : '')}>
                  <label htmlFor="email">Email address</label>
                  <input type="email" id="email" name="email" value={form.email} onChange={set('email')} placeholder="john@company.com" required maxLength={190} autoComplete="email" />
                  {errors.email && <span className="err">{errors.email}</span>}
                </div>
                <div className={'field ' + (errors.phone ? 'has-error' : '')}>
                  <label htmlFor="phone">Phone / WhatsApp</label>
                  <input type="tel" id="phone" name="phone" value={form.phone} onChange={set('phone')} placeholder="+92 300 0000000" maxLength={40} autoComplete="tel" />
                  {errors.phone && <span className="err">{errors.phone}</span>}
                </div>
                <div className="field">
                  <label htmlFor="service">Service needed</label>
                  <select id="service" name="service" value={form.service} onChange={set('service')}>
                    <option value="">Select a service</option>
                    {SERVICES.map((s) => <option value={s} key={s}>{s}</option>)}
                  </select>
                </div>
                <div className="field full">
                  <label htmlFor="budget">Estimated budget</label>
                  <select id="budget" name="budget" value={form.budget} onChange={set('budget')}>
                    <option value="">Select a range</option>
                    {BUDGETS.map((b) => <option value={b} key={b}>{b}</option>)}
                  </select>
                </div>
                <div className={'field full ' + (errors.message ? 'has-error' : '')}>
                  <label htmlFor="message">Tell us about your project</label>
                  <textarea id="message" name="message" value={form.message} onChange={set('message')} placeholder="What are you looking to build? Goals, timeline, anything helpful…" required maxLength={4000} style={{ resize: 'none' }}></textarea>
                  {errors.message && <span className="err">{errors.message}</span>}
                </div>
                <div className="field full">
                  <button type="submit" className="btn btn-primary btn-lg" disabled={sending} style={sending ? { opacity: 0.7 } : undefined}>{sending ? 'Sending… ' : 'Send message '}<Icon name="arrow" size={18} /></button>
                </div>
              </div>
            </form>
          </div>
        </div>

        <div className="container reveal">
          <div className="map-card">
            <div className="map-frame">
              <iframe title="Avarik studio location" src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3620.0217895606065!2d67.07171697519986!3d24.863105377928004!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3eb33ea3db108f41%3A0x42acc4507358b160!2sAptech%20Learning%2C%20Shahrah%20e%20Faisal%20Center!5e0!3m2!1sen!2s!4v1795653259920!5m2!1sen!2s" width="600" height="450" style={{ border: 0 }} allowFullScreen loading="lazy" referrerPolicy="strict-origin-when-cross-origin"></iframe>
            </div>
          </div>
        </div>
      </section>

      <section className="section section-alt">
        <div className="container">
          <div className="section-head center reveal">
            <p className="eyebrow">Before you write</p>
            <h2>Quick <em>answers</em></h2>
          </div>
          <Faq />
        </div>
      </section>
    </>
  );
}
