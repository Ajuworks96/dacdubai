import { buildPageMetadata } from '../../lib/seoConfig';
import VehicleGraphicView from '../../views/VehicleGraphicView';

export const revalidate = 60;

export async function generateMetadata() {
  return buildPageMetadata({
    title: 'Vehicle Graphics & Fleet Wrapping in Dubai – DAC Dubai',
    description:
      'Custom vehicle branding, 3M vinyl wraps, RTA-compliant fleet graphics, and commercial branding solutions across Dubai & the UAE.',
    canonicalPath: '/vehicle-graphic-service/',
    image: '/wp-content/uploads/2026/02/5IpxpYJeZIEqRAaYop9m8.png',
  });
}

export default function VehicleGraphicServicePage() {
  return <VehicleGraphicView />;
}
