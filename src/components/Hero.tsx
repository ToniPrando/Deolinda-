import React from 'react';
import { SiteInfo } from '../types';

interface HeroProps {
  onOpenMenu?: () => void;
  onOpenReservation?: () => void;
  onOpenConcierge?: () => void;
  onNavigate?: (id: string, pathOverride?: string) => void;
  customLogoUrl?: string | null;
  customLogoScale?: number;
  customMobileLogoScale?: number;
  customEmblemUrl?: string | null;
  isEmblemEnabled?: boolean;
  siteInfo?: SiteInfo;
}

const HERO_VIDEO_SRC = '/assets/aistudio/VID-20261201-WA0000_eb94ea44.mp4';

export const Hero: React.FC<HeroProps> = ({
  customLogoUrl,
  customLogoScale = 100,
  customMobileLogoScale,
  siteInfo
}) => {
  const desktopScale = Math.max(50, Math.min(500, Number(customLogoScale) || 100));
  const mobileScale = Math.max(
    50,
    Math.min(500, Number(customMobileLogoScale !== undefined ? customMobileLogoScale : customLogoScale) || 100)
  );
  const desktopScaleFactor = desktopScale / 100;
  const mobileScaleFactor = mobileScale / 100;

  return (
    <section className="relative flex flex-col bg-transparent text-[#181513] dark:text-[#FAF7F2] pt-4 sm:pt-6 lg:pt-8 pb-14 sm:pb-16 md:pb-4 overflow-x-clip transition-colors duration-200">
      {/* 1. Logo Principal centralizado abaixo do cabeçalho e do menu (escalável separadamente para computador e celular via ADM) */}
      <div className="order-1 relative z-10 w-full max-w-[1520px] mx-auto px-3 sm:px-5 lg:px-6 pt-2 sm:pt-3 md:pt-2 pb-4 sm:pb-6 lg:pb-7 flex justify-center group">
        <div
          style={{
            '--logo-scale-desktop': String(desktopScaleFactor),
            '--logo-scale-mobile': String(mobileScaleFactor)
          } as React.CSSProperties}
          className="relative w-[calc(134px*var(--logo-scale-mobile,1))] max-w-[88vw] sm:w-[calc(141px*var(--logo-scale-mobile,1))] md:w-[calc(120px*var(--logo-scale-desktop,1))] md:max-w-full lg:w-[calc(136px*var(--logo-scale-desktop,1))] flex items-center justify-center transform group-hover:scale-105 transition-all duration-300 shrink-0"
        >
          <img
            src={customLogoUrl || "/deolinda_logo.png"}
            alt="Logo Deolinda Pizzaria"
            className="w-full h-auto object-contain filter drop-shadow-xs block"
            loading="eager"
            referrerPolicy="no-referrer"
            onError={(e) => {
              const img = e.currentTarget;
              if (!img.src.endsWith('/deolinda_logo.png')) {
                img.src = '/deolinda_logo.png';
              }
            }}
          />
        </div>
      </div>

      {/* 2. Faixa de Vídeo em toda a extensão da tela (celular e computador), logo abaixo do logotipo */}
      <div className="order-2 relative z-10 w-full overflow-hidden bg-[#12100E] border-y border-[#E0D5C3]/60 dark:border-white/10 shadow-md mb-3 sm:mb-4 lg:mb-5">
        <div className="relative w-full aspect-[6/5] sm:aspect-[4/3] md:aspect-auto md:h-[280px] lg:h-[320px] xl:h-[360px] overflow-hidden">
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

      {/* 3. Grade principal abaixo da faixa de vídeo:
          - Celular: Subtítulo -> Foto -> Texto Cornicione
          - Computador: Esquerda superior (Subtítulo) | Esquerda inferior colada à foto (Texto Cornicione) | Direita (Foto ao lado) */}
      <div className="order-3 relative z-10 w-full max-w-[1520px] mx-auto px-3 sm:px-5 lg:px-6 pt-0 pb-0">
        <div className="grid grid-cols-1 md:grid-cols-12 md:grid-rows-[auto_1fr] gap-y-5 md:gap-y-0 gap-x-4 md:gap-x-4 lg:gap-x-5 items-start">

          {/* Subtítulo (Esquerda superior no computador, 1º no celular) */}
          <div className="order-1 md:col-span-7 md:col-start-1 md:row-start-1 flex flex-col items-center justify-start text-center pt-1 pb-0 sm:pt-2 md:pt-3 md:pb-10 lg:pb-14">
            {/* Subtitle */}
            <div className="max-w-xl text-lg sm:text-xl lg:text-2xl text-[#4A423B] dark:text-[#D6CEC5] font-light leading-relaxed whitespace-pre-line text-center">
              {(!siteInfo?.heroSubtitle ||
                siteInfo.heroSubtitle.includes('D.O.P') ||
                siteInfo.heroSubtitle.includes('DOP') ||
                siteInfo.heroSubtitle.includes('450') ||
                siteInfo.heroSubtitle.includes('farinha italiana Tipo 00')) ? (
                <>
                  <p>
                    Fermentação natural lenta de 72 horas e o fogo intenso da pedra vulcânica a 430 °C.
                  </p>
                  <p className="mt-3 text-base sm:text-lg text-[#5A5046] dark:text-[#B8AEA3] font-normal">
                    Porque aqui não fazemos apenas pizza. Criamos experiências com o verdadeiro sabor da Itália. ❤️
                  </p>
                </>
              ) : (
                siteInfo.heroSubtitle.split('\n\n').map((paragraph, idx) => (
                  <p key={idx} className={idx > 0 ? "mt-3 text-base sm:text-lg text-[#5A5046] dark:text-[#B8AEA3] font-normal" : ""}>
                    {paragraph}
                  </p>
                ))
              )}
            </div>
          </div>

          {/* Foto do Cornicione (Direita ocupando toda a lateral no computador, 2º no celular) */}
          <aside className="order-2 md:col-span-5 md:col-start-8 md:row-start-1 md:row-span-2 self-start w-full flex justify-center md:justify-start">
            <div className="w-full max-w-[540px] bg-transparent rounded-3xl overflow-clip transition-colors duration-200">
              {/* Janela da foto com altura reduzida em 20% (681x650) mantendo o efeito Reveal */}
              <div className="relative w-full aspect-[681/650] overflow-clip rounded-3xl">
                <div
                  aria-hidden="true"
                  className="absolute inset-x-0 -top-[100vh] -bottom-[100vh] overflow-clip isolate pointer-events-none motion-reduce:inset-0"
                >
                  <div className="sticky top-24 lg:top-20 w-full motion-reduce:static">
                    <img
                      src="/assets/aistudio/Captura_de_tela_2026-11-15_203026_c3b68c56.png"
                      alt="Cornicione da pizza napolitana"
                      className="w-full h-auto block"
                      loading="eager"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                </div>
                <span className="sr-only">Cornicione da pizza napolitana</span>
              </div>
            </div>
          </aside>

          {/* Descrição do Cornicione (Esquerda inferior no computador, distante do texto de cima e colada com a imagem ao lado; 3º no celular) */}
          <div className="order-3 md:col-span-7 md:col-start-1 md:row-start-2 md:self-end flex flex-col items-center md:items-end justify-end pt-0 pb-2 md:pt-12 lg:pt-16 md:pb-1">
            <div className="w-full max-w-xl md:max-w-[540px] px-4 sm:px-6 md:px-0 space-y-2.5 bg-transparent transition-colors duration-200">
              <h3 className="text-lg sm:text-xl font-bold text-[#181513] dark:text-[#FAF7F2] font-cinzel leading-snug text-center">
                Você sabe oque é Cornicione?
              </h3>

              <p className="text-sm sm:text-[15px] lg:text-base text-[#4A423B] dark:text-[#D6CEC5] leading-relaxed text-justify">
                Diferente das bordas tradicionais ou recheadas comuns no Brasil, o corniccione é a verdadeira "alma" da pizza napolitana. É o resultado de uma massa com longa fermentação e alta hidratação, assada rapidamente em forno a lenha muito quente. Fica alto, inflado, leve, aerado por dentro (cheio de alvéolos) e crocante por fora.
              </p>
            </div>
          </div>

        </div>
      </div>
    </section>
  );
};
