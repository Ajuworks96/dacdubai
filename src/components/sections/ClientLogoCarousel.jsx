'use client';

import { Autoplay, Navigation } from 'swiper/modules';
import { Swiper, SwiperSlide } from 'swiper/react';
import { handleWpImageError } from '../../utils/wpUrl';

/**
 * Infinite looping horizontal client-logo carousel with hover-pause autoplay
 * and side arrow controls. Duplicates small logo sets (<10) so Swiper loop
 * remains active even when 5 logos are visible on desktop.
 */
export default function ClientLogoCarousel({ logos = [] }) {
  if (!logos.length) return null;

  const canLoop = logos.length > 1;
  const slides = canLoop && logos.length < 10 ? [...logos, ...logos] : logos;

  return (
    <Swiper
      className="client-logos-swiper"
      modules={[Autoplay, Navigation]}
      loop={canLoop}
      navigation={canLoop}
      grabCursor={canLoop}
      speed={650}
      autoplay={
        canLoop
          ? { delay: 2200, disableOnInteraction: false, pauseOnMouseEnter: true }
          : false
      }
      spaceBetween={24}
      slidesPerView={2}
      breakpoints={{ 560: { slidesPerView: 3 }, 960: { slidesPerView: 5 } }}
    >
      {slides.map((logo, idx) => (
        <SwiperSlide key={`${logo.src}-${idx}`}>
          <div className="client-logo-item">
            <img
              src={logo.src}
              alt={logo.alt || `DAC Client Partner ${idx + 1}`}
              loading="eager"
              decoding="async"
              onError={handleWpImageError}
            />
          </div>
        </SwiperSlide>
      ))}
    </Swiper>
  );
}
