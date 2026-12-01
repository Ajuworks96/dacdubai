import { useEffect, useRef } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { applyPageSeo } from './utils/seo';
import { initScrollReveal } from './utils/scrollAnimations';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import FloatingActions from './components/FloatingActions';
import HomePage from './pages/HomePage';
import AboutPage from './pages/AboutPage';
import ServicesPage from './pages/ServicesPage';
import ProjectsPage from './pages/ProjectsPage';
import ContactPage from './pages/ContactPage';
import ServiceDetailPage from './pages/ServiceDetailPage';
import ProjectDetailPage from './pages/ProjectDetailPage';
import BlogListPage from './pages/BlogListPage';
import BlogDetailPage from './pages/BlogDetailPage';
import VehicleGraphicPage from './pages/VehicleGraphicPage';

const LEGACY_REDIRECTS = [
  ['/index.html', '/'],
  ['/about-us.html', '/about-us/'],
  ['/contact-us.html', '/contact-us/'],
  ['/services.html', '/services/'],
  ['/projects.html', '/projects/'],
  ['/led-screen.html', '/led-screen/'],
  ['/indoor-led-screen.html', '/indoor-led-screen/'],
  ['/outdoor-led-screen.html', '/outdoor-led-screen/'],
  ['/flexible-led-screen.html', '/flexible-led-screen/'],
  ['/transparent-led-screen.html', '/transparent-led-screen/'],
  ['/lcd-screen.html', '/lcd-screen/'],
  ['/lcd-video-wall.html', '/lcd-video-wall/'],
  ['/lcd-interactive-screen.html', '/lcd-interactive-screen/'],
  ['/signages.html', '/signages/'],
  ['/indoor-signage.html', '/indoor-signage/'],
  ['/outdoor-signage.html', '/outdoor-signage/'],
  ['/2d-3d-signage.html', '/2d-3d-signage/'],
  ['/pylon-uni-pole-signage.html', '/pylon-uni-pole-signage/'],
  ['/rental-screen.html', '/rental-screen/'],
  ['/indoor-rental-screen.html', '/indoor-rental-screen/'],
  ['/outdoor-rental-screen.html', '/outdoor-rental-screen/'],
  ['/poster-rental-screen.html', '/poster-rental-screen/'],
  ['/interactive-rental-screen.html', '/interactive-rental-screen/'],
  ['/printing.html', '/printing/'],
  ['/fabric-printing.html', '/fabric-printing/'],
  ['/flex-banner-printing.html', '/flex-banner-printing/'],
  ['/rollup-popup-printing.html', '/rollup-popup-printing/'],
  ['/exhibition-events.html', '/exhibition-events/'],
];

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    applyPageSeo({ canonicalPath: pathname });
  }, [pathname]);
  return null;
}

export default function App() {
  const { pathname } = useLocation();
  const stageRef = useRef(null);

  useEffect(() => {
    return initScrollReveal(stageRef.current);
  }, [pathname]);

  return (
    <>
      <ScrollToTop />
      <Navbar />
      <main id="content" ref={stageRef}>
        <div key={pathname} className="dac-route-stage">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/about-us" element={<AboutPage />} />
            <Route path="/about-us/" element={<AboutPage />} />
            <Route path="/services" element={<ServicesPage />} />
            <Route path="/services/" element={<ServicesPage />} />
            <Route path="/projects" element={<ProjectsPage />} />
            <Route path="/projects/" element={<ProjectsPage />} />
            <Route path="/contact-us" element={<ContactPage />} />
            <Route path="/contact-us/" element={<ContactPage />} />

            <Route path="/blog" element={<BlogListPage />} />
            <Route path="/blog/" element={<BlogListPage />} />
            <Route path="/blog.html" element={<BlogListPage />} />
            <Route path="/blogs" element={<BlogListPage />} />
            <Route path="/blogs/" element={<BlogListPage />} />
            <Route path="/blogs/:slug" element={<BlogDetailPage />} />
            <Route path="/blog/:slug" element={<BlogDetailPage />} />

            <Route path="/project/:slug" element={<ProjectDetailPage />} />
            <Route path="/project/:slug/" element={<ProjectDetailPage />} />

            <Route path="/services/vehicle-graphic-service.html" element={<VehicleGraphicPage />} />
            <Route path="/vehicle-graphic-service" element={<VehicleGraphicPage />} />

            {LEGACY_REDIRECTS.map(([from, to]) => (
              <Route key={from} path={from} element={<Navigate to={to} replace />} />
            ))}

            <Route path="/:slug" element={<ServiceDetailPage />} />
            <Route path="/:slug/" element={<ServiceDetailPage />} />
            <Route path="*" element={<ServiceDetailPage />} />
          </Routes>
        </div>
      </main>
      <Footer />
      <FloatingActions />
    </>
  );
}
