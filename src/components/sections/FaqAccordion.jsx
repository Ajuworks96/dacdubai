'use client';

import { useState } from 'react';

function normalizeQuestion(q) {
  return String(q || '').replace(/^FAQ's\s+/i, '').trim();
}

export default function FaqAccordion({ items = [] }) {
  const [openIdx, setOpenIdx] = useState(0);
  if (!items.length) return null;

  return (
    <div className="dac-faq-list">
      {items.map((item, idx) => {
        const isOpen = openIdx === idx;
        const answers = item.answers?.filter(Boolean) || [];
        return (
          <div key={idx} className={`dac-faq-item ${isOpen ? 'is-open' : ''}`}>
            <button
              type="button"
              className="dac-faq-trigger"
              aria-expanded={isOpen}
              onClick={() => setOpenIdx(isOpen ? -1 : idx)}
            >
              <span>{normalizeQuestion(item.question)}</span>
              <span className="dac-faq-toggle" aria-hidden="true">
                <i className={isOpen ? 'fas fa-minus' : 'fas fa-plus'} />
              </span>
            </button>
            {answers.length > 0 ? (
              <div className="dac-faq-collapse" aria-hidden={!isOpen}>
                <div className="dac-faq-collapse-inner">
                  <div className="dac-faq-panel">
                    {answers.map((ans, aIdx) => (
                      <p key={aIdx}>{ans}</p>
                    ))}
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
