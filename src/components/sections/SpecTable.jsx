'use client';

import Link from 'next/link';
import { toMirroredAssetUrl, normalizeInternalPath } from '../../utils/wpUrl';

export default function SpecTable({ headers = [], rows = [] }) {
  if (!rows.length && !headers.length) return null;

  return (
    <div className="dac-table-card">
      <table className="dac-table">
        {headers.length > 0 ? (
          <thead>
            <tr>
              {headers.map((col, idx) => (
                <th key={idx}>{col}</th>
              ))}
            </tr>
          </thead>
        ) : null}
        <tbody>
          {rows.map((row, rIdx) => (
            <tr key={rIdx}>
              {row.map((cell, cIdx) => {
                const imgSrc = cell?.image ? toMirroredAssetUrl(cell.image) : '';
                const hasRealBtn =
                  cell?.buttonLink && cell.buttonText && cell.buttonText !== 'Button Text';
                const btnHref = hasRealBtn ? normalizeInternalPath(cell.buttonLink) : '';
                return (
                  <td key={cIdx}>
                    {cell?.text ? <div>{cell.text}</div> : null}
                    {imgSrc ? (
                      <img
                        src={imgSrc}
                        alt={cell.text || headers[cIdx] || 'Specification'}
                        className="dac-table-cell-media"
                        loading="lazy"
                      />
                    ) : null}
                    {hasRealBtn ? (
                      btnHref.startsWith('/') ? (
                        <Link href={btnHref} className="dac-btn dac-btn-primary dac-btn-sm" style={{ marginTop: '8px' }}>
                          {cell.buttonText}
                        </Link>
                      ) : (
                        <a
                          href={btnHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="dac-btn dac-btn-primary dac-btn-sm"
                          style={{ marginTop: '8px' }}
                        >
                          {cell.buttonText}
                        </a>
                      )
                    ) : null}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
