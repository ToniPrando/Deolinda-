import React, { useState, useRef, useEffect } from 'react';
import {
  X,
  Upload,
  Image as ImageIcon,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Sparkles,
  Trash2,
  FolderOpen,
  ClipboardPaste,
  Minus,
  Plus,
  RotateCcw,
  Maximize2
} from 'lucide-react';
import {
  saveLogoToFirestore,
  saveLogoScaleToFirestore,
  getLastCloudSyncStatus,
  DEFAULT_LOGO_SCALE,
  MIN_LOGO_SCALE,
  MAX_LOGO_SCALE,
  normalizeLogoScale
} from '../services/firebaseService';
import { compressBrandImageForFirestore } from '../utils/imageCompressor';

interface LogoUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentLogoUrl: string | null;
  currentLogoScale?: number;
  currentEmblemUrl?: string | null;
  isEmblemEnabled?: boolean;
  initialTab?: 'logo' | 'emblem';
  onLogoUpdated: (newLogoUrl: string | null, options?: { skipCloudSync?: boolean }) => void;
  onLogoScaleUpdated?: (newScale: number, options?: { skipCloudSync?: boolean }) => void;
  onEmblemUpdated?: (newEmblemUrl: string | null, enabled?: boolean, options?: { skipCloudSync?: boolean }) => void;
}

export const LogoUploadModal: React.FC<LogoUploadModalProps> = ({
  isOpen,
  onClose,
  currentLogoUrl,
  currentLogoScale = DEFAULT_LOGO_SCALE,
  onLogoUpdated,
  onLogoScaleUpdated
}) => {
  const [logoPreviewUrl, setLogoPreviewUrl] = useState<string | null>(null);
  const [logoBase64, setLogoBase64] = useState<string | null>(null);
  const [logoUrlInput, setLogoUrlInput] = useState('');
  const [logoFileDetails, setLogoFileDetails] = useState<{ name: string; size: string } | null>(null);
  const [logoScale, setLogoScale] = useState<number>(DEFAULT_LOGO_SCALE);

  const [dragActive, setDragActive] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Sync initial state when modal opens
  useEffect(() => {
    if (isOpen) {
      setLogoPreviewUrl(currentLogoUrl || null);
      setLogoBase64(null);
      setLogoUrlInput('');
      setLogoFileDetails(null);
      setLogoScale(normalizeLogoScale(currentLogoScale));
      setErrorMessage(null);
      setSuccessMessage(null);
    }
  }, [isOpen, currentLogoUrl, currentLogoScale]);

  // Support paste from clipboard (Ctrl+V / Cmd+V)
  useEffect(() => {
    if (!isOpen) return;

    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;

      for (let i = 0; i < items.length; i++) {
        if (items[i].type.indexOf('image') !== -1) {
          const file = items[i].getAsFile();
          if (file) {
            handleFile(file);
            setSuccessMessage('Imagem colada da área de transferência com sucesso!');
            break;
          }
        }
      }
    };

    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [isOpen]);

  // Support closing modal with Escape key
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const handleFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      setErrorMessage('Por favor, selecione um arquivo de imagem válido (PNG, JPG, WebP ou SVG).');
      return;
    }

    setErrorMessage(null);
    setSuccessMessage(null);

    const details = {
      name: file.name,
      size: formatFileSize(file.size)
    };

    const reader = new FileReader();
    reader.onload = (e) => {
      const result = e.target?.result as string;
      setLogoPreviewUrl(result);
      setLogoBase64(result);
      setLogoFileDetails(details);
    };
    reader.onerror = () => {
      setErrorMessage('Erro ao ler o arquivo selecionado.');
    };
    reader.readAsDataURL(file);
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleOpenFilePicker = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
      fileInputRef.current.click();
    }
  };

  const optimizeImage = async (dataUrl: string): Promise<string> => {
    try {
      return await compressBrandImageForFirestore(dataUrl, 380000);
    } catch {
      return dataUrl;
    }
  };

  const normalizedInitialScale = normalizeLogoScale(currentLogoScale);
  const hasNewImage = Boolean(logoBase64 || logoUrlInput.trim());
  const hasScaleChanged = logoScale !== normalizedInitialScale;
  const canApply = hasNewImage || hasScaleChanged;

  const handleDecreaseScale = () => {
    setLogoScale((prev) => normalizeLogoScale(prev - 10));
    setErrorMessage(null);
    setSuccessMessage(null);
  };

  const handleIncreaseScale = () => {
    setLogoScale((prev) => normalizeLogoScale(prev + 10));
    setErrorMessage(null);
    setSuccessMessage(null);
  };

  // --- SAVE LOGO AND/OR SIZE ---
  const handleSaveLogo = async () => {
    if (!canApply) {
      setErrorMessage('Selecione uma nova imagem, informe um link válido ou ajuste o tamanho do logotipo.');
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);

    try {
      if (hasNewImage) {
        let finalLogoUrl = logoUrlInput.trim() || logoBase64;
        if (logoBase64) {
          finalLogoUrl = await optimizeImage(logoBase64);
        }

        await saveLogoToFirestore(finalLogoUrl, logoScale);
        const syncStatus = getLastCloudSyncStatus();
        onLogoUpdated(finalLogoUrl, { skipCloudSync: true });
        onLogoScaleUpdated?.(logoScale, { skipCloudSync: true });

        if (syncStatus.firestoreSaved) {
          setSuccessMessage('Logotipo e tamanho salvos com sucesso no Firestore!');
          setTimeout(() => {
            onClose();
          }, 1100);
        } else {
          setErrorMessage('Logotipo salvo no servidor, porém o Firestore não confirmou o envio. Tente novamente.');
        }
      } else {
        await saveLogoScaleToFirestore(logoScale);
        const syncStatus = getLastCloudSyncStatus();
        onLogoScaleUpdated?.(logoScale, { skipCloudSync: true });

        if (syncStatus.firestoreSaved) {
          setSuccessMessage(`Tamanho do logotipo (${logoScale}%) salvo com sucesso no Firestore!`);
          setTimeout(() => {
            onClose();
          }, 1100);
        } else {
          setErrorMessage('Tamanho salvo no servidor, porém o Firestore não confirmou o envio. Tente novamente.');
        }
      }
    } catch (err: any) {
      console.error('Error saving logo:', err);
      setErrorMessage(err?.message || 'Erro ao salvar as alterações no Firestore. Tente novamente.');
    } finally {
      setIsLoading(false);
    }
  };

  // --- RESET LOGO & SCALE ---
  const handleResetLogo = async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      await saveLogoToFirestore(null, DEFAULT_LOGO_SCALE);
      const syncStatus = getLastCloudSyncStatus();

      onLogoUpdated(null, { skipCloudSync: true });
      onLogoScaleUpdated?.(DEFAULT_LOGO_SCALE, { skipCloudSync: true });
      setLogoPreviewUrl(null);
      setLogoBase64(null);
      setLogoUrlInput('');
      setLogoFileDetails(null);
      setLogoScale(DEFAULT_LOGO_SCALE);
      if (syncStatus.firestoreSaved) {
        setSuccessMessage('Logotipo e tamanho padrão restaurados no Firestore!');
        setTimeout(() => {
          onClose();
        }, 1100);
      } else {
        setErrorMessage('Logotipo restaurado localmente, mas o Firestore não confirmou o envio.');
      }
    } catch (err: any) {
      setErrorMessage(err?.message || 'Erro ao restaurar o logotipo padrão no Firestore.');
    } finally {
      setIsLoading(false);
    }
  };

  const displayedPreviewSrc = logoPreviewUrl || '/deolinda_logo.png';
  const previewPixelSize = Math.round(76 * (logoScale / 100));

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-200"
      onClick={onClose}
    >
      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onClick={(e) => e.stopPropagation()}
        onChange={(e) => {
          if (e.target.files && e.target.files[0]) {
            handleFile(e.target.files[0]);
          }
        }}
      />

      <div
        className="relative w-full max-w-xl max-h-[92vh] overflow-y-auto bg-[#181513] border-2 border-[#E5A93C]/50 rounded-3xl shadow-[0_20px_50px_rgba(0,0,0,0.95)] text-[#FAF7F2] p-5 sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Glow corner */}
        <div className="absolute top-0 right-0 w-36 h-36 bg-[#C24D2C]/20 rounded-full blur-3xl pointer-events-none" />

        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-white/10 relative z-10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#C24D2C] to-[#8C2A12] border border-[#E5A93C]/40 flex items-center justify-center text-[#E5A93C] shadow-lg shadow-[#C24D2C]/30">
              <Sparkles className="w-5 h-5 text-[#FAF7F2]" />
            </div>
            <div>
              <h3 className="font-serif-italian text-xl font-bold text-[#FAF7F2]">
                Personalizar Logotipos & Imagens
              </h3>
              <p className="text-xs text-[#FAF7F2]/65">
                Pizzaria Deolinda — Atualização em tempo real na nuvem
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-[#FAF7F2]/60 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            title="Fechar janela"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Active Section Header Button (Logotipo Principal Circular) */}
        <div className="mt-4 flex p-1 bg-white/5 border border-white/10 rounded-2xl relative z-10">
          <div className="flex-1 py-2.5 px-3 rounded-xl text-xs font-bold bg-gradient-to-r from-[#C24D2C] to-[#E5A93C] text-white shadow-md flex items-center justify-center gap-2">
            <ImageIcon className="w-3.5 h-3.5" />
            <span>1. Logotipo Principal (Circular)</span>
          </div>
        </div>

        {/* Alerts */}
        {successMessage && (
          <div className="mt-4 p-3 rounded-xl bg-emerald-950/80 border border-emerald-500/50 text-emerald-200 text-xs flex items-center gap-2.5 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span className="font-medium">{successMessage}</span>
          </div>
        )}

        {errorMessage && (
          <div className="mt-4 p-3 rounded-xl bg-rose-950/80 border border-rose-500/50 text-rose-200 text-xs flex items-center gap-2.5 animate-in fade-in">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            <span className="font-medium">{errorMessage}</span>
          </div>
        )}

        {/* LOGOTIPO PRINCIPAL (CIRCULAR) + FERRAMENTA DE TAMANHO */}
        <div className="mt-4 space-y-4 relative z-10">
          <p className="text-xs text-white/70 leading-relaxed bg-white/5 p-3 rounded-xl border border-white/10">
            Altera a insígnia circular oficial da Pizzaria Deolinda e ajusta o tamanho de exibição no site.
          </p>

          {/* Drop & Select Area with Live Scaled Preview */}
          <div
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
            className={`border-2 border-dashed rounded-2xl p-5 text-center transition-all duration-200 flex flex-col items-center justify-center gap-3 ${
              dragActive
                ? 'border-[#E5A93C] bg-[#E5A93C]/15 scale-[1.01]'
                : 'border-white/20 bg-white/[0.03] hover:border-[#E5A93C]/60 hover:bg-white/[0.06]'
            }`}
          >
            <div className="flex flex-col items-center gap-3 w-full">
              <div className="w-full min-h-[120px] flex items-center justify-center py-1">
                <div
                  style={{ width: `${previewPixelSize}px`, height: `${previewPixelSize}px` }}
                  className="rounded-full bg-[#0D0B0A] border-2 border-[#E5A93C]/60 p-2 flex items-center justify-center overflow-hidden shadow-2xl transition-all duration-200 shrink-0"
                >
                  <img
                    src={displayedPreviewSrc}
                    alt="Prévia do logotipo"
                    className="w-full h-full object-contain filter drop-shadow-md"
                  />
                </div>
              </div>

              <div className="text-center">
                <span className="text-xs text-[#E5A93C] font-bold block">
                  {logoBase64
                    ? '✨ Nova imagem carregada e pronta para aplicar!'
                    : logoPreviewUrl
                      ? `Logotipo atual em exibição (${logoScale}%)`
                      : `Logotipo padrão em exibição (${logoScale}%)`}
                </span>
                {logoFileDetails && (
                  <span className="text-[11px] text-white/70 block mt-0.5 font-mono">
                    {logoFileDetails.name} ({logoFileDetails.size})
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={handleOpenFilePicker}
                  className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-[#FAF7F2] text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer shadow-sm active:scale-95"
                >
                  <FolderOpen className="w-4 h-4 text-[#E5A93C]" />
                  <span>{logoPreviewUrl ? 'Escolher outro arquivo' : 'Selecionar Imagem do Computador'}</span>
                </button>
              </div>

              <p className="text-[11px] text-white/40 flex items-center gap-1.5">
                <ClipboardPaste className="w-3.5 h-3.5 text-[#E5A93C]" />
                <span>Arraste aqui ou cole direto com <strong>Ctrl + V</strong> (PNG, JPG, WebP ou SVG)</span>
              </p>
            </div>
          </div>

          {/* Ferramenta para Aumentar e Diminuir o Tamanho do Logo */}
          <div className="p-4 rounded-2xl bg-white/[0.04] border border-[#E5A93C]/35 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Maximize2 className="w-4 h-4 text-[#E5A93C]" />
                <span className="text-xs font-bold text-white">
                  Tamanho do Logotipo
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-lg bg-[#E5A93C]/20 border border-[#E5A93C]/40 text-[#E5A93C] text-xs font-bold tabular-nums">
                  {logoScale}%
                </span>
                {logoScale !== DEFAULT_LOGO_SCALE && (
                  <button
                    type="button"
                    onClick={() => {
                      setLogoScale(DEFAULT_LOGO_SCALE);
                      setErrorMessage(null);
                      setSuccessMessage(null);
                    }}
                    className="px-2 py-0.5 rounded-lg bg-white/10 hover:bg-white/20 text-white/80 hover:text-white text-[11px] font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                    title="Voltar para 100%"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>100%</span>
                  </button>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={handleDecreaseScale}
                disabled={logoScale <= MIN_LOGO_SCALE || isLoading}
                className="px-3 py-2 rounded-xl bg-white/10 hover:bg-[#C24D2C]/80 border border-white/15 text-white text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer active:scale-95 disabled:opacity-35 disabled:cursor-not-allowed shrink-0"
                title="Diminuir tamanho do logotipo"
              >
                <Minus className="w-3.5 h-3.5" />
                <span>Diminuir</span>
              </button>

              <input
                type="range"
                min={MIN_LOGO_SCALE}
                max={MAX_LOGO_SCALE}
                step={5}
                value={logoScale}
                onChange={(e) => {
                  setLogoScale(normalizeLogoScale(e.target.value));
                  setErrorMessage(null);
                  setSuccessMessage(null);
                }}
                aria-label="Tamanho do logotipo em porcentagem"
                className="flex-1 accent-[#E5A93C] cursor-pointer h-2 bg-white/15 rounded-lg"
              />

              <button
                type="button"
                onClick={handleIncreaseScale}
                disabled={logoScale >= MAX_LOGO_SCALE || isLoading}
                className="px-3 py-2 rounded-xl bg-white/10 hover:bg-[#C24D2C]/80 border border-white/15 text-white text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer active:scale-95 disabled:opacity-35 disabled:cursor-not-allowed shrink-0"
                title="Aumentar tamanho do logotipo"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Aumentar</span>
              </button>
            </div>

            <div className="flex items-center justify-between text-[10px] text-white/45 px-0.5">
              <span>{MIN_LOGO_SCALE}% (Menor)</span>
              <span>{DEFAULT_LOGO_SCALE}% (Padrão)</span>
              <span>{MAX_LOGO_SCALE}% (Maior)</span>
            </div>
          </div>

          {/* Direct URL Alternative */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-white/80 flex items-center justify-between">
              <span>Ou cole o link direto da imagem (URL)</span>
              <ImageIcon className="w-3.5 h-3.5 text-[#E5A93C]" />
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="https://exemplo.com/logotipo.png"
                value={logoUrlInput}
                onChange={(e) => {
                  setLogoUrlInput(e.target.value);
                  if (e.target.value.startsWith('http')) {
                    setLogoPreviewUrl(e.target.value);
                    setLogoBase64(null);
                  }
                }}
                className="flex-1 px-3.5 py-2 rounded-xl bg-white/5 border border-white/15 text-white placeholder-white/30 text-xs focus:outline-none focus:border-[#E5A93C] transition-colors"
              />
              {logoUrlInput.trim() && (
                <button
                  type="button"
                  onClick={() => {
                    setLogoPreviewUrl(logoUrlInput.trim());
                    setLogoBase64(null);
                  }}
                  className="px-3 py-2 bg-white/10 hover:bg-white/20 text-xs text-[#E5A93C] font-semibold rounded-xl border border-white/20 cursor-pointer"
                >
                  Ver Prévia
                </button>
              )}
            </div>
          </div>

          {/* Actions */}
          <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleResetLogo}
              disabled={isLoading}
              className="px-3.5 py-2 rounded-xl bg-white/5 hover:bg-rose-950/40 text-white/60 hover:text-rose-300 border border-transparent hover:border-rose-500/30 text-xs font-medium flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Restaurar Padrão</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                disabled={isLoading}
                className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-medium transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleSaveLogo}
                disabled={isLoading || !canApply}
                className="px-5 py-2 rounded-xl bg-gradient-to-r from-[#C24D2C] via-[#D95F38] to-[#E5A93C] text-white text-xs font-bold shadow-xl shadow-[#C24D2C]/40 hover:brightness-110 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed transition-all flex items-center gap-2 cursor-pointer"
              >
                {isLoading ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Salvando no Firestore...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Aplicar Logotipo</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
