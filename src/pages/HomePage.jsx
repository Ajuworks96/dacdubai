import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Autoplay, Navigation, Pagination } from 'swiper/modules';
import { Swiper, SwiperSlide } from 'swiper/react';
import { BROCHURE_URL } from '../data/navigation';
import { fetchAllProjects, fetchPageBySlug } from '../services/wpApi';
import { applyPageSeo } from '../utils/seo';
import { handleWpImageError, toMirroredAssetUrl } from '../utils/wpUrl';
import FlipCardGrid from '../components/sections/FlipCardGrid';
import FaqAccordion from '../components/sections/FaqAccordion';
import ClientLogoCarousel from '../components/sections/ClientLogoCarousel';
import ProjectCard from '../components/ProjectCard';

function pickCleanWpText(section, idx = 0, fallback = '') {
  const candidates = (section?.blocks || [])
    .filter((b) => b.type === 'richText' && b.text && !/lorem\s+ipsum/i.test(b.text))
    .map((b) => b.text.replace(/^["'\u201c]+|["'\u201d]+$/g, '').trim())
    .filter((t) => t.length > 20 && !/^visionary\s+owners$/i.test(t));
  return candidates[idx] || fallback;
}

function pickSectionHeading(section, idx = 0, fallback = '') {
  const headings = (section?.blocks || []).filter((b) => b.type === 'heading' && b.text);
  return headings[idx]?.text?.trim() || fallback;
}

const SERVICE_OVERVIEW_CARDS = [
  {
    title: 'CORE DISPLAYS',
    img: '/wp-content/uploads/2025/10/ledscreen.png',
    to: '/led-screen/',
    bullets: [
      'Indoor LED Display Screens',
      'Outdoor LED Screens',
      'Video Wall Solutions',
    ],
  },
  {
    title: 'CREATIVE & FLEXIBLE',
    img: '/wp-content/uploads/2025/10/Lcd-screens.png',
    to: '/flexible-led-screen/',
    bullets: [
      'Flexible & Curved Screens',
      'Transparent LED Screen Series',
      'LED Floor Displays',
    ],
  },
  {
    title: 'SPECIALITY DISPLAYS',
    img: '/wp-content/uploads/2025/10/signage.png',
    to: '/lcd-screen/',
    bullets: [
      'Digital Signage & Kiosks',
      'Fine Pixel Pitch Displays',
      'Poster LED Screens',
    ],
  },
  {
    title: 'RENTAL SCREEN',
    img: '/wp-content/uploads/2025/10/rentalscreen.png',
    to: '/rental-screen/',
    bullets: [
      'Indoor & Outdoor Event Rental',
      'Poster & Interactive Rental',
      'Fast On-Site Technician Support',
    ],
  },
  {
    title: 'PRINTING',
    img: '/wp-content/uploads/2026/02/banner-printing-service-1.jpg',
    to: '/printing/',
    bullets: [
      'Fabric, Flex & Banner Printing',
      'Rollup & Popup Exhibition Stands',
      'Vehicle Branding & Graphics',
    ],
  },
  {
    title: 'EXHIBITION & EVENTS',
    img: '/wp-content/uploads/2025/10/ExhibitionEventService.png',
    to: '/exhibition-events/',
    bullets: [
      'GITEX, Gulfood & Dubai Airshow',
      'Custom Exhibition Stage Screens',
      'Turnkey Display Design & Setup',
    ],
  },
];

const HOME_SERVICE_GROUPS = [
  {
    groupTitle: 'Core Displays',
    rows: [
      {
        title: 'Indoor LED Screens',
        to: '/indoor-led-screen/',
        description:
          "DAC's Indoor LED Display Solutions deliver crystal-clear visuals and seamless performance for retail stores, corporate spaces, events, and control rooms. We supply custom indoor LED screens in Dubai ranging from P0.7 to P2.5 with COB and GOB protection.",
        cards: [
          { title: 'Indoor Screen', sub: 'Perfect for Shows & Exhibitions', img: '/wp-content/uploads/2025/10/indorescreen.jpg', to: '/indoor-led-screen/' },
          { title: 'Mega Shows', sub: 'High-impact Events & Broadcast', img: '/wp-content/uploads/2025/10/megashow.jpg', to: '/exhibition-events/' },
          { title: 'Screen for Shops', sub: 'Seamless Retail Window Visuals', img: '/wp-content/uploads/2025/10/screenforshop.png', to: '/indoor-signage/' },
        ],
      },
      {
        title: 'Outdoor LED Screens',
        to: '/outdoor-led-screen/',
        description:
          "DAC's Outdoor LED Display Solutions deliver ultra-bright, sunlight-readable visuals built with weatherproof IP65+ protection for billboards, building facades, and landmarks across P2.5 to P10 pixel pitches.",
        cards: [
          { title: 'Outdoor Billboards', sub: 'Sunlight-Readable 5000+ Nits', img: '/wp-content/uploads/2025/10/indoreLED.jpg', to: '/outdoor-led-screen/' },
          { title: 'Stadium & Event', sub: 'Heavy-Duty Cabinets', img: '/wp-content/uploads/2025/10/megaLED.png', to: '/outdoor-rental-screen/' },
          { title: 'Storefront LED', sub: '24/7 Outdoor Advertising', img: '/wp-content/uploads/2025/10/shopLED.png', to: '/outdoor-signage/' },
        ],
      },
      {
        title: 'Video Wall Solutions',
        to: '/lcd-video-wall/',
        description:
          'Our Video Wall Displays combine ultra-narrow bezel LCD and direct-view LED panels into one seamless high-definition canvas for control rooms, shopping malls, events, and corporate boardrooms.',
        cards: [
          { title: 'Control Rooms', sub: '24/7 Critical Monitoring', img: '/wp-content/uploads/2025/10/rentalscreen1.png', to: '/lcd-video-wall/' },
          { title: 'Stage Backdrops', sub: 'Modular Multi-Screen Sync', img: '/wp-content/uploads/2025/10/rentalmega.png', to: '/rental-screen/' },
          { title: 'Corporate Lobbies', sub: 'Razor-Thin Bezel Precision', img: '/wp-content/uploads/2025/10/rentalservice.png', to: '/lcd-screen/' },
        ],
      },
    ],
  },
  {
    groupTitle: 'Creative & Flexible',
    rows: [
      {
        title: 'Flexible & Curved Screen',
        to: '/flexible-led-screen/',
        description:
          'Built with bendable, lightweight silicone PCB modules that wrap smoothly around pillars, arches, and wave structures, delivering seamless 360-degree viewing angles for showrooms and exhibitions.',
        cards: [
          { title: 'Curved Pillars', sub: 'Architectural Column Wraps', img: '/wp-content/uploads/2025/10/indorescreen.jpg', to: '/flexible-led-screen/' },
          { title: 'Wave Stages', sub: 'Custom Curved Geometry', img: '/wp-content/uploads/2025/10/megashow.jpg', to: '/flexible-led-screen/' },
          { title: 'Showroom Feature', sub: 'Eye-Catching Luxury Retail', img: '/wp-content/uploads/2025/10/screenforshop.png', to: '/flexible-led-screen/' },
        ],
      },
      {
        title: 'Transparent LED Screen',
        to: '/transparent-led-screen/',
        description:
          'High-transparency mesh and glass LED displays preserve natural daylight while transforming showroom facades and mall storefronts into vibrant floating digital showcases.',
        cards: [
          { title: 'Glass Facades', sub: 'Up to 85% Transparency', img: '/wp-content/uploads/2025/10/indoreLED.jpg', to: '/transparent-led-screen/' },
          { title: 'Auto Showrooms', sub: 'Zero View Obstruction', img: '/wp-content/uploads/2025/10/megaLED.png', to: '/transparent-led-screen/' },
          { title: 'Boutique Windows', sub: 'Floating Motion Graphics', img: '/wp-content/uploads/2025/10/shopLED.png', to: '/transparent-led-screen/' },
        ],
      },
      {
        title: 'LED Floor Displays',
        to: '/led-screen/',
        description:
          'High-strength, anti-slip, load-bearing interactive floor panels designed for heavy foot traffic, product launches, exhibitions, and motion-reactive brand experiences.',
        cards: [
          { title: 'Interactive Floor', sub: 'Load-Bearing Anti-Slip', img: '/wp-content/uploads/2025/10/rentalscreen1.png', to: '/led-screen/' },
          { title: 'Event Stages', sub: 'Synchronized Motion Effects', img: '/wp-content/uploads/2025/10/rentalmega.png', to: '/exhibition-events/' },
          { title: 'Brand Activations', sub: 'Touch & Sensor Reactive', img: '/wp-content/uploads/2025/10/rentalservice.png', to: '/interactive-rental-screen/' },
        ],
      },
    ],
  },
  {
    groupTitle: 'Specialty Displays',
    rows: [
      {
        title: 'Digital Signage & Kiosks',
        to: '/lcd-interactive-screen/',
        description:
          'Smart interactive kiosks, wayfinding displays, and 2D/3D digital signage tailored for retail stores, malls, airports, hospitality venues, and enterprise offices across the UAE.',
        cards: [
          { title: 'Wayfinding Kiosks', sub: 'Capacitive Touch Displays', img: '/wp-content/uploads/2025/10/indorescreen.jpg', to: '/lcd-interactive-screen/' },
          { title: '2D & 3D Signage', sub: 'Illuminated Architectural Signs', img: '/wp-content/uploads/2025/10/megashow.jpg', to: '/2d-3d-signage/' },
          { title: 'Retail Kiosks', sub: 'Self-Service & Promotion', img: '/wp-content/uploads/2025/10/screenforshop.png', to: '/indoor-signage/' },
        ],
      },
      {
        title: 'Fine Pixel Pitch Displays',
        to: '/indoor-led-screen/',
        description:
          'Ultra-sharp fine pixel pitch LED solutions (P0.7, P0.9, P1.2, P1.5, P1.8, and P2.5) engineered with seamless COB precision for boardrooms, broadcast studios, and SCADA control rooms.',
        cards: [
          { title: 'P1.2 COB Walls', sub: 'Ultra-HD Control Hubs', img: '/wp-content/uploads/2025/10/indoreLED.jpg', to: '/indoor-led-screen/' },
          { title: 'Broadcast Studios', sub: 'Flicker-Free Refresh Rate', img: '/wp-content/uploads/2025/10/megaLED.png', to: '/indoor-led-screen/' },
          { title: 'Executive Halls', sub: 'True-to-Life Color Accuracy', img: '/wp-content/uploads/2025/10/shopLED.png', to: '/lcd-video-wall/' },
        ],
      },
      {
        title: 'Poster LED Screens',
        to: '/poster-rental-screen/',
        description:
          'Plug-and-play portable freestanding and wall-mounted LED posters with 3G/4G/Wi-Fi cloud control for instant promotions in malls, retail outlets, and event lobbies.',
        cards: [
          { title: 'Digital Standees', sub: 'Plug & Play Mobility', img: '/wp-content/uploads/2025/10/rentalscreen1.png', to: '/poster-rental-screen/' },
          { title: 'Cascade Displays', sub: 'Sync Multiple Posters Live', img: '/wp-content/uploads/2025/10/rentalmega.png', to: '/poster-rental-screen/' },
          { title: 'Mall Promotions', sub: 'Cloud Content Updates', img: '/wp-content/uploads/2025/10/rentalservice.png', to: '/signages/' },
        ],
      },
    ],
  },
];

const DEFAULT_CLIENT_LOGOS = [
  '/wp-content/uploads/2025/11/c5395769-34cb-4d28-b663-eef69daa3c70-e1760811011552.png',
  '/wp-content/uploads/2025/11/2a4581d8-0056-47d9-8d15-3eb59609328c-e1760811211216.jpg',
  '/wp-content/uploads/2025/11/4cf98cd3-5359-4e72-8ba2-8be981ae4268-e1760811195972.jpg',
  '/wp-content/uploads/2025/11/8ceb9efd-1f74-41ec-9c42-35b26d888283-e1760811254445.jpg',
  '/wp-content/uploads/2025/11/00724f98-6254-4333-a002-1674711d8146-e1760811092485.png',
  '/wp-content/uploads/2025/11/4925e752-b594-4a21-a1fc-b50967aca948-e1760811240868.png',
];

const EXPO_SHOWCASE_CARDS = [
  {
    title: 'Dubai Expo 2020 — Pavilion Displays',
    img: '/wp-content/uploads/2025/10/dubai-expo.png',
    to: '/projects/',
  },
  {
    title: 'Dubai Expo 2020 — Outdoor LED Network',
    img: '/wp-content/uploads/2025/10/dubai-2.png',
    to: '/outdoor-led-screen/',
  },
  {
    title: 'Dubai Expo 2020 — Turnkey Event Screens',
    img: '/wp-content/uploads/2025/10/c88cc8964bc0c49312fa73c2d1ad92f14c725e6a.png',
    to: '/exhibition-events/',
  },
];

const DEFAULT_HOME_FAQS = [
  {
    question: 'Can I rent LED Screen in Dubai?',
    answers: [
      'Yes, DAC offers short-term and long-term indoor, outdoor, poster, and interactive LED screen rentals for exhibitions, corporate conferences, concerts, weddings, and retail activations across Dubai and the UAE, complete with transport, rigging, and technical operation.',
    ],
  },
  {
    question: 'Does DAC provide fast installation for urgent LED screen projects in Dubai?',
    answers: [
      'Yes, DAC specializes in quick turnaround installations for urgent LED screen projects in Dubai. With large ready stock locally in the UAE, our in-house engineering team delivers and commissions turnkey setups on tight deadlines.',
    ],
  },
  {
    question: "How do DAC's LED screens perform in Dubai's extreme heat and humidity?",
    answers: [
      'DAC outdoor LED displays are engineered for GCC ambient temperatures with IP65+ front/rear weatherproof protection, high-efficiency thermal dissipation, anti-UV louvers, and high-brightness calibration (5,000 to 10,000 nits) for 24/7 operation.',
    ],
  },
  {
    question: "What is the ideal pixel pitch for outdoor LED screens in Dubai's climate?",
    answers: [
      'For large highway billboards or building facades viewed from 10–50 meters, P6 to P10 is ideal. For closer viewing distances such as event stages, storefronts, or pedestrian plazas, finer outdoor pitches from P2.5 to P4 deliver sharper clarity.',
    ],
  },
  {
    question: 'Does DAC provide LED screens for advertising on moving vehicles?',
    answers: [
      'Yes, our lightweight rugged LED cabinets can be custom-integrated onto trucks, promotional vans, and mobile roadshow vehicles across Dubai, paired with wireless 4G/5G content scheduling.',
    ],
  },
];

export default function HomePage() {
  const [homeData, setHomeData] = useState(null);
  const [projects, setProjects] = useState([]);

  useEffect(() => {
    applyPageSeo({
      title: homeData?.seo?.title || 'DAC Dubai - Trusted Indoor & Outdoor LED Screen Supplier in Dubai',
      description:
        homeData?.seo?.description ||
        'Trusted indoor & outdoor LED screen supplier in Dubai & UAE. Fine pixel pitch COB video walls, transparent displays, outdoor digital billboards, rental screens, and signage.',
      canonicalPath: '/',
      image: homeData?.seo?.ogImage || '/wp-content/uploads/2025/10/ledscreen.png',
    });
  }, [homeData]);

  useEffect(() => {
    let mounted = true;
    fetchPageBySlug('home').then((page) => {
      if (mounted && page) setHomeData(page);
    });
    fetchAllProjects().then((list) => {
      if (mounted && list?.length) setProjects(list);
    });
    return () => {
      mounted = false;
    };
  }, []);

  // Dynamically read live WordPress Home sections if edited in WordPress, falling back seamlessly
  const sections = homeData?.sections || [];
  const heroSec = sections[0];
  const heroBadgeText =
    heroSec?.blocks.find((b) => b.type === 'richText' && b.text && b.text.length < 60)?.text ||
    'Both Indoor & Outdoor Displays';
  const heroTitle =
    heroSec?.blocks.find((b) => b.type === 'heading')?.text ||
    'Trusted Indoor & Outdoor LED Screen Supplier in Dubai';

  const transSec = sections[1];
  const transTitle = pickSectionHeading(transSec, 0, 'Transforming Spaces Into Digital Experiences');
  const transBody = pickCleanWpText(
    transSec,
    0,
    'Need an LED screen that grabs attention and starts conversations? DAC brings you Dubai\u2019s finest LED screens, from outdoor billboards to indoor displays, along with expert installation and unbeatable service.'
  );

  const whyUsSection = sections.find((s) => s.blocks.some((b) => b.type === 'flipGrid'));
  const whyUsTitle = pickSectionHeading(whyUsSection, 0, 'Why Us');
  const wpWhyUsItems =
    whyUsSection?.blocks?.filter((b) => b.type === 'flipGrid').flatMap((b) => b.items) || [];
  const whyUsItems =
    wpWhyUsItems.length >= 6
      ? wpWhyUsItems
      : [
          { frontTitle: 'IN-HOUSE EXPERT TEAM', frontImg: '/wp-content/uploads/2025/10/5b16d234-8178-4477-aace-da530926b7c5-scaled-1-1024x819.webp', backTitle: 'IN-HOUSE EXPERT TEAM', backDesc: 'Over 16 years of specialized engineering, fabrication, and turnkey LED installation expertise across the UAE.' },
          { frontTitle: 'LARGE STOCK AVAILABILITY', frontImg: '/wp-content/uploads/2025/10/pexels-keysi-estrada-2151553493-32026165-scaled-1.webp', backTitle: 'LARGE STOCK AVAILABILITY', backDesc: 'Ready local inventory in Dubai for rapid permanent deployment and urgent exhibition rentals.' },
          { frontTitle: 'CUSTOM SOLUTIONS', frontImg: '/wp-content/uploads/2025/10/5a95dad6-cd44-4c6f-b5ea-1edcc2925d04-scaled-1.webp', backTitle: 'CUSTOM SOLUTIONS', backDesc: 'Tailored pixel pitches, curved columns, transparent glass facades, and custom signage fabrication.' },
          { frontTitle: 'QUALITY ASSURANCE', frontImg: '/wp-content/uploads/2025/10/IMG_20220104_182144-scaled-1.webp', backTitle: 'QUALITY ASSURANCE', backDesc: 'ISO 9001 certified workflows using top-bin Nationstar LEDs, Meanwell power supplies, and Novastar controllers.' },
          { frontTitle: 'REMOTE MANAGEMENT', frontImg: '/wp-content/uploads/2025/10/pexels-yankrukov-9071739-scaled-1.webp', backTitle: 'REMOTE MANAGEMENT', backDesc: 'Cloud-based 4G/Wi-Fi CMS scheduling and real-time display monitoring across multi-site networks.' },
          { frontTitle: 'DEDICATED SUPPORT TEAM', frontImg: '/wp-content/uploads/2025/10/Gemini_Generated_Image_fr5m89fr5m89fr5m-1.webp', backTitle: 'DEDICATED SUPPORT TEAM', backDesc: '24/7 preventative maintenance, spare module backup, and on-site engineering support.' },
        ];

  const techSec = sections[3];
  const techTitle = pickSectionHeading(techSec, 0, 'Building with the Best Technology');
  const techQuote = pickCleanWpText(
    techSec,
    0,
    'Define success on your own terms \u2014 with tools, strategy, and innovation tailored for the digital age.'
  );

  const wpFaqBlock = sections.find((s) => s.blocks.some((b) => b.type === 'faq'))?.blocks.find((b) => b.type === 'faq');
  const faqBase = DEFAULT_HOME_FAQS.map((def, idx) => {
    const wpItem = wpFaqBlock?.items?.[idx];
    if (!wpItem) return def;
    return {
      question: wpItem.question || def.question,
      answers: wpItem.answers?.length ? wpItem.answers : def.answers,
    };
  });
  const extraFaqs = (wpFaqBlock?.items || []).slice(DEFAULT_HOME_FAQS.length);
  const faqItems = [...faqBase, ...extraFaqs];

  const wpLogosBlock = sections.find((s) => s.blocks.some((b) => b.type === 'logoCarousel'))?.blocks.find((b) => b.type === 'logoCarousel');
  const clientLogos = wpLogosBlock?.images?.length
    ? wpLogosBlock.images
    : DEFAULT_CLIENT_LOGOS.map((src, i) => ({ src, alt: `DAC Client Partner ${i + 1}` }));

  const attentionSec = sections[6];
  const attentionTitle = pickSectionHeading(attentionSec, 0, 'Our LED screen that grabs attention and mind of viewer');
  const attentionBody = pickCleanWpText(
    attentionSec,
    0,
    'Engineered for maximum daytime clarity and smooth high-refresh motion, DAC digital signage and LED billboards turn storefronts, highways, and venues into unmissable brand landmarks across the UAE.'
  );
  const attentionImgRaw = attentionSec?.blocks.find((b) => b.type === 'image')?.src || '/wp-content/uploads/2025/10/viewer.png';

  const growthSec = sections[7];
  const growthTitle = pickSectionHeading(growthSec, 0, 'Fueling Your Digital Experience \u2014 They captivate, communicate, and convert');
  const growthSubTitle = pickSectionHeading(growthSec, 1, 'Crafting Seamless Screen for your Digital Growth');
  const growthBody = pickCleanWpText(
    growthSec,
    0,
    'From major international exhibitions like Dubai Expo 2020 to flagship retail deployments, our custom engineering delivers reliable visual impact at scale.'
  );

  return (
    <>
      {/* 1. HOME HERO */}
      <section className="home-hero dac-animate-up">
        <div className="dac-container">
          <div className="home-hero-grid">
            <div className="home-hero-badge">
              <img src="/wp-content/uploads/2025/10/Frame-22.png" alt="1000+ Events Covered" />
              <span className="home-hero-badge-pill">{heroBadgeText}</span>
            </div>

            <h1 className="home-hero-title">{heroTitle}</h1>

            <div className="dac-btn-group">
              <Link to="/contact-us/" className="dac-btn dac-btn-primary">
                Get a Quote
              </Link>
              <a href={BROCHURE_URL} target="_blank" rel="noopener noreferrer" className="dac-btn dac-btn-dark">
                Download Brochure
              </a>
            </div>

            <div className="home-hero-stats">
              <div className="home-stat-pill">
                <i className="fas fa-users" aria-hidden="true" />
                <span>200+ Clients</span>
              </div>
              <div className="home-stat-pill">
                <i className="fas fa-star" aria-hidden="true" />
                <span>4.8/5 Google Rating</span>
              </div>
              <div className="home-stat-pill">
                <i className="fas fa-award" aria-hidden="true" />
                <span>16 Years of Experience</span>
              </div>
              <div className="home-stat-pill">
                <i className="fas fa-tv" aria-hidden="true" />
                <span>1000+ Projects</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. TRANSFORMING SPACES BLUE SHOWCASE BAND */}
      <section className="home-blue-band">
        <div className="dac-container">
          <div className="home-blue-band-grid">
            <div>
              <div className="home-showcase-card">
                <img
                  src="/wp-content/uploads/2025/10/About-Us-Section-Image.png"
                  alt="Indoor LED Screen Installations Dubai"
                  loading="eager" decoding="async"
                />
              </div>
              <div className="home-showcase-card-action">
                <Link to="/indoor-led-screen/" className="dac-btn dac-btn-outline-light dac-btn-sm">
                  Explore Indoor Displays
                </Link>
              </div>
            </div>

            <div className="home-blue-copy">
              <h2>{transTitle}</h2>
              <p>{transBody}</p>
              <Link to="/about-us/" className="dac-btn dac-btn-white">
                Learn More About Us
              </Link>
            </div>

            <div>
              <div className="home-showcase-card">
                <img
                  src="/wp-content/uploads/2025/10/About-Us-Section-Image2.png"
                  alt="Outdoor Digital Billboard Solutions UAE"
                  loading="eager" decoding="async"
                />
              </div>
              <div className="home-showcase-card-action">
                <Link to="/outdoor-led-screen/" className="dac-btn dac-btn-outline-light dac-btn-sm">
                  Explore Outdoor Displays
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. WHY US (6 FLIP CARDS IN CLEAN 3x2 GRID) */}
      <section className="dac-section">
        <div className="dac-container">
          <h2 className="dac-section-heading is-centered">{whyUsTitle}</h2>
          <FlipCardGrid items={whyUsItems} />
        </div>
      </section>

      {/* 4. BUILDING WITH THE BEST TECHNOLOGY + 8-PROJECT CAROUSEL */}
      <section className="dac-section is-subtle">
        <div className="dac-container">
          <div className="home-tech-grid">
            <div>
              <img
                src="/wp-content/uploads/2025/10/Group-2.png"
                alt="DAC Technology Icon"
                className="home-tech-icon"
                loading="eager" decoding="async"
              />
              <h2 className="dac-section-heading">{techTitle}</h2>
              <div className="home-tech-quote-box">
                <p className="home-tech-quote">
                  &ldquo;{techQuote}&rdquo;
                </p>
                <div className="home-tech-sig">
                  <img
                    src="/wp-content/uploads/2025/10/Hero-Banner-Image.svg"
                    alt="DAC Dubai"
                    loading="eager" decoding="async"
                  />
                  <span>Visionary Owners</span>
                </div>
              </div>
              <div className="dac-btn-group">
                <Link to="/projects/" className="dac-btn dac-btn-primary">
                  View All Projects
                </Link>
                <a href={BROCHURE_URL} target="_blank" rel="noopener noreferrer" className="dac-btn dac-btn-outline">
                  Download Brochure
                </a>
              </div>
            </div>

            <div style={{ minWidth: 0 }}>
              <Swiper
                className="home-projects-swiper"
                modules={[Navigation, Pagination, Autoplay]}
                navigation
                pagination={{ clickable: true }}
                autoplay={{ delay: 3600, disableOnInteraction: false }}
                spaceBetween={18}
                slidesPerView={1}
                breakpoints={{ 720: { slidesPerView: 2 } }}
                style={{ paddingBottom: '38px' }}
              >
                {projects.map((proj) => (
                  <SwiperSlide key={proj.slug}>
                    <ProjectCard project={proj} />
                  </SwiperSlide>
                ))}
              </Swiper>
            </div>
          </div>
        </div>
      </section>

      {/* 5. SERVICES OVERVIEW + BALANCED SERVICE SHOWCASES */}
      <section className="home-services-wrap">
        <div className="dac-container">
          <h2 className="dac-section-heading is-centered">Services</h2>

          <div className="services-overview-grid">
            {SERVICE_OVERVIEW_CARDS.map((card) => (
              <article key={card.title} className="service-overview-card">
                <div className="service-overview-thumb">
                  <img src={card.img} alt={card.title} loading="eager" decoding="async" />
                </div>
                <h3>{card.title}</h3>
                <ul className="service-overview-list">
                  {card.bullets.map((b) => (
                    <li key={b}>{b}</li>
                  ))}
                </ul>
                <Link to={card.to} className="dac-btn dac-btn-primary dac-btn-sm">
                  View More
                </Link>
              </article>
            ))}
          </div>

          {HOME_SERVICE_GROUPS.map((group) => (
            <div key={group.groupTitle} className="service-group-block">
              <h3 className="service-group-title">{group.groupTitle}</h3>
              {group.rows.map((row, rIdx) => (
                <div
                  key={row.title}
                  className={`service-detail-row ${rIdx % 2 === 1 ? 'is-reversed' : ''}`}
                >
                  <div className="service-detail-copy">
                    <h4>{row.title}</h4>
                    <p>{row.description}</p>
                    <Link to={row.to} className="dac-btn dac-btn-primary dac-btn-sm">
                      Learn More
                    </Link>
                  </div>

                  <div className="service-detail-cards">
                    <div className="service-mini-grid">
                      {row.cards.map((mini) => (
                        <Link key={mini.title} to={mini.to} className="service-mini-card">
                          <div className="service-mini-media">
                            <img src={mini.img} alt={mini.title} loading="eager" decoding="async" />
                          </div>
                          <div className="service-mini-card-body">
                            <div className="service-mini-text">
                              <strong>{mini.title}</strong>
                              <span>{mini.sub}</span>
                            </div>
                            <span className="service-mini-arrow" aria-hidden="true">
                              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <line x1="7" y1="17" x2="17" y2="7" />
                                <polyline points="7 7 17 7 17 17" />
                              </svg>
                            </span>
                          </div>
                        </Link>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>
      </section>

      {/* 6. CLIENT LOGOS */}
      <section className="client-logos-band" aria-label="Our Clients">
        <div className="dac-container">
          <ClientLogoCarousel logos={clientLogos} />
        </div>
      </section>

      {/* 7. ATTENTION CTA BAND */}
      <section className="attention-outer">
        <div className="attention-band">
          <div className="dac-container">
            <div className="attention-grid">
              <div className="attention-media">
                <img
                  src={toMirroredAssetUrl(attentionImgRaw)}
                  alt="High-Visibility Outdoor LED Screen in Dubai"
                  loading="eager"
                  decoding="async"
                  onError={(e) => handleWpImageError(e, attentionImgRaw)}
                />
              </div>

              <div className="attention-copy">
                <h2>{attentionTitle}</h2>
                <p>{attentionBody}</p>
                <div className="dac-btn-group">
                  <Link to="/contact-us/" className="dac-btn dac-btn-white">
                    Get a Quote
                  </Link>
                  <a href={BROCHURE_URL} target="_blank" rel="noopener noreferrer" className="dac-btn dac-btn-outline-light">
                    Download Brochure
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 8. DIGITAL GROWTH & EXPO SHOWCASE */}
      <section className="growth-band">
        <div className="dac-container">
          <div className="growth-banner-top">
            <img src="/wp-content/uploads/2025/10/new-1024x236.png" alt="DAC Digital Display Solutions" loading="eager" decoding="async" />
            <div className="growth-banner-copy">
              <h2>{growthTitle}</h2>
            </div>
            <Link to="/projects/" className="dac-btn dac-btn-primary">
              Learn More
            </Link>
          </div>

          <div className="growth-subhead">
            <h3>{growthSubTitle}</h3>
            <p>{growthBody}</p>
          </div>

          <div className="expo-grid">
            {EXPO_SHOWCASE_CARDS.map((card) => (
              <Link
                key={card.title}
                to={card.to}
                className="expo-card"
                style={{ backgroundImage: `url("${card.img}")`, textDecoration: 'none' }}
              >
                <div className="expo-card-label">
                  <h4>Dubai Expo 2020</h4>
                  <i className="fas fa-arrow-right" aria-hidden="true" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 9. FAQs ACCORDION */}
      <section className="dac-section">
        <div className="dac-container">
          <h2 className="dac-section-heading is-centered">FAQs</h2>
          <FaqAccordion items={faqItems} />
        </div>
      </section>
    </>
  );
}
