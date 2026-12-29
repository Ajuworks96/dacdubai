import 'swiper/css';
import 'swiper/css/navigation';
import 'swiper/css/pagination';
import '../styles/dac.css';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import FloatingActions from '../components/FloatingActions';
import RouteMotionProvider from '../components/RouteMotionProvider';
import { DEFAULT_DESC, DEFAULT_TITLE, SITE_ORIGIN } from '../lib/seoConfig';

export const metadata = {
  metadataBase: new URL(SITE_ORIGIN),
  title: DEFAULT_TITLE,
  description: DEFAULT_DESC,
  icons: {
    icon: '/wp-content/uploads/2025/10/Untitled-design-2.png',
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en-US">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,400..700;1,9..40,400..700&family=Poppins:wght@400;500;600;700&display=swap"
        />
        <link
          rel="stylesheet"
          href="/wp-content/plugins/unlimited-elements-for-elementor-premium/assets_libraries/font-awesome6/fontawesome-all.min.css"
        />
        <link
          rel="stylesheet"
          href="/wp-content/plugins/unlimited-elements-for-elementor-premium/assets_libraries/font-awesome6/fontawesome-v4-shims.min.css"
        />
      </head>
      <body>
        <Navbar />
        <RouteMotionProvider>{children}</RouteMotionProvider>
        <Footer />
        <FloatingActions />
      </body>
    </html>
  );
}
