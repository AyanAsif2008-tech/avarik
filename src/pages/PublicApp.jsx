import React from 'react';
import { Routes, Route } from 'react-router-dom';
import '../styles/style.css';
import '../styles/chatbot.css';
import Layout from '../components/Layout.jsx';
import Home from './Home.jsx';
import About from './About.jsx';
import Services from './Services.jsx';
import Portfolio from './Portfolio.jsx';
import Process from './Process.jsx';
import Contact from './Contact.jsx';
import NotFound from './NotFound.jsx';

export default function PublicApp() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/about" element={<About />} />
        <Route path="/services" element={<Services />} />
        <Route path="/portfolio" element={<Portfolio />} />
        <Route path="/process" element={<Process />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Layout>
  );
}
