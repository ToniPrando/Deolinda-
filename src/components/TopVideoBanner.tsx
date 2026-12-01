import React from 'react';

const HERO_VIDEO_SRC = '/assets/aistudio/VID-20261201-WA0000_eb94ea44.mp4';

export const TopVideoBanner: React.FC = () => {
  return (
    <div className="relative z-20 w-full bg-[#12100E] overflow-hidden">
      {/* Faixa de vídeo acima do cabeçalho/menu ocupando toda a extensão da tela no computador */}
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
      </div>
    </div>
  );
};
