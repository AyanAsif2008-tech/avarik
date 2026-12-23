import React from 'react';
import { PageHero, Cta, Showcase } from '../components/Shared.jsx';
import { useProjects, usePageMeta, useMainInit } from '../components/hooks.js';

export default function Portfolio() {
  usePageMeta('Portfolio Avarik Web Development Studio', 'Explore websites, e-commerce stores and web applications designed and developed by Avarik web development studio.', 'portfolio');
  const { projects, loading } = useProjects();
  useMainInit([loading]);
  const categories = Array.from(new Set(projects.map((p) => p.category)));

  return (
    <>
      <PageHero slug="portfolio" title={<>Our work, <em>speaking for itself.</em></>} subtitle="A selection of websites and web applications we have designed and built for ambitious brands." />

      <section className="section">
        <div className="container">
          <div className="filters reveal" role="tablist" aria-label="Filter projects">
            <button className="filter-btn active" data-filter="all" type="button">All</button>
            {categories.map((c) => <button className="filter-btn" data-filter={c} type="button" key={c}>{c}</button>)}
          </div>

          <Showcase projects={projects} />
        </div>
      </section>

      <Cta title={<>Your project could be <em>next.</em></>} button="Start a Project" />
    </>
  );
}
