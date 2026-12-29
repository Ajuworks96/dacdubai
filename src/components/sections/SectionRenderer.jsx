'use client';

import Link from 'next/link';
import ClientLogoCarousel from './ClientLogoCarousel';
import FlipCardGrid from './FlipCardGrid';
import FaqAccordion from './FaqAccordion';
import SpecTable from './SpecTable';
import PhotoGallery from './PhotoGallery';
import StatCounters from './StatCounters';
import { decodeHtmlEntities } from '../../utils/wpContentParser';
import { attachWpImageFallbacks, handleWpImageError, toCssBgFallback } from '../../utils/wpUrl';
import { DiamondSteps, NumberedSteps } from './ProcessSteps';
import ProjectCard from '../ProjectCard';

function pickIconClass(iconKey) {
  const map = {
    check: 'fas fa-check',
    shield: 'fas fa-shield-alt',
    bolt: 'fas fa-bolt',
    cogs: 'fas fa-cogs',
    sun: 'fas fa-sun',
    headset: 'fas fa-headset',
    award: 'fas fa-award',
    mail: 'fas fa-envelope',
    map: 'fas fa-map-marker-alt',
    layers: 'fas fa-tv',
  };
  return map[iconKey] || 'fas fa-star';
}

export function ActionButtons({ items = [], isDark = false }) {
  if (!items.length) return null;
  return (
    <div className="dac-btn-group">
      {items.map((btn, idx) => {
        const cls =
          idx === 0
            ? isDark
              ? 'dac-btn dac-btn-white'
              : 'dac-btn dac-btn-primary'
            : isDark
              ? 'dac-btn dac-btn-outline-light'
              : 'dac-btn dac-btn-outline';

        if (btn.href?.startsWith('/') && !btn.external) {
          return (
            <Link key={idx} href={btn.href} className={cls}>
              {btn.label}
            </Link>
          );
        }
        return (
          <a
            key={idx}
            href={btn.href || '/contact-us/'}
            className={cls}
            {...(btn.external ? { target: '_blank', rel: 'noreferrer' } : {})}
          >
            {btn.label}
          </a>
        );
      })}
    </div>
  );
}

function renderBlock(block, idx, { isDark, projects }) {
  if (!block) return null;

  switch (block.type) {
    case 'heading': {
      const Tag = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'].includes(block.level) ? block.level : 'h2';
      const content = block.href?.startsWith('/') ? <Link href={block.href}>{block.text}</Link> : block.text;
      return (
        <Tag key={idx} className={Tag === 'h2' ? 'dac-section-heading' : undefined}>
          {content}
        </Tag>
      );
    }

    case 'richText':
      return (
        <div
          key={idx}
          ref={(el) => attachWpImageFallbacks(el)}
          className="dac-rich-text"
          dangerouslySetInnerHTML={{ __html: block.html }}
        />
      );

    case 'image':
      return (
        <div key={idx} className="dac-media-frame">
          {block.href?.startsWith('/') ? (
            <Link href={block.href}>
              <img
                src={block.src}
                alt={block.alt || 'DAC Dubai LED Solutions'}
                loading="eager"
                decoding="async"
                onError={(e) => handleWpImageError(e, block.src)}
              />
            </Link>
          ) : (
            <img
              src={block.src}
              alt={block.alt || 'DAC Dubai LED Solutions'}
              loading="eager"
              decoding="async"
              onError={(e) => handleWpImageError(e, block.src)}
            />
          )}
        </div>
      );

    case 'buttons':
      return <ActionButtons key={idx} items={block.items} isDark={isDark} />;

    case 'iconBox':
      return (
        <div key={idx} className="dac-section-intro">
          {block.title ? <h2 className="dac-section-heading">{block.title}</h2> : null}
          {block.description ? <p>{block.description}</p> : null}
        </div>
      );

    case 'featureGrid': {
      const gridClass =
        block.items.length === 1
          ? 'dac-grid-1'
          : block.items.length === 2 || block.items.length === 4
            ? 'dac-grid-2'
            : 'dac-grid-3';
      return (
        <div key={idx} className={gridClass}>
          {block.items.map((item, i) => (
            <article key={i} className="dac-feature-card">
              <div className="dac-feature-icon" aria-hidden="true">
                <i className={pickIconClass(item.iconKey)} />
              </div>
              {item.title ? <h3>{item.title}</h3> : null}
              {item.description ? <p>{item.description}</p> : null}
            </article>
          ))}
        </div>
      );
    }

    case 'imageBoxGrid': {
      const gridClass =
        block.items.length === 1 ? 'dac-grid-1' : block.items.length === 2 || block.items.length === 4 ? 'dac-grid-2' : 'dac-grid-3';
      return (
        <div key={idx} className={gridClass}>
          {block.items.map((item, i) => (
            <article key={i} className="dac-image-box">
              {item.image ? (
                <img
                  src={item.image}
                  alt={item.title || ''}
                  className="dac-image-box-img"
                  loading="eager"
                  decoding="async"
                  onError={(e) => handleWpImageError(e, item.image)}
                />
              ) : null}
              <div>
                {item.title ? <h3>{item.title}</h3> : null}
                {item.description ? <p>{item.description}</p> : null}
              </div>
            </article>
          ))}
        </div>
      );
    }

    case 'iconList':
      return (
        <ul key={idx} className="dac-checklist">
          {block.items.map((li, i) => (
            <li key={i}>
              <i className="fas fa-check-circle" aria-hidden="true" />
              {li.href ? (
                li.href.startsWith('/') ? (
                  <Link href={li.href}>{li.text}</Link>
                ) : (
                  <a href={li.href} {...(li.external ? { target: '_blank', rel: 'noreferrer' } : {})}>
                    {li.text}
                  </a>
                )
              ) : (
                <span>{li.text}</span>
              )}
            </li>
          ))}
        </ul>
      );

    case 'flipGrid':
      return <FlipCardGrid key={idx} items={block.items} />;

    case 'gallery':
      return <PhotoGallery key={idx} items={block.items} columns={block.columns} />;

    case 'counterGrid':
      return <StatCounters key={idx} items={block.items} />;

    case 'faq':
      return <FaqAccordion key={idx} items={block.items} />;

    case 'table':
      return <SpecTable key={idx} headers={block.headers} rows={block.rows} />;

    case 'diamondSteps':
      return <DiamondSteps key={idx} items={block.items} />;

    case 'numberedSteps':
      return <NumberedSteps key={idx} items={block.items} />;

    case 'logoCarousel':
      return <ClientLogoCarousel key={idx} logos={block.images} />;

    case 'projectsShowcase':
      if (!projects?.length) return null;
      return (
        <div key={idx} className="dac-project-grid">
          {projects.map((proj) => (
            <ProjectCard key={proj.slug} project={proj} />
          ))}
        </div>
      );

    case 'split':
      return (
        <div key={idx} className="dac-split">
          <div className="dac-split-col">
            {block.left.map((b, bIdx) => renderBlock(b, bIdx, { isDark, projects }))}
          </div>
          <div className="dac-split-col">
            {block.right.map((b, bIdx) => renderBlock(b, bIdx, { isDark, projects }))}
          </div>
        </div>
      );

    case 'socialLinks':
      return (
        <div key={idx} className="dac-btn-group">
          {block.items.map((soc, i) => (
            <a
              key={i}
              href={soc.href}
              target="_blank"
              rel="noopener noreferrer"
              className="dac-btn dac-btn-outline dac-btn-sm"
            >
              {soc.name}
            </a>
          ))}
        </div>
      );

    default:
      return null;
  }
}

export default function SectionRenderer({ sections = [], pageTitle = '', projects = [] }) {
  return (
    <>
      {sections.map((sec, idx) => {
        if (sec.variant === 'hero') {
          const heroTitle = decodeHtmlEntities(sec.blocks.find((b) => b.type === 'heading')?.text || pageTitle);
          const cleanPageTitle = decodeHtmlEntities(pageTitle || heroTitle);
          const isAbout = cleanPageTitle.toLowerCase().includes('about');
          const heroRich = sec.blocks.filter((b) => b.type === 'richText');
          const heroButtons = sec.blocks.find((b) => b.type === 'buttons')?.items || [];
          const otherBlocks = sec.blocks.filter(
            (b) => b.type !== 'heading' && b.type !== 'richText' && b.type !== 'buttons'
          );

          return (
            <section
              key={sec.id || idx}
              className="page-hero dac-animate-up"
              style={sec.bgImg ? { backgroundImage: toCssBgFallback(sec.bgImg) } : undefined}
            >
              <div className="dac-container page-hero-inner">
                <div className="dac-breadcrumb">
                  <Link href="/">Home</Link>
                  {!isAbout ? (
                    <>
                      <i className="fas fa-chevron-right" style={{ fontSize: '10px' }} aria-hidden="true" />
                      <Link href="/services/">Services</Link>
                    </>
                  ) : null}
                  <i className="fas fa-chevron-right" style={{ fontSize: '10px' }} aria-hidden="true" />
                  <span>{cleanPageTitle}</span>
                </div>
                <h1>{heroTitle}</h1>
                {heroRich.map((r, rIdx) => (
                  <div
                    key={rIdx}
                    className="page-hero-lead"
                    dangerouslySetInnerHTML={{ __html: r.html }}
                  />
                ))}
                <ActionButtons items={heroButtons} isDark />
                {otherBlocks.map((b, bIdx) => renderBlock(b, bIdx, { isDark: true, projects }))}
              </div>
            </section>
          );
        }

        const variantClass =
          sec.variant === 'brand-blue'
            ? 'is-blue'
            : sec.variant === 'dark'
              ? 'is-dark'
              : sec.variant === 'photo-dark'
                ? 'is-photo-dark'
                : sec.variant === 'muted'
                  ? 'is-muted'
                  : sec.variant === 'subtle'
                    ? 'is-subtle'
                    : '';

        const hasDarkBgPhoto =
          Boolean(sec.bgImg) && !sec.bgImg.toLowerCase().includes('bg-scaled');
        const inlineStyle = {};
        if (sec.bgImg && sec.variant !== 'brand-blue') {
          inlineStyle.backgroundImage = toCssBgFallback(sec.bgImg);
        }
        if (sec.bgCol && !variantClass) {
          inlineStyle.backgroundColor = sec.bgCol;
        }

        return (
          <section
            key={sec.id || idx}
            className={`dac-section ${variantClass} ${hasDarkBgPhoto ? 'has-bg-overlay' : ''}`}
            style={inlineStyle}
          >
            <div className="dac-container dac-section-stack">
              {sec.blocks.map((block, bIdx) =>
                renderBlock(block, bIdx, { isDark: sec.isDark, projects })
              )}
            </div>
          </section>
        );
      })}
    </>
  );
}
