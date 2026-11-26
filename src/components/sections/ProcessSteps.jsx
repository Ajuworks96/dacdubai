export function DiamondSteps({ items = [] }) {
  if (!items.length) return null;
  return (
    <div className="dac-diamond-timeline">
      {items.map((step, idx) => (
        <div key={idx} className="dac-diamond-step">
          <div className="dac-diamond-badge" aria-hidden="true">
            <span>{idx + 1}</span>
          </div>
          <div className="dac-diamond-body">
            <h4>{step.title}</h4>
            {step.description ? <p>{step.description}</p> : null}
          </div>
        </div>
      ))}
    </div>
  );
}

export function NumberedSteps({ items = [] }) {
  if (!items.length) return null;
  const gridClass = items.length === 2 || items.length === 4 ? 'dac-grid-2' : 'dac-grid-3';
  return (
    <div className={gridClass}>
      {items.map((step, idx) => (
        <div key={idx} className="dac-numbered-card">
          <div className="dac-circle-num">{step.number || String(idx + 1).padStart(2, '0')}</div>
          <div className="dac-numbered-body">
            <h4>{step.title}</h4>
            {step.description ? <p>{step.description}</p> : null}
          </div>
        </div>
      ))}
    </div>
  );
}
