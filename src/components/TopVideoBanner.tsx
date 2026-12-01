import React from 'react';

interface TopVideoBannerProps {
  customLogoUrl?: string | null;
  customLogoScale?: number;
  customMobileLogoScale?: number;
}

const HERO_VIDEO_SRC = '/assets/aistudio/VID-20261201-WA0000_eb94ea44.mp4';

export const TopVideoBanner: React.FC<TopVideoBannerProps> = ({
  customLogoUrl,
  customLogoScale = 100,
  customMobileLogoScale,
}) => {
  const desktopScale = Math.max(50, Math.min(500, Number(customLogoScale) || 100));
  const mobileScale = Math.max(
    50,
    Math.min(500, Number(customMobileLogoScale !== undefined ? customMobileLogoScale : customLogoScale) || 100)
  );
  const desktopScaleFactor = desktopScale / 100;
  const mobileScaleFactor = mobileScale / 100;

  return (
    <div className="relative z-20 w-full bg-[#12100E] overflow-hidden">
      {/* Faixa de vídeo em toda a extensão da tela no computador (e compacta no celular) */}
      <div className="relative w-full h-[210px] sm:h-[250px] md:h-[280px] lg:h-[320px] xl:h-[360px] overflow-hidden">
        <video
          src={HERO_VIDEO_SRC}
          autoPlay
          loop
          muted
          playsInline
          preload="auto"
          aria-label="Vídeo de apresentação das pizzas artesanais Deolinda"
          className="w-full h-full object-cover object-center block"
        />

        {/* Scrim sutil para garantir contraste e leitura do logotipo sobre o vídeo */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(12,10,8,0.48)_0%,rgba(12,10,8,0.22)_46%,rgba(12,10,8,0.10)_100%)] pointer-events-none"
        />

        {/* Logotipo centralizado em cima do vídeo (escalável para computador e celular via ADM) */}
        <div className="absolute inset-0 z-10 flex items-center justify-center p-3 sm:p-4 pointer-events-none">
          <div
            style={{
              '--logo-scale-desktop': String(desktopScaleFactor),
              '--logo-scale-mobile': String(mobileScaleFactor),
            } as React.CSSProperties}
            className="relative h-[88%] w-[calc(112px*var(--logo-scale-mobile,1))] max-w-[85vw] sm:w-[calc(126px*var(--logo-scale-mobile,1))] md:w-[calc(132px*var(--logo-scale-desktop,1))] lg:w-[calc(148px*var(--logo-scale-desktop,1))] flex items-center justify-center shrink-0"
          >
            <img
              src={customLogoUrl || '/deolinda_logo.png'}
              alt="Logo Deolinda Pizzaria"
              className="max-w-full max-h-full w-auto h-auto object-contain filter drop-shadow-[0_6px_18px_rgba(0,0,0,0.65)]"
              loading="eager"
              referrerPolicy="no-referrer"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
