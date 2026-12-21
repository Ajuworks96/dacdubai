import { normalizeInternalPath, toMirroredAssetUrl } from './wpUrl.js';

const BROCHURE_URL = 'https://online.flippingbook.com/view/268631291/';

const GLOBAL_COLORS = {
  '--e-global-color-primary': '#6EC1E4',
  '--e-global-color-secondary': '#54595F',
  '--e-global-color-text': '#7A7A7A',
  '--e-global-color-accent': '#61CE70',
  '--e-global-color-2278822': '#0531A0',
  '--e-global-color-0e463ec': '#202020',
  '--e-global-color-07b5652': '#2C2C2C',
  '--e-global-color-680ef12': '#30A610',
  '--e-global-color-f861bf6': '#FFFFFF',
};

const SERVICE_KEYWORDS = [
  ['indoor led', '/indoor-led-screen/'],
  ['outdoor led', '/outdoor-led-screen/'],
  ['transparent led', '/transparent-led-screen/'],
  ['flexible', '/flexible-led-screen/'],
  ['curved', '/flexible-led-screen/'],
  ['video wall', '/lcd-video-wall/'],
  ['interactive', '/lcd-interactive-screen/'],
  ['lcd screen', '/lcd-screen/'],
  ['2d', '/2d-3d-signage/'],
  ['3d', '/2d-3d-signage/'],
  ['pylon', '/pylon-uni-pole-signage/'],
  ['unipole', '/pylon-uni-pole-signage/'],
  ['outdoor signage', '/outdoor-signage/'],
  ['indoor signage', '/indoor-signage/'],
  ['signage', '/signages/'],
  ['indoor rental', '/indoor-rental-screen/'],
  ['outdoor rental', '/outdoor-rental-screen/'],
  ['poster rental', '/poster-rental-screen/'],
  ['poster led', '/poster-rental-screen/'],
  ['interactive rental', '/interactive-rental-screen/'],
  ['rental', '/rental-screen/'],
  ['exhibition', '/exhibition-events/'],
  ['fabric printing', '/fabric-printing/'],
  ['flex & banner', '/flex-banner-printing/'],
  ['flex and banner', '/flex-banner-printing/'],
  ['roll-up', '/rollup-popup-printing/'],
  ['rollup', '/rollup-popup-printing/'],
  ['printing', '/printing/'],
  ['vehicle', '/services/vehicle-graphic-service.html'],
  ['led floor', '/led-screen/'],
  ['fine pixel', '/indoor-led-screen/'],
];

export function resolveElementorColor(raw) {
  if (!raw) return '';
  let val = String(raw).trim();
  const varMatch = val.match(/var\(\s*(--e-global-color-[a-z0-9-]+)\s*\)/i);
  if (varMatch && GLOBAL_COLORS[varMatch[1]]) {
    val = GLOBAL_COLORS[varMatch[1]];
  }
  const lower = val.toLowerCase();
  if (
    !val ||
    lower === 'transparent' ||
    /^#[0-9a-f]{6}00$/i.test(val) ||
    /rgba\([^)]+,\s*0\s*\)/i.test(lower)
  ) {
    return '';
  }
  return val;
}

export function decodeHtmlEntities(str) {
  const s = String(str || '');
  if (!s.includes('&')) return s;
  return s
    .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(Number(dec)))
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#039;|&apos;/g, "'")
    .replace(/&ndash;/g, '–')
    .replace(/&mdash;/g, '—')
    .replace(/&nbsp;/g, ' ');
}

export function cleanText(str) {
  return decodeHtmlEntities(str)
    .replace(/\u00a0/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function resolveActionHref(rawHref, label = '', context = '') {
  const cleanedHref = String(rawHref || '').trim();
  if (cleanedHref && cleanedHref !== '#' && !cleanedHref.startsWith('#elementor-action')) {
    if (cleanedHref.startsWith('mailto:') || cleanedHref.startsWith('tel:')) return cleanedHref;
    const norm = normalizeInternalPath(cleanedHref);
    if (norm && (norm.startsWith('/') || norm.startsWith('http'))) {
      // Repair accidental WordPress attachment links
      if (norm.includes('pexels-nic-scrollstoppingphotos')) return '/contact-us/';
      return norm;
    }
  }

  const lowLabel = label.toLowerCase();
  const lowCtx = `${label} ${context}`.toLowerCase();

  if (lowLabel.includes('brochure') || lowLabel.includes('catalogue') || lowLabel.includes('catalog')) {
    return BROCHURE_URL;
  }
  if (lowLabel.includes('call') || lowLabel.includes('phone')) {
    return 'tel:+971566628833';
  }
  if (
    lowLabel.includes('quote') ||
    lowLabel.includes('consult') ||
    lowLabel.includes('contact') ||
    lowLabel.includes('enquir') ||
    lowLabel.includes('inquir') ||
    lowLabel.includes('talk') ||
    lowLabel.includes('book') ||
    lowLabel.includes('get started')
  ) {
    return '/contact-us/';
  }
  if (lowLabel.includes('project')) {
    return '/projects/';
  }

  for (const [kw, route] of SERVICE_KEYWORDS) {
    if (lowCtx.includes(kw)) return route;
  }
  return '/services/';
}

function isExternalHref(href) {
  return /^https?:\/\//i.test(href) && !href.includes('dacdubai.com');
}

function sanitizeRichHtml(container) {
  const clone = container.cloneNode(true);
  clone.querySelectorAll('style, script, noscript, iframe, object, embed, applet, form, base, meta, svg.e-font-icon-svg').forEach((el) => el.remove());
  clone.querySelectorAll('*').forEach((el) => {
    const cls = el.getAttribute('class') || '';
    if (cls) {
      const kept = cls
        .split(/\s+/)
        .filter((c) => c && !c.startsWith('elementor-') && !c.startsWith('e-') && !c.startsWith('wp-image-'))
        .join(' ');
      if (kept) el.setAttribute('class', kept);
      else el.removeAttribute('class');
    }
    el.removeAttribute('style');
    for (const attr of [...el.attributes]) {
      const name = attr.name.toLowerCase();
      if (name.startsWith('on') || name === 'srcdoc') {
        el.removeAttribute(attr.name);
      } else if (attr.name.startsWith('data-') && attr.name !== 'data-src') {
        el.removeAttribute(attr.name);
      } else if (['href', 'src', 'xlink:href'].includes(name) && /^\s*(?:javascript|vbscript|data\s*:\s*text\/html):/i.test(attr.value || '')) {
        el.removeAttribute(attr.name);
      }
    }
    if (el.tagName === 'IMG') {
      const src = toMirroredAssetUrl(el.getAttribute('src') || el.getAttribute('data-src') || '');
      if (src) el.setAttribute('src', src);
      el.removeAttribute('srcset');
      el.removeAttribute('sizes');
      el.removeAttribute('loading');
      el.setAttribute('decoding', 'async');
    }
    if (el.tagName === 'A') {
      const text = cleanText(el.textContent);
      const resolved = resolveActionHref(el.getAttribute('href'), text);
      el.setAttribute('href', resolved);
      if (isExternalHref(resolved)) {
        el.setAttribute('target', '_blank');
        el.setAttribute('rel', 'noopener noreferrer');
      } else {
        el.removeAttribute('target');
      }
    }
  });
  return clone.innerHTML.trim();
}

function extractIconInfo(el) {
  const iconEl = el.querySelector('i[class*="fa"]');
  const faClass = iconEl ? iconEl.getAttribute('class') : '';
  const svg = el.querySelector('svg');
  let iconKey = 'layers';
  const svgClass = svg?.getAttribute('class') || '';
  if (faClass.includes('check') || svgClass.includes('check')) iconKey = 'check';
  else if (faClass.includes('shield') || svgClass.includes('shield')) iconKey = 'shield';
  else if (faClass.includes('bolt') || faClass.includes('rocket') || svgClass.includes('bolt')) iconKey = 'bolt';
  else if (faClass.includes('cog') || faClass.includes('wrench') || svgClass.includes('cog')) iconKey = 'cogs';
  else if (faClass.includes('eye') || faClass.includes('sun')) iconKey = 'sun';
  else if (faClass.includes('phone') || faClass.includes('headset')) iconKey = 'headset';
  else if (faClass.includes('award') || faClass.includes('trophy') || faClass.includes('star')) iconKey = 'award';
  else if (faClass.includes('envelope') || faClass.includes('mail')) iconKey = 'mail';
  else if (faClass.includes('map')) iconKey = 'map';
  return { faClass, iconKey };
}

function extractInlineStyleProps(el) {
  const style = el.getAttribute('style') || '';
  const bgImgMatch = style.match(/background-image\s*:\s*url\(["']?([^)"']+)["']?\)/i);
  const bgColMatch = style.match(/background-color\s*:\s*([^;]+)/i);
  return {
    bgImg: bgImgMatch ? toMirroredAssetUrl(bgImgMatch[1]) : '',
    bgCol: bgColMatch ? resolveElementorColor(bgColMatch[1]) : '',
  };
}

function parseWidget(widgetEl, ctx) {
  const wType = widgetEl.getAttribute('data-widget_type') || '';
  const wId = widgetEl.getAttribute('data-id') || '';
  const wBg = ctx.bgMap[wId] || {};

  if (wType === 'heading.default' || wType === 'theme-post-title.default') {
    const h = widgetEl.querySelector('h1,h2,h3,h4,h5,h6,p,span,div.elementor-heading-title');
    if (!h) return null;
    const text = cleanText(h.textContent);
    if (!text) return null;
    const tag = /^H[1-6]$/.test(h.tagName) ? h.tagName.toLowerCase() : 'h2';
    const link = h.querySelector('a');
    return {
      type: 'heading',
      level: tag,
      text,
      href: link ? resolveActionHref(link.getAttribute('href'), text) : '',
    };
  }

  if (wType === 'text-editor.default') {
    const contentEl = widgetEl.querySelector('.elementor-widget-container') || widgetEl;
    const html = sanitizeRichHtml(contentEl);
    const text = cleanText(contentEl.textContent);
    if (!text && !html.includes('<img')) return null;
    return { type: 'richText', html, text };
  }

  if (wType === 'image.default' || wType === 'theme-site-logo.default') {
    const img = widgetEl.querySelector('img');
    if (!img) return null;
    const src = toMirroredAssetUrl(img.getAttribute('src') || img.getAttribute('data-src') || '');
    if (!src) return null;
    const a = widgetEl.querySelector('a');
    return {
      type: 'image',
      src,
      alt: cleanText(img.getAttribute('alt') || ''),
      href: a ? resolveActionHref(a.getAttribute('href'), '', ctx.pageTitle) : '',
    };
  }

  if (wType === 'button.default') {
    const a = widgetEl.querySelector('a');
    const label = cleanText(widgetEl.textContent);
    if (!label) return null;
    const href = resolveActionHref(a?.getAttribute('href'), label, ctx.lastHeading);
    return {
      type: 'buttons',
      items: [{ label, href, external: isExternalHref(href) }],
    };
  }

  if (wType === 'ucaddon_blox_btn_group.default') {
    const anchors = [...widgetEl.querySelectorAll('a')];
    const items = anchors
      .map((a) => {
        const label = cleanText(a.textContent);
        if (!label) return null;
        const href = resolveActionHref(a.getAttribute('href'), label, ctx.lastHeading);
        return { label, href, external: isExternalHref(href) };
      })
      .filter(Boolean);
    return items.length ? { type: 'buttons', items } : null;
  }

  if (wType === 'icon-box.default') {
    const title = cleanText(widgetEl.querySelector('.elementor-icon-box-title')?.textContent);
    const description = cleanText(widgetEl.querySelector('.elementor-icon-box-description')?.textContent);
    if (!title && !description) return null;
    const a = widgetEl.querySelector('.elementor-icon-box-title a, .elementor-icon-box-icon a');
    const href = a ? resolveActionHref(a.getAttribute('href'), title) : '';
    const icon = extractIconInfo(widgetEl);
    return {
      type: 'iconBox',
      ...icon,
      title,
      description,
      href,
    };
  }

  if (wType === 'image-box.default') {
    const img = widgetEl.querySelector('img');
    const title = cleanText(widgetEl.querySelector('.elementor-image-box-title')?.textContent);
    const description = cleanText(widgetEl.querySelector('.elementor-image-box-description')?.textContent);
    if (!title && !description && !img) return null;
    const a = widgetEl.querySelector('a');
    return {
      type: 'imageBox',
      image: img ? toMirroredAssetUrl(img.getAttribute('src') || '') : '',
      title,
      description,
      href: a ? resolveActionHref(a.getAttribute('href'), title) : '',
    };
  }

  if (wType === 'icon-list.default') {
    const items = [...widgetEl.querySelectorAll('.elementor-icon-list-item')]
      .map((li) => {
        const text = cleanText(li.textContent);
        if (!text) return null;
        const a = li.querySelector('a');
        let href = a ? resolveActionHref(a.getAttribute('href'), text) : '';
        if (text.toLowerCase().includes('sales@')) href = 'mailto:sales@dacdubai.com';
        if (text.includes('+971')) href = 'tel:+971566628833';
        return { text, href, external: isExternalHref(href) };
      })
      .filter(Boolean);
    return items.length ? { type: 'iconList', items } : null;
  }

  if (wType === 'flip-box.default') {
    const front = widgetEl.querySelector('.elementor-flip-box__front');
    const back = widgetEl.querySelector('.elementor-flip-box__back');
    const frontTitle = cleanText(front?.querySelector('.elementor-flip-box__layer__title')?.textContent);
    const frontDesc = cleanText(front?.querySelector('.elementor-flip-box__layer__description')?.textContent);
    const backTitle = cleanText(back?.querySelector('.elementor-flip-box__layer__title')?.textContent);
    const backDesc = cleanText(back?.querySelector('.elementor-flip-box__layer__description')?.textContent);
    const a = widgetEl.querySelector('.elementor-flip-box__button, a');
    const href = a ? resolveActionHref(a.getAttribute('href'), frontTitle || backTitle) : '';
    const frontImg = toMirroredAssetUrl(wBg.bgImg || '');
    const icon = extractIconInfo(widgetEl);
    return {
      type: 'flipBox',
      id: wId,
      frontImg,
      ...icon,
      frontTitle,
      frontDesc,
      backTitle,
      backDesc,
      href,
    };
  }

  if (wType === 'gallery.default') {
    const items = [...widgetEl.querySelectorAll('a.elementor-gallery-item')]
      .map((a) => {
        const fullUrl = toMirroredAssetUrl(a.getAttribute('href') || '');
        const imgDiv = a.querySelector('.e-gallery-image');
        const thumbUrl = toMirroredAssetUrl(imgDiv?.getAttribute('data-thumbnail') || fullUrl);
        const title = cleanText(a.getAttribute('data-elementor-lightbox-title') || '');
        if (!fullUrl && !thumbUrl) return null;
        return { fullUrl: fullUrl || thumbUrl, thumbUrl: thumbUrl || fullUrl, title };
      })
      .filter(Boolean);
    let cols = 3;
    try {
      const ds = JSON.parse(widgetEl.getAttribute('data-settings') || '{}');
      if (ds.columns) cols = Number(ds.columns) || 3;
    } catch {
      // default 3 columns
    }
    return items.length ? { type: 'gallery', columns: cols, items } : null;
  }

  if (wType === 'counter.default') {
    const numEl = widgetEl.querySelector('.elementor-counter-number');
    const value = Number(numEl?.getAttribute('data-to-value') || cleanText(numEl?.textContent)) || 0;
    const prefix = cleanText(widgetEl.querySelector('.elementor-counter-number-prefix')?.textContent);
    const suffix = cleanText(widgetEl.querySelector('.elementor-counter-number-suffix')?.textContent);
    const title = cleanText(widgetEl.querySelector('.elementor-counter-title')?.textContent);
    return { type: 'counter', value, prefix, suffix, title };
  }

  if (wType === 'nested-accordion.default') {
    const items = [...widgetEl.querySelectorAll('details.e-n-accordion-item')]
      .map((det) => {
        const q = cleanText(det.querySelector('.e-n-accordion-item-title-text')?.textContent);
        if (!q) return null;
        const region = det.querySelector('[role="region"]');
        const answers = [];
        if (region) {
          const textBlocks = [...region.querySelectorAll('p, li')].map((n) => cleanText(n.textContent)).filter(Boolean);
          if (textBlocks.length) {
            answers.push(...textBlocks);
          } else {
            const raw = cleanText(region.textContent);
            if (raw) answers.push(raw);
          }
        }
        if (!answers.length && ctx.fallbackFaqAnswers) {
          const key = q.replace(/[.?!\s]+$/g, '').toLowerCase();
          const match = ctx.fallbackFaqAnswers[key];
          if (match?.length) answers.push(...match);
        }
        return { question: q, answers };
      })
      .filter(Boolean);
    return items.length ? { type: 'faq', items } : null;
  }

  if (wType === 'ucaddon_ue_table.default') {
    const wrapper = widgetEl.querySelector('[id^="uc_ue_table_elementor_"]');
    const domId = wrapper?.getAttribute('id') || '';
    const widgetId = `uc_ue_table_elementor_${wId}`;
    const tbl =
      ctx.tablesByKey[`${ctx.slug}::${widgetId}`] ||
      ctx.tablesByKey[`${ctx.slug}::${domId}`] ||
      ctx.liveUeTables[widgetId] ||
      ctx.liveUeTables[domId] ||
      Object.values(ctx.tablesByKey).find(
        (t) => t.slug === ctx.slug && (t.widgetId === widgetId || domId.startsWith(t.widgetId))
      );
    if (!tbl) return null;
    return {
      type: 'table',
      widgetId: tbl.widgetId || widgetId,
      headers: tbl.headers || [],
      rows: tbl.rows || [],
    };
  }

  if (wType === 'ucaddon_uc_diamond_bullets.default') {
    const items = [...widgetEl.querySelectorAll('.ue_item')]
      .map((item) => {
        const title = cleanText(item.querySelector('.ue_item_title')?.textContent);
        const description = cleanText(item.querySelector('.ue_item_desc, .ue_item_description, .ue_item_text')?.textContent);
        const icon = extractIconInfo(item);
        if (!title && !description) return null;
        return { title, description, ...icon };
      })
      .filter(Boolean);
    return items.length ? { type: 'diamondSteps', items } : null;
  }

  if (wType === 'ucaddon_circle_number_widget.default') {
    const items = [...widgetEl.querySelectorAll('.circle_number_widget_layout')]
      .map((item) => {
        const number = cleanText(item.querySelector('.circle_number_text')?.textContent);
        const title = cleanText(item.querySelector('.ue-title')?.textContent);
        const description = cleanText(item.querySelector('.ue-description')?.textContent);
        if (!title && !description && !number) return null;
        return { number, title, description };
      })
      .filter(Boolean);
    if (!items.length) return null;
    return items.length === 1 ? { type: 'circleStep', ...items[0] } : { type: 'numberedSteps', items };
  }

  if (wType === 'social-icons.default') {
    const items = [...widgetEl.querySelectorAll('a.elementor-social-icon')]
      .map((a) => {
        const name = cleanText(a.textContent) || 'Social';
        const href = cleanText(a.getAttribute('href') || '');
        if (!href) return null;
        return { name, href };
      })
      .filter(Boolean);
    return items.length ? { type: 'socialLinks', items } : null;
  }

  if (wType === 'google_maps.default') {
    const iframe = widgetEl.querySelector('iframe');
    return iframe?.getAttribute('src') ? { type: 'map', src: iframe.getAttribute('src') } : null;
  }

  if (wType === 'image-carousel.default' || wType === 'ucaddon_logo_carousel.default') {
    const images = [...widgetEl.querySelectorAll('img')]
      .map((img) => ({
        src: toMirroredAssetUrl(img.getAttribute('src') || ''),
        alt: cleanText(img.getAttribute('alt') || 'Client partner'),
      }))
      .filter((x) => x.src);
    return images.length ? { type: 'logoCarousel', images } : null;
  }

  if (wType === 'loop-grid.post' || wType === 'loop-carousel.post') {
    return { type: 'projectsShowcase' };
  }

  return null;
}

function isPureGroupable(blocks, type) {
  return blocks.length > 0 && blocks.every((b) => b.type === type);
}

function mergeSiblingGroups(blocks) {
  const out = [];
  for (const block of blocks) {
    if (!block) continue;
    const prev = out[out.length - 1];
    if (block.type === 'heading') {
      ctxTrackHeading(block.text);
    }
    if (block.type === 'buttons' && prev?.type === 'buttons') {
      prev.items.push(...block.items);
      continue;
    }
    if (block.type === 'flipBox') {
      if (prev?.type === 'flipGrid') prev.items.push(block);
      else out.push({ type: 'flipGrid', items: [block] });
      continue;
    }
    if (block.type === 'flipGrid' && prev?.type === 'flipGrid') {
      prev.items.push(...block.items);
      continue;
    }
    if (block.type === 'featureGrid' && prev?.type === 'featureGrid') {
      prev.items.push(...block.items);
      continue;
    }
    if (block.type === 'circleStep') {
      if (prev?.type === 'numberedSteps') prev.items.push(block);
      else out.push({ type: 'numberedSteps', items: [block] });
      continue;
    }
    if (block.type === 'numberedSteps' && prev?.type === 'numberedSteps') {
      prev.items.push(...block.items);
      continue;
    }
    if (block.type === 'counter') {
      if (prev?.type === 'counterGrid') prev.items.push(block);
      else out.push({ type: 'counterGrid', items: [block] });
      continue;
    }
    if (block.type === 'counterGrid' && prev?.type === 'counterGrid') {
      prev.items.push(...block.items);
      continue;
    }
    if (block.type === 'imageBox') {
      if (prev?.type === 'imageBoxGrid') prev.items.push(block);
      else out.push({ type: 'imageBoxGrid', items: [block] });
      continue;
    }
    if (block.type === 'imageBoxGrid' && prev?.type === 'imageBoxGrid') {
      prev.items.push(...block.items);
      continue;
    }
    if (block.type === 'diamondSteps' && prev?.type === 'diamondSteps') {
      prev.items.push(...block.items);
      continue;
    }
    out.push(block);
  }
  return out;
}

let activeCtxHeading = '';
function ctxTrackHeading(txt) {
  activeCtxHeading = txt;
}

function extractContainerBg(el, ctx) {
  const id = el.getAttribute('data-id') || '';
  const mapBg = ctx.bgMap[id] || {};
  const inlineBg = extractInlineStyleProps(el);
  return {
    id,
    bgImg: toMirroredAssetUrl(inlineBg.bgImg || mapBg.bgImg || ''),
    bgCol: resolveElementorColor(inlineBg.bgCol || mapBg.bgCol || ''),
  };
}

function parseContainerChildren(el, ctx) {
  if (!el || el.classList?.contains('elementor-hidden-desktop')) return [];

  if (el.hasAttribute('data-widget_type')) {
    const w = parseWidget(el, { ...ctx, lastHeading: activeCtxHeading });
    if (w?.type === 'heading') activeCtxHeading = w.text;
    return w ? [w] : [];
  }

  // Unwrap e-con-inner wrapper transparently
  const inner = [...el.children].find((c) => c.classList?.contains('e-con-inner'));
  const target = inner || el;

  const childNodes = [...target.children].filter(
    (c) => !c.classList?.contains('elementor-hidden-desktop') && c.tagName !== 'STYLE' && c.tagName !== 'SCRIPT'
  );

  // If this container has multiple `.e-child` column children, check if they form a card row or a 2-col split
  const childContainers = childNodes.filter((c) => c.classList?.contains('e-con') || c.hasAttribute('data-widget_type'));
  if (!childContainers.length) return [];

  const parsedBranches = childContainers.map((child) => {
    const cBg = child.classList?.contains('e-con') ? extractContainerBg(child, ctx) : null;
    const blocks = parseContainerChildren(child, ctx);
    return { blocks, cBg };
  }).filter((b) => b.blocks.length > 0);

  if (!parsedBranches.length) return [];

  // Flatten branches if only 1 branch
  if (parsedBranches.length === 1) {
    return mergeSiblingGroups(parsedBranches[0].blocks);
  }

  // If every branch resolves to 1 single iconBox / flipBox / counter / imageBox / circleStep / diamondSteps -> group into one uniform grid!
  const allSingleType = (t) => parsedBranches.every((b) => b.blocks.length === 1 && b.blocks[0].type === t);
  if (allSingleType('flipBox')) {
    return [{ type: 'flipGrid', items: parsedBranches.map((b) => b.blocks[0]) }];
  }
  if (allSingleType('iconBox')) {
    return [{ type: 'featureGrid', items: parsedBranches.map((b) => b.blocks[0]) }];
  }
  if (allSingleType('imageBox')) {
    return [{ type: 'imageBoxGrid', items: parsedBranches.map((b) => b.blocks[0]) }];
  }
  if (parsedBranches.every((b) => b.blocks.length === 1 && b.blocks[0].type === 'imageBoxGrid')) {
    return [{ type: 'imageBoxGrid', items: parsedBranches.flatMap((b) => b.blocks[0].items) }];
  }
  if (allSingleType('circleStep')) {
    return [{ type: 'numberedSteps', items: parsedBranches.map((b) => b.blocks[0]) }];
  }

  // Handle counter branch (sometimes a counter widget + a 1-line text-editor subtitle share a child container)
  const allCounterCards = parsedBranches.every(
    (b) => b.blocks.length >= 1 && b.blocks.some((x) => x.type === 'counter') && b.blocks.length <= 2
  );
  if (allCounterCards) {
    const items = parsedBranches.map((b) => {
      const c = b.blocks.find((x) => x.type === 'counter');
      const sub = b.blocks.find((x) => x.type === 'richText');
      return { ...c, subtitle: sub?.text || '' };
    });
    return [{ type: 'counterGrid', items }];
  }

  // Handle 2-column split container cleanly without cramping grids/tables/accordions
  if (parsedBranches.length === 2) {
    const left = groupAdjacentIconBoxes(mergeSiblingGroups(parsedBranches[0].blocks));
    const right = groupAdjacentIconBoxes(mergeSiblingGroups(parsedBranches[1].blocks));
    const heavyTypes = new Set(['split', 'flipGrid', 'featureGrid', 'faq', 'table', 'diamondSteps', 'numberedSteps', 'counterGrid']);
    const hasHeavyLeft = left.some((b) => heavyTypes.has(b.type));
    const hasHeavyRight = right.some((b) => heavyTypes.has(b.type));
    const leftVisualOnly = isPureGroupable(left, 'image') || isPureGroupable(left, 'gallery');
    const rightVisualOnly = isPureGroupable(right, 'image') || isPureGroupable(right, 'gallery');
    const onlyHeadingLeft = left.length === 1 && left[0].type === 'heading';
    const onlyHeadingRight = right.length === 1 && right[0].type === 'heading';
    const canFormSplit =
      !hasHeavyLeft &&
      !hasHeavyRight &&
      !onlyHeadingRight &&
      (leftVisualOnly || rightVisualOnly || !onlyHeadingLeft) &&
      left.length <= 5 &&
      right.length <= 5;
    if (canFormSplit) {
      return [{ type: 'split', left, right }];
    }
  }

  // Otherwise merge flatly and group consecutive iconBoxes / flipBoxes / diamondSteps
  const flat = [];
  for (const branch of parsedBranches) {
    flat.push(...branch.blocks);
  }
  return groupAdjacentIconBoxes(mergeSiblingGroups(flat));
}

function groupAdjacentIconBoxes(blocks) {
  const out = [];
  for (const b of blocks) {
    if (!b) continue;
    const prev = out[out.length - 1];
    if (b.type === 'iconBox') {
      if (prev?.type === 'featureGrid') {
        prev.items.push(b);
        continue;
      }
      if (prev?.type === 'iconBox') {
        out[out.length - 1] = { type: 'featureGrid', items: [prev, b] };
        continue;
      }
    }
    out.push(b);
  }
  return out;
}

function classifySectionTheme(secIndex, blocks, bgInfo) {
  const bgImgLower = (bgInfo.bgImg || '').toLowerCase();
  const bgColLower = (bgInfo.bgCol || '').toLowerCase();
  const hasH1 = blocks.some((b) => b.type === 'heading' && b.level === 'h1');
  const isLightBgPattern = bgImgLower.includes('bg-scaled') || bgImgLower.includes('bg-1') || bgImgLower.includes('white');

  let variant = 'light';
  let isDark = false;

  if (hasH1 || (secIndex === 0 && bgImgLower && !isLightBgPattern)) {
    variant = 'hero';
    isDark = true;
  } else if (bgColLower === '#0531a0') {
    variant = 'brand-blue';
    isDark = true;
  } else if (bgImgLower && !isLightBgPattern) {
    variant = 'photo-dark';
    isDark = true;
  } else if (bgColLower === '#202020' || bgColLower === '#2c2c2c') {
    variant = 'dark';
    isDark = true;
  } else if (bgColLower === '#ededed' || bgColLower === '#f5f7fa' || bgImgLower.includes('bg-scaled')) {
    variant = 'muted';
    isDark = false;
  } else if (secIndex % 2 === 1 && !bgColLower) {
    variant = 'subtle';
    isDark = false;
  }

  return { variant, isDark };
}

export function parseWpHtmlToSections(rawHtml, options = {}) {
  if (!rawHtml || typeof globalThis.DOMParser === 'undefined') return [];

  const {
    slug = '',
    bgMap = {},
    tablesByKey = {},
    liveUeTables = {},
    fallbackFaqAnswers = {},
    pageTitle = '',
  } = options;

  activeCtxHeading = pageTitle;
  const ctx = { slug, bgMap, tablesByKey, liveUeTables, fallbackFaqAnswers, pageTitle, lastHeading: pageTitle };

  const parser = new globalThis.DOMParser();
  const doc = parser.parseFromString(`<body>${rawHtml}</body>`, 'text/html');
  doc.querySelectorAll('style, script, noscript, link[rel="stylesheet"]').forEach((el) => el.remove());

  const root = doc.body.querySelector('[data-elementor-type]') || doc.body;
  let parentEls = [...root.children].filter(
    (el) => el.classList?.contains('e-con') && !el.classList?.contains('elementor-hidden-desktop')
  );
  if (!parentEls.length) {
    parentEls = [...doc.body.querySelectorAll('.e-con')].filter(
      (el) => !el.closest('.elementor-hidden-desktop') && !el.parentElement?.closest('.e-con')
    );
  }

  // Fallback for non-Elementor Gutenberg / Classic WP content!
  if (!parentEls.length) {
    const html = sanitizeRichHtml(doc.body);
    if (!html) return [];
    return [
      {
        id: `${slug || 'page'}-rich`,
        variant: 'light',
        isDark: false,
        bgImg: '',
        bgCol: '',
        blocks: [{ type: 'richText', html, text: cleanText(doc.body.textContent) }],
      },
    ];
  }

  const sections = [];
  parentEls.forEach((secEl, idx) => {
    const bgInfo = extractContainerBg(secEl, ctx);
    const rawBlocks = parseContainerChildren(secEl, ctx);
    const blocks = groupAdjacentIconBoxes(mergeSiblingGroups(rawBlocks));
    if (!blocks.length) return;
    const { variant, isDark } = classifySectionTheme(idx, blocks, bgInfo);
    sections.push({
      id: bgInfo.id || `sec-${idx}`,
      variant,
      isDark,
      bgImg: bgInfo.bgImg,
      bgCol: bgInfo.bgCol,
      blocks,
    });
  });

  return sections;
}
