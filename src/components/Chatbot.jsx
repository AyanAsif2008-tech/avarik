import React, { useEffect } from 'react';
import { SITE } from '../config.js';
import { initChatbot } from '../legacy/chatbot.js';

const WA_URL = `https://wa.me/${SITE.whatsappNumber}?text=${encodeURIComponent(SITE.whatsappMessage)}`;

// Same markup as includes/footer.php; src/legacy/chatbot.js binds to it (ids/classes unchanged).
export default function Chatbot() {
  useEffect(() => initChatbot(), []);   // returns the cleanup function (StrictMode-safe)
  return (
    <div id="avChat" className="avc" data-endpoint="/api/chatbot" data-wa={WA_URL} data-email={SITE.email} data-phone={SITE.phone} data-city={SITE.address}>
      <div className="avc-nudge" hidden>
        <button type="button" className="avc-nudge-open"><span className="avc-nudge-text"></span></button>
        <button type="button" className="avc-nudge-close" aria-label="Dismiss chat suggestion"><i className="ri-close-line" aria-hidden="true"></i></button>
      </div>

      <section className="avc-panel" id="avcPanel" role="dialog" aria-label="Chat with the Avarik assistant" tabIndex={-1} hidden>
        <header className="avc-head">
          <span className="avc-avatar" aria-hidden="true"><i className="ri-robot-2-line"></i></span>
          <div className="avc-title">
            <strong>Avarik Assistant</strong>
            <span>Online &middot; automated assistant</span>
          </div>
          <button type="button" className="avc-close" aria-label="Close chat"><i className="ri-close-line" aria-hidden="true"></i></button>
        </header>
        <div className="avc-log" role="log" aria-live="polite" aria-relevant="additions" aria-label="Chat messages"></div>
        <div className="avc-chips" role="group" aria-label="Quick replies"></div>
        <form className="avc-form" autoComplete="off" noValidate>
          <input type="text" className="avc-hp" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
          <input type="text" className="avc-input" maxLength={1500} placeholder="Type your message..." aria-label="Type your message" enterKeyHint="send" />
          <button type="submit" className="avc-send" aria-label="Send message"><i className="ri-send-plane-2-fill" aria-hidden="true"></i></button>
        </form>
        <p className="avc-foot"><a href={WA_URL} target="_blank" rel="noopener">WhatsApp</a> &middot; <a href={`mailto:${SITE.email}`}>Email</a></p>
        <div className="avc-status" role="status" aria-live="polite"></div>
      </section>

      <button type="button" className="avc-launcher" aria-label="Chat with Avarik" aria-expanded="false" aria-controls="avcPanel">
        <i className="ri-chat-smile-3-fill avc-ic-open" aria-hidden="true"></i>
        <i className="ri-close-line avc-ic-close" aria-hidden="true"></i>
        <span className="avc-label">Chat with us</span>
      </button>
    </div>
  );
}
