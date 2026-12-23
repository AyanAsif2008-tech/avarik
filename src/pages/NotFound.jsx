import React from 'react';
import { PageHero, Cta } from '../components/Shared.jsx';
import { usePageMeta, useMainInit } from '../components/hooks.js';

export default function NotFound() {
  usePageMeta('Page not found — Avarik Web Development Studio', 'The page you are looking for does not exist. Head back to Avarik Web Development Studio.', 'not-found');
  useMainInit([]);
  return (
    <>
      <PageHero slug="not-found" title={<>This page <em>got lost.</em></>} subtitle="We could not find the page you were looking for. It may have moved, or the link may be mistyped." />
      <Cta title={<>Let's get you <em>back on track.</em></>} button="Get in touch" />
    </>
  );
}
