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
    <section className="relative bg-transparent text-[#181513] dark:text-[#FAF7F2] pt-6 sm:pt-8 lg:pt-10 pb-14 sm:pb-16 md:pb-4 overflow-x-clip transition-colors duration-200">
      <div className="relative z-10 w-full max-w-[1520px] mx-auto px-3 sm:px-5 lg:px-6 pt-0 pb-0">

        {/* Grade principal abaixo do cabeçalho e menu: Logo, vídeo e texto à esquerda | Foto e Cornicione à direita */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 lg:gap-10 items-start">

          {/* Coluna Esquerda: Logo abaixo do cabeçalho/menu + Vídeo abaixo do logotipo + Texto centralizados */}
          <div className="md:col-span-6 flex flex-col items-center justify-start text-center pt-10 sm:pt-12 md:pt-2 pb-6 sm:pb-6 md:pb-0">
            {/* Logo Principal abaixo do cabeçalho e do menu (escalável separadamente para computador e celular via ADM) */}
            <div className="w-full flex justify-center mb-5 sm:mb-6 lg:mb-7 group">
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
                  className="w-full h-auto object-contain filter drop-shadow-xs"
                  loading="eager"
                  referrerPolicy="no-referrer"
                />
              </div>
            </div>

            {/* Vídeo posicionado logo embaixo do logotipo (largura total de ponta a ponta no celular) */}
            <div className="w-[calc(100%+1.5rem)] -mx-3 sm:w-[calc(100%+2.5rem)] sm:-mx-5 md:w-full md:mx-0 flex justify-center mb-6 sm:mb-8">
              <div className="relative w-full md:max-w-[380px] lg:max-w-[420px] aspect-[6/5] rounded-none md:rounded-3xl overflow-hidden bg-[#12100E] border-y border-x-0 md:border border-[#E0D5C3]/60 dark:border-white/10 shadow-md md:shadow-xl">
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

            {/* Subtitle */}
            <div className="max-w-xl text-lg sm:text-xl lg:text-2xl text-[#4A423B] dark:text-[#D6CEC5] font-light leading-relaxed whitespace-pre-line text-center">
              {(!siteInfo?.heroSubtitle ||
                siteInfo.heroSubtitle.includes('D.O.P') ||
                siteInfo.heroSubtitle.includes('DOP') ||
                siteInfo.heroSubtitle.includes('450') ||
                siteInfo.heroSubtitle.includes('farinha italiana Tipo 00')) ? (
                <>
                  <p>
                    Fermentação natural lenta de <strong className="text-[#C24D2C] dark:text-[#E5A93C] font-semibold">72 horas</strong> e o fogo intenso da pedra vulcânica a <strong className="text-[#C24D2C] dark:text-[#E5A93C] font-semibold">430 °C</strong>.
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

          {/* Coluna Direita: Foto inteira visível com efeito Reveal fixo ao rolar + Descrição do Cornicione logo abaixo */}
          <aside className="md:col-span-6 self-start w-full flex justify-center md:justify-end">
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

              <div className="px-5 pt-5 pb-3 sm:px-6 sm:pt-6 sm:pb-4 space-y-2.5 bg-transparent transition-colors duration-200">
                <h3 className="text-lg sm:text-xl font-bold text-[#181513] dark:text-[#FAF7F2] font-cinzel leading-snug text-center">
                  Você sabe oque é Cornicione?
                </h3>

                <p className="text-sm sm:text-[15px] text-[#4A423B] dark:text-[#D6CEC5] leading-relaxed text-justify">
                  Diferente das bordas tradicionais ou recheadas comuns no Brasil, o corniccione é a verdadeira "alma" da pizza napolitana. É o resultado de uma massa com longa fermentação e alta hidratação, assada rapidamente em forno a lenha muito quente. Fica alto, inflado, leve, aerado por dentro (cheio de alvéolos) e crocante por fora.
                </p>
              </div>
            </div>
          </aside>

        </div>
      </div>
    </section>
  );
};
