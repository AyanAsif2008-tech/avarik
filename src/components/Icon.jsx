import React from 'react';

// Same names -> Remix Icon classes as icon() in includes/functions.php
const MAP = {
  code: 'ri-code-s-slash-line', layout: 'ri-layout-line', cart: 'ri-shopping-cart-2-line', database: 'ri-database-2-line',
  search: 'ri-search-line', shield: 'ri-shield-check-line', smartphone: 'ri-smartphone-line', zap: 'ri-flashlight-line',
  users: 'ri-team-line', target: 'ri-focus-2-line', heart: 'ri-heart-line', eye: 'ri-eye-line', 'eye-off': 'ri-eye-off-line',
  mail: 'ri-mail-line', phone: 'ri-phone-line', pin: 'ri-map-pin-line', clock: 'ri-time-line', check: 'ri-check-line',
  arrow: 'ri-arrow-right-line', 'arrow-ur': 'ri-arrow-right-up-line', 'arrow-left': 'ri-arrow-left-line', star: 'ri-star-fill',
  compass: 'ri-compass-3-line', pen: 'ri-pencil-line', rocket: 'ri-rocket-line', wrench: 'ri-tools-line', menu: 'ri-menu-line',
  close: 'ri-close-line', video: 'ri-movie-2-line', clapperboard: 'ri-clapperboard-line',
  sun: 'ri-sun-line', moon: 'ri-moon-line', logout: 'ri-logout-box-r-line', home: 'ri-home-4-line', inbox: 'ri-inbox-line',
  briefcase: 'ri-briefcase-line', folder: 'ri-folder-line', user: 'ri-user-line', settings: 'ri-settings-3-line', plus: 'ri-add-line',
  trash: 'ri-delete-bin-line', edit: 'ri-edit-box-line', download: 'ri-download-2-line', lock: 'ri-lock-line',
  chart: 'ri-bar-chart-line', link: 'ri-link', bell: 'ri-notification-3-line',
};

export function Icon({ name, size = 24 }) {
  return <i className={'icon ' + (MAP[name] || 'ri-question-line')} style={{ fontSize: size + 'px' }} aria-hidden="true" />;
}

const GLYPHS = { rocket: 0xf096, mail: 0xeef6, phone: 0xefec };

/** Remix glyph inside an <svg>, centred on (0,0) (svg_icon() in functions.php). */
export function SvgIcon({ name, size = 24 }) {
  if (!GLYPHS[name]) return null;
  return (
    <text className="svg-ri" fontFamily="remixicon" fontSize={size} textAnchor="middle" dominantBaseline="central" fill="currentColor" aria-hidden="true">
      {String.fromCodePoint(GLYPHS[name])}
    </text>
  );
}

export function WhatsappIcon({ size = 30 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M17.5 14.4c-.3-.1-1.7-.8-2-.9-.3-.1-.5-.1-.7.1-.2.3-.8.9-.9 1.1-.2.2-.3.2-.6.1-.3-.1-1.2-.5-2.4-1.5-.9-.8-1.5-1.8-1.6-2.1-.2-.3 0-.5.1-.6l.4-.5c.1-.2.2-.3.3-.5.1-.2 0-.4 0-.5l-.9-2.1c-.2-.5-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.4s1 2.8 1.2 3c.1.2 2 3.1 4.9 4.3.7.3 1.2.5 1.6.6.7.2 1.3.2 1.8.1.5-.1 1.7-.7 1.9-1.4.2-.7.2-1.2.2-1.4-.1-.1-.3-.2-.6-.3zM12 2a10 10 0 0 0-8.6 15L2 22l5.1-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2z" />
    </svg>
  );
}

export default Icon;
