import React, { useState, useEffect, useRef } from 'react';
import { Home } from 'lucide-react';
import { CustomerUser, SiteInfo } from '../types';
import { TricolorBands } from './TricolorBands';
import { useTheme } from '../context/ThemeContext';

interface NavbarProps {
  onOpenAuth?: () => void;
  currentUser?: CustomerUser | null;
  customLogoUrl?: string | null;
  customEmblemUrl?: string | null;
  isEmblemEnabled?: boolean;
  siteInfo?: SiteInfo;
  activeSection?: string;
  onNavigate?: (id: string, pathOverride?: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  siteInfo,
  activeSection,
  onNavigate
}) => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const headerRef = useRef<HTMLElement | null>(null);
  const { isDark } = useTheme();

  const rawWhatsAppDigits = (siteInfo?.whatsappNumber || '5511915331853').replace(/\D/g, '');
  const whatsappDigits =
    rawWhatsAppDigits.length === 10 || rawWhatsAppDigits.length === 11
      ? `55${rawWhatsAppDigits}`
      : rawWhatsAppDigits || '5511915331853';
  const reservationText =
    (siteInfo?.reservationWhatsappMessage || '').trim() || 'Quero reservar uma mesa.';
  const reservationWhatsAppUrl = `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(reservationText)}`;

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    if (!isMobileMenuOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsMobileMenuOpen(false);
    };

    const handleClickOutside = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setIsMobileMenuOpen(false);
      }
    };

    const handleResize = () => {
      if (window.innerWidth >= 1024) setIsMobileMenuOpen(false);
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('resize', handleResize);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('resize', handleResize);
    };
  }, [isMobileMenuOpen]);

  const handleNavClick = (id: string, path: string) => {
    setIsMobileMenuOpen(false);
    if (onNavigate) {
      onNavigate(id, path);
    } else {
      window.history.pushState({ section: id }, '', path);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <header
      ref={headerRef}
      className={`sticky top-0 z-40 transition-all duration-300 bg-white/95 dark:bg-[#141210]/95 backdrop-blur-md text-[#181513] dark:text-[#FAF7F2] border-b border-[#EADFCF] dark:border-white/10 ${
        isScrolled ? 'shadow-md py-2 sm:py-2.5' : 'py-2.5 sm:py-3.5'
      }`}
    >
      <div className="w-full max-w-[1640px] mx-auto px-3 sm:px-5 lg:px-5">

        {/* Mobile Header: Grid simétrico de 3 colunas com faixa tricolor à esquerda, botão (≡) exatamente no centro e faixa tricolor à direita */}
        <div className="grid grid-cols-3 items-center w-full lg:hidden py-0.5">
          <div className="flex items-center justify-start justify-self-start min-w-0">
            <TricolorBands direction="left" theme={isDark ? 'dark' : 'light'} className="w-12 sm:w-20 shrink-0" size="sm" />
          </div>

          <button
            type="button"
            onClick={() => setIsMobileMenuOpen((prev) => !prev)}
            aria-label={isMobileMenuOpen ? 'Fechar menu de navegação' : 'Abrir menu de navegação'}
            aria-expanded={isMobileMenuOpen}
            aria-controls="mobile-nav-menu"
            title={isMobileMenuOpen ? 'Fechar menu' : 'Menu'}
            className="group justify-self-center inline-flex items-center justify-center w-11 h-11 rounded-xl border border-[#D8CBB8] dark:border-white/25 bg-[#FAF7F2] dark:bg-[#241F1B] hover:bg-[#F3E9DB] dark:hover:bg-[#312A24] text-[#181513] dark:text-[#FAF7F2] hover:text-[#C24D2C] dark:hover:text-[#E5A93C] hover:border-[#C24D2C]/60 dark:hover:border-[#E5A93C]/60 shadow-xs hover:shadow-sm transition-all duration-200 hover:scale-110 active:scale-95 cursor-pointer shrink-0"
          >
            {isMobileMenuOpen ? (
              <svg
                viewBox="0 0 24 24"
                className="w-7 h-7 transition-transform duration-200 group-hover:scale-110"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <line x1="5" y1="5" x2="19" y2="19" />
                <line x1="19" y1="5" x2="5" y2="19" />
              </svg>
            ) : (
              <svg
                viewBox="0 0 24 24"
                className="w-7 h-7 transition-transform duration-200 group-hover:scale-110"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            )}
          </button>

          <div className="flex items-center justify-end justify-self-end min-w-0">
            <TricolorBands direction="right" theme={isDark ? 'dark' : 'light'} className="w-12 sm:w-20 shrink-0" size="sm" />
          </div>
        </div>

        {/* Menu Mobile Expansível (Hambúrguer) */}
        {isMobileMenuOpen && (
          <nav
            id="mobile-nav-menu"
            aria-label="Menu principal mobile"
            className="lg:hidden mt-2.5 pt-2.5 pb-1.5 border-t border-[#EADFCF] dark:border-white/10 flex flex-col items-center gap-1.5"
          >
            {/* 1. Início */}
            <button
              type="button"
              onClick={() => handleNavClick('hero', '/')}
              className={`w-full px-4 py-2.5 rounded-xl transition-all cursor-pointer flex items-center justify-center gap-2 font-cinzel uppercase text-xs tracking-wider text-center ${
                activeSection === 'hero'
                  ? 'bg-[#FAF7F2] dark:bg-[#241F1B] text-[#C24D2C] dark:text-[#E5A93C] font-bold shadow-2xs border border-[#E0D5C3] dark:border-[#E5A93C]/30'
                  : 'text-[#4A423B] dark:text-[#D6CEC5] hover:text-[#C24D2C] dark:hover:text-[#E5A93C] hover:bg-[#FAF7F2] dark:hover:bg-white/5 font-semibold'
              }`}
            >
              <Home className="w-4 h-4 text-[#C24D2C] dark:text-[#E5A93C] shrink-0" />
              <span>Início</span>
            </button>

            {/* 2. Cardápio */}
            <button
              type="button"
              onClick={() => handleNavClick('cardapio', '/cardapio')}
              className={`w-full px-4 py-2.5 rounded-xl transition-all cursor-pointer font-cinzel uppercase text-xs tracking-wider text-center ${
                activeSection === 'cardapio'
                  ? 'bg-[#FAF7F2] dark:bg-[#241F1B] text-[#C24D2C] dark:text-[#E5A93C] font-bold shadow-2xs border border-[#E0D5C3] dark:border-[#E5A93C]/30'
                  : 'text-[#4A423B] dark:text-[#D6CEC5] hover:text-[#C24D2C] dark:hover:text-[#E5A93C] hover:bg-[#FAF7F2] dark:hover:bg-white/5 font-semibold'
              }`}
            >
              Cardápio
            </button>

            {/* 3. Reservas (WhatsApp direto) */}
            <a
              href={reservationWhatsAppUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setIsMobileMenuOpen(false)}
              title="Reservar mesa pelo WhatsApp"
              className="w-full px-4 py-2.5 rounded-xl transition-all cursor-pointer font-cinzel uppercase text-xs tracking-wider text-center text-[#4A423B] dark:text-[#D6CEC5] hover:text-[#C24D2C] dark:hover:text-[#E5A93C] hover:bg-[#FAF7F2] dark:hover:bg-white/5 font-semibold block"
            >
              Reservas
            </a>

            {/* 4. Nossa Tradição */}
            <button
              type="button"
              onClick={() => handleNavClick('historia', '/historia')}
              className={`w-full px-4 py-2.5 rounded-xl transition-all cursor-pointer font-cinzel uppercase text-xs tracking-wider text-center ${
                activeSection === 'historia'
                  ? 'bg-[#FAF7F2] dark:bg-[#241F1B] text-[#C24D2C] dark:text-[#E5A93C] font-bold shadow-2xs border border-[#E0D5C3] dark:border-[#E5A93C]/30'
                  : 'text-[#4A423B] dark:text-[#D6CEC5] hover:text-[#C24D2C] dark:hover:text-[#E5A93C] hover:bg-[#FAF7F2] dark:hover:bg-white/5 font-semibold'
              }`}
            >
              Nossa Tradição
            </button>

            {/* 5. Localização & Horários */}
            <button
              type="button"
              onClick={() => handleNavClick('localizacao', '/localizacao')}
              className={`w-full px-4 py-2.5 rounded-xl transition-all cursor-pointer font-cinzel uppercase text-xs tracking-wider text-center ${
                activeSection === 'localizacao'
                  ? 'bg-[#FAF7F2] dark:bg-[#241F1B] text-[#C24D2C] dark:text-[#E5A93C] font-bold shadow-2xs border border-[#E0D5C3] dark:border-[#E5A93C]/30'
                  : 'text-[#4A423B] dark:text-[#D6CEC5] hover:text-[#C24D2C] dark:hover:text-[#E5A93C] hover:bg-[#FAF7F2] dark:hover:bg-white/5 font-semibold'
              }`}
            >
              Localização & Horários
            </button>

            {/* 6. Fale Conosco */}
            <button
              type="button"
              onClick={() => handleNavClick('contato', '/fale-conosco')}
              className={`w-full px-4 py-2.5 rounded-xl transition-all cursor-pointer font-cinzel uppercase text-xs tracking-wider text-center ${
                activeSection === 'contato'
                  ? 'bg-[#FAF7F2] dark:bg-[#241F1B] text-[#C24D2C] dark:text-[#E5A93C] font-bold shadow-2xs border border-[#E0D5C3] dark:border-[#E5A93C]/30'
                  : 'text-[#4A423B] dark:text-[#D6CEC5] hover:text-[#C24D2C] dark:hover:text-[#E5A93C] hover:bg-[#FAF7F2] dark:hover:bg-white/5 font-semibold'
              }`}
            >
              Fale Conosco
            </button>
          </nav>
        )}

        {/* Desktop Navigation: Faixa tricolor + 6 itens distribuídos de ponta a ponta próximos às margens + Faixa tricolor */}
        <nav className="hidden lg:flex w-full items-center justify-between text-sm py-1 gap-2 xl:gap-4">
          {/* Faixa Tricolor Esquerda */}
          <TricolorBands direction="left" theme={isDark ? 'dark' : 'light'} className="w-6 xl:w-10 shrink-0" size="sm" />

          {/* Itens de Menu Distribuídos (extremidades próximas às margens) */}
          <div className="flex items-center justify-between gap-2 xl:gap-4 flex-1 px-1 xl:px-3">
            {/* 1. Início */}
            <button
              onClick={() => handleNavClick('hero', '/')}
              title="Ir para a Página Inicial"
              aria-label="Página Inicial"
              className={`px-3 xl:px-5 2xl:px-6 py-2 rounded-full whitespace-nowrap shrink-0 transition-all cursor-pointer flex items-center gap-1.5 xl:gap-2 font-cinzel uppercase text-[11px] xl:text-xs tracking-wide xl:tracking-wider ${
                activeSection === 'hero'
                  ? 'bg-[#FAF7F2] dark:bg-[#241F1B] text-[#C24D2C] dark:text-[#E5A93C] font-bold shadow-xs border border-[#E0D5C3] dark:border-[#E5A93C]/30'
                  : 'text-[#4A423B] dark:text-[#D6CEC5] hover:text-[#C24D2C] dark:hover:text-[#E5A93C] hover:bg-[#FAF7F2] dark:hover:bg-white/5 font-semibold'
              }`}
            >
              <Home className="w-3.5 h-3.5 xl:w-4 xl:h-4 text-[#C24D2C] dark:text-[#E5A93C]" />
              <span>Início</span>
            </button>

            {/* 2. Cardápio */}
            <button
              onClick={() => handleNavClick('cardapio', '/cardapio')}
              className={`px-3 xl:px-5 2xl:px-6 py-2 rounded-full whitespace-nowrap shrink-0 transition-all cursor-pointer font-cinzel uppercase text-[11px] xl:text-xs tracking-wide xl:tracking-wider ${
                activeSection === 'cardapio'
                  ? 'bg-[#FAF7F2] dark:bg-[#241F1B] text-[#C24D2C] dark:text-[#E5A93C] font-bold shadow-xs border border-[#E0D5C3] dark:border-[#E5A93C]/30'
                  : 'text-[#4A423B] dark:text-[#D6CEC5] hover:text-[#C24D2C] dark:hover:text-[#E5A93C] hover:bg-[#FAF7F2] dark:hover:bg-white/5 font-semibold'
              }`}
            >
              Cardápio
            </button>

            {/* 3. Reservas (WhatsApp direto) */}
            <a
              href={reservationWhatsAppUrl}
              target="_blank"
              rel="noopener noreferrer"
              title="Reservar mesa pelo WhatsApp"
              className="px-3 xl:px-5 2xl:px-6 py-2 rounded-full whitespace-nowrap shrink-0 transition-all cursor-pointer font-cinzel uppercase text-[11px] xl:text-xs tracking-wide xl:tracking-wider text-[#4A423B] dark:text-[#D6CEC5] hover:text-[#C24D2C] dark:hover:text-[#E5A93C] hover:bg-[#FAF7F2] dark:hover:bg-white/5 font-semibold"
            >
              Reservas
            </a>

            {/* 4. Nossa Tradição */}
            <button
              onClick={() => handleNavClick('historia', '/historia')}
              className={`px-3 xl:px-5 2xl:px-6 py-2 rounded-full whitespace-nowrap shrink-0 transition-all cursor-pointer font-cinzel uppercase text-[11px] xl:text-xs tracking-wide xl:tracking-wider ${
                activeSection === 'historia'
                  ? 'bg-[#FAF7F2] dark:bg-[#241F1B] text-[#C24D2C] dark:text-[#E5A93C] font-bold shadow-xs border border-[#E0D5C3] dark:border-[#E5A93C]/30'
                  : 'text-[#4A423B] dark:text-[#D6CEC5] hover:text-[#C24D2C] dark:hover:text-[#E5A93C] hover:bg-[#FAF7F2] dark:hover:bg-white/5 font-semibold'
              }`}
            >
              Nossa Tradição
            </button>

            {/* 5. Localização & Horários */}
            <button
              onClick={() => handleNavClick('localizacao', '/localizacao')}
              className={`px-3 xl:px-5 2xl:px-6 py-2 rounded-full whitespace-nowrap shrink-0 transition-all cursor-pointer font-cinzel uppercase text-[11px] xl:text-xs tracking-wide xl:tracking-wider ${
                activeSection === 'localizacao'
                  ? 'bg-[#FAF7F2] dark:bg-[#241F1B] text-[#C24D2C] dark:text-[#E5A93C] font-bold shadow-xs border border-[#E0D5C3] dark:border-[#E5A93C]/30'
                  : 'text-[#4A423B] dark:text-[#D6CEC5] hover:text-[#C24D2C] dark:hover:text-[#E5A93C] hover:bg-[#FAF7F2] dark:hover:bg-white/5 font-semibold'
              }`}
            >
              Localização & Horários
            </button>

            {/* 6. Fale Conosco */}
            <button
              onClick={() => handleNavClick('contato', '/fale-conosco')}
              className={`px-3 xl:px-5 2xl:px-6 py-2 rounded-full whitespace-nowrap shrink-0 transition-all cursor-pointer font-cinzel uppercase text-[11px] xl:text-xs tracking-wide xl:tracking-wider ${
                activeSection === 'contato'
                  ? 'bg-[#FAF7F2] dark:bg-[#241F1B] text-[#C24D2C] dark:text-[#E5A93C] font-bold shadow-xs border border-[#E0D5C3] dark:border-[#E5A93C]/30'
                  : 'text-[#4A423B] dark:text-[#D6CEC5] hover:text-[#C24D2C] dark:hover:text-[#E5A93C] hover:bg-[#FAF7F2] dark:hover:bg-white/5 font-semibold'
              }`}
            >
              Fale Conosco
            </button>
          </div>

          {/* Faixa Tricolor Direita */}
          <TricolorBands direction="right" theme={isDark ? 'dark' : 'light'} className="w-6 xl:w-10 shrink-0" size="sm" />
        </nav>
      </div>
    </header>
  );
};
