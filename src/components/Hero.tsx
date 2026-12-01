import React, { useState, useRef } from 'react';
import { Volume2, VolumeX, Play, Pause } from 'lucide-react';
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

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isMuted, setIsMuted] = useState(true);
  const [isPaused, setIsPaused] = useState(false);

  const toggleMute = () => {
    const videoEl = videoRef.current;
    if (!videoEl) return;
    const nextMuted = !isMuted;
    videoEl.muted = nextMuted;
    setIsMuted(nextMuted);
    if (videoEl.paused) {
      videoEl.play().then(() => setIsPaused(false)).catch(() => {});
    }
  };

  const togglePlayPause = () => {
    const videoEl = videoRef.current;
    if (!videoEl) return;
    if (videoEl.paused) {
      videoEl.play().then(() => setIsPaused(false)).catch(() => {});
    } else {
      videoEl.pause();
      setIsPaused(true);
    }
  };

  return (
    <section className="relative bg-transparent text-[#181513] dark:text-[#FAF7F2] pt-2 sm:pt-3 pb-14 sm:pb-16 md:pb-0 overflow-x-clip transition-colors duration-200">
      <div className="relative z-10 w-full max-w-[1520px] mx-auto px-3 sm:px-5 lg:px-6 pt-0 pb-0">

        {/* Vídeo em destaque na parte superior do site, logo abaixo do cabeçalho */}
        <div className="w-full mb-8 sm:mb-10 lg:mb-12">
          <div className="relative w-full rounded-3xl overflow-hidden bg-[#12100E] border border-[#E0D5C3]/60 dark:border-white/10 shadow-xl flex items-center justify-center">
            {/* Brilho quente sutil nas laterais em telas largas */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(194,77,44,0.16)_0%,rgba(18,16,14,0.95)_70%)]"
            />

            <div className="relative z-10 w-full md:w-auto flex justify-center">
              <video
                ref={videoRef}
                src={HERO_VIDEO_SRC}
                autoPlay
                loop
                muted={isMuted}
                playsInline
                preload="auto"
                aria-label="Vídeo de apresentação das pizzas artesanais Deolinda"
                className="w-full max-h-[70vh] sm:max-h-[72vh] md:w-auto md:h-[460px] lg:h-[540px] aspect-[9/16] object-cover block"
              />
            </div>

            {/* Vinheta sutil inferior para contraste dos controles */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-20 z-20 bg-gradient-to-t from-black/55 to-transparent"
            />

            {/* Controles discretos de reprodução e áudio */}
            <div className="absolute bottom-3.5 right-3.5 z-30 flex items-center gap-2">
              <button
                type="button"
                onClick={togglePlayPause}
                aria-label={isPaused ? 'Reproduzir vídeo' : 'Pausar vídeo'}
                title={isPaused ? 'Reproduzir' : 'Pausar'}
                className="w-10 h-10 rounded-full bg-black/60 hover:bg-black/80 text-white border border-white/20 backdrop-blur-sm flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5A93C]"
              >
                {isPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={toggleMute}
                aria-label={isMuted ? 'Ativar som do vídeo' : 'Desativar som do vídeo'}
                title={isMuted ? 'Ativar som' : 'Desativar som'}
                className="w-10 h-10 rounded-full bg-black/60 hover:bg-black/80 text-white border border-white/20 backdrop-blur-sm flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5A93C]"
              >
                {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </div>

        {/* Grade principal abaixo do vídeo: Logo e texto à esquerda | Foto e Cornicione à direita */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 lg:gap-10 items-start">

          {/* Coluna Esquerda: Logo abaixo do vídeo + Texto centralizados */}
          <div className="md:col-span-6 flex flex-col items-center justify-start text-center pt-2 pb-6 sm:pt-4 sm:pb-6 md:pt-0.5 md:pb-0">
            {/* Logo Principal abaixo do vídeo (escalável separadamente para computador e celular via ADM) */}
            <div className="w-full flex justify-center mb-36 sm:mb-40 group">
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
