import React, { useState, useEffect, useRef } from 'react';
import { 
  Flame, 
  X, 
  RefreshCw, 
  CheckCircle2, 
  AlertCircle,
  Eye,
  EyeOff,
  Camera,
  Layers,
  FolderOpen,
  Upload,
  Image as ImageIcon,
  ClipboardPaste,
  Trash2,
  Plus,
  Edit3,
  Search,
  Filter,
  Wine,
  Tag,
  UtensilsCrossed,
  Sparkles,
  Check,
  Maximize2,
  Minimize2,
  MessageSquare,
  Calendar,
  RotateCcw,
  Globe,
  Phone,
  MapPin,
  Clock,
  Send,
  Save,
  FileText,
  BookOpen,
  Info,
  ExternalLink,
  SlidersHorizontal,
  ArrowUp,
  ArrowDown,
  FolderTree,
  LayoutGrid,
  Lock,
  KeyRound,
  ShieldCheck,
  Mail,
  Minus,
  Monitor,
  Smartphone
} from 'lucide-react';
import { MENU_ITEMS, DEFAULT_MENU_CATEGORIES, normalizeMenuItems, ensureAdditionalDrinkCategories, normalizeMenuItemCategory } from '../data/menuData';
import { SOCIAL_POSTS } from '../data/socialData';
import {
  DEFAULT_SITE_INFO,
  DEFAULT_BACKGROUND_IMAGE_URL,
  DEFAULT_BACKGROUND_OPACITY,
  getWeeklyHoursFromSiteInfo
} from '../data/siteInfoData';
import { MenuItem, CategoryType, SocialPost, SiteInfo, MenuCategory } from '../types';
import { 
  saveEmblemToFirestore, 
  saveLogoToFirestore, 
  saveLogoScaleToFirestore,
  saveMobileLogoScaleToFirestore,
  saveMenuItemsToFirestore,
  saveSingleMenuItemToFirestore,
  deleteSingleMenuItemFromFirestore,
  saveGalleryPostsToFirestore,
  saveSiteInfoToFirestore,
  saveMenuCategoriesToFirestore,
  changeAdminPassword,
  getLastCloudSyncStatus,
  subscribeToCloudSyncStatus,
  CloudSyncStatus,
  reconcilePendingMenuCloudSync,
  getPendingMenuCloudSyncCount,
  FIRESTORE_QUOTA_UPGRADE_URL,
  syncLatestFirestoreMenuToServer,
  DEFAULT_LOGO_SCALE,
  MIN_LOGO_SCALE,
  MAX_LOGO_SCALE,
  normalizeLogoScale,
  ContactMessageRecord,
  subscribeToContactMessages,
  markContactMessageAsRead,
  deleteContactMessageFromFirestore,
  filterMenuItemsWithMutationGuards
} from '../services/firebaseService';
import { TricolorBands } from './TricolorBands';
import {
  compressImageFile,
  compressImageForFirestore,
  compressBrandImageForFirestore
} from '../utils/imageCompressor';

interface AdminDashboardProps {
  isOpen: boolean;
  onClose: () => void;
  orders?: any[];
  reservations?: any[];
  menuItems?: MenuItem[];
  onMenuItemsUpdated?: (items: MenuItem[], options?: { skipCloudBatch?: boolean }) => void;
  menuCategories?: MenuCategory[];
  onMenuCategoriesUpdated?: (categories: MenuCategory[], options?: { skipCloudSync?: boolean }) => void;
  socialPosts?: SocialPost[];
  onSocialPostsUpdated?: (posts: SocialPost[]) => void;
  siteInfo?: SiteInfo;
  onSiteInfoUpdated?: (info: SiteInfo, options?: { skipCloudSync?: boolean }) => void;
  onUpdateOrderStatus?: (orderId: string, status: any) => void;
  onUpdateReservationStatus?: (resId: string, status: any) => void;
  onRefreshOrders?: () => Promise<void> | void;
  customLogoUrl?: string | null;
  customLogoScale?: number;
  customMobileLogoScale?: number;
  customEmblemUrl?: string | null;
  isEmblemEnabled?: boolean;
  onOpenLogoModal?: (initialTab?: 'logo' | 'emblem') => void;
  onEmblemUpdated?: (newEmblemUrl: string | null, enabled?: boolean, options?: { skipCloudSync?: boolean }) => void;
  onLogoUpdated?: (newLogoUrl: string | null, options?: { skipCloudSync?: boolean }) => void;
  onLogoScaleUpdated?: (newScale: number, options?: { skipCloudSync?: boolean }) => void;
  onMobileLogoScaleUpdated?: (newScale: number, options?: { skipCloudSync?: boolean }) => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  isOpen,
  onClose,
  onRefreshOrders,
  menuItems,
  onMenuItemsUpdated,
  menuCategories,
  onMenuCategoriesUpdated,
  socialPosts,
  onSocialPostsUpdated,
  siteInfo,
  onSiteInfoUpdated,
  customLogoUrl,
  customLogoScale = DEFAULT_LOGO_SCALE,
  customMobileLogoScale,
  customEmblemUrl,
  isEmblemEnabled = true,
  onOpenLogoModal,
  onEmblemUpdated,
  onLogoUpdated,
  onLogoScaleUpdated,
  onMobileLogoScaleUpdated
}) => {
  const [activeTab, setActiveTab] = useState<'menu' | 'gallery' | 'messages' | 'messageCenter' | 'branding' | 'siteInfo' | 'security'>('menu');
  const [isManualSyncing, setIsManualSyncing] = useState(false);
  const [, setLastSyncTime] = useState<string>('Agora');

  // Global Floating Toast Indicator for Firestore Save Operations
  const [adminToast, setAdminToast] = useState<{
    status: 'saving' | 'success' | 'error';
    title: string;
    message: string;
  } | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearToastTimer = () => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
  };

  const showSavingToast = (message: string) => {
    clearToastTimer();
    setAdminToast({
      status: 'saving',
      title: 'Salvando no Firestore...',
      message
    });
  };

  const showToastSuccess = (message: string, title = 'Salvo no Firestore') => {
    clearToastTimer();
    setAdminToast({
      status: 'success',
      title,
      message
    });
    toastTimerRef.current = setTimeout(() => {
      setAdminToast(null);
    }, 4500);
  };

  const showToastError = (message: string, title = 'Erro ao salvar no Firestore') => {
    clearToastTimer();
    setAdminToast({
      status: 'error',
      title,
      message
    });
    toastTimerRef.current = setTimeout(() => {
      setAdminToast(null);
    }, 6500);
  };

  const [cloudSyncStatus, setCloudSyncStatus] = useState<CloudSyncStatus>(() => getLastCloudSyncStatus());
  const [pendingCloudCount, setPendingCloudCount] = useState<number>(() => getPendingMenuCloudSyncCount());

  useEffect(() => {
    const unsub = subscribeToCloudSyncStatus((status) => {
      setCloudSyncStatus(status);
      setPendingCloudCount(getPendingMenuCloudSyncCount());
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    setPendingCloudCount(getPendingMenuCloudSyncCount());
    if (getPendingMenuCloudSyncCount() > 0) {
      void reconcilePendingMenuCloudSync().then(() => {
        setPendingCloudCount(getPendingMenuCloudSyncCount());
      });
    } else {
      void syncLatestFirestoreMenuToServer();
    }
  }, [isOpen]);

  const showFirestoreOutcomeToast = (successMessage: string, fallbackWarningPrefix: string): boolean => {
    const sync = getLastCloudSyncStatus();
    setCloudSyncStatus(sync);
    setPendingCloudCount(getPendingMenuCloudSyncCount());
    if (sync.firestoreSaved) {
      showToastSuccess(successMessage);
      return true;
    }
    if (sync.quotaExceeded) {
      showToastError(
        `${fallbackWarningPrefix} Cota diária gratuita do Cloud Firestore atingida hoje. Itens salvos apenas localmente precisam ser sincronizados com a nuvem após a liberação da cota para aparecerem depois do deploy.`,
        'Cota do Firestore Atingida'
      );
      return false;
    }
    if (sync.serverSaved) {
      showToastError(
        `${fallbackWarningPrefix} Salvo apenas no servidor local (falha ao enviar ao Cloud Firestore${sync.errorMessage ? `: ${sync.errorMessage}` : ''}). Use "Sincronizar" antes do deploy.`,
        'Pendente de Sincronização na Nuvem'
      );
      return false;
    }
    showToastError(
      `${fallbackWarningPrefix} O servidor não confirmou o salvamento${sync.errorMessage ? ` (${sync.errorMessage})` : ''}.`,
      'Aviso de sincronização'
    );
    return false;
  };

  useEffect(() => {
    return () => clearToastTimer();
  }, []);

  // Contact messages from Fale Conosco (only subscribe while Admin panel is open)
  const [contactMessages, setContactMessages] = useState<ContactMessageRecord[]>([]);
  const [messagesSearch, setMessagesSearch] = useState('');
  const [messageToDelete, setMessageToDelete] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const unsub = subscribeToContactMessages((msgs) => {
      setContactMessages(msgs);
    });
    return () => unsub();
  }, [isOpen]);

  // ==========================================
  // MENU ITEMS STATE & CONTROLS
  // ==========================================
  const [currentMenuItems, setCurrentMenuItems] = useState<MenuItem[]>(() => {
    if (Array.isArray(menuItems)) return filterMenuItemsWithMutationGuards(normalizeMenuItems(menuItems));
    try {
      const saved = localStorage.getItem('deolinda_custom_menu_items');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return filterMenuItemsWithMutationGuards(normalizeMenuItems(parsed));
      }
    } catch {}
    return filterMenuItemsWithMutationGuards(MENU_ITEMS);
  });

  useEffect(() => {
    if (Array.isArray(menuItems)) {
      setCurrentMenuItems(filterMenuItemsWithMutationGuards(normalizeMenuItems(menuItems)));
    }
  }, [menuItems]);

  const [isMaximized, setIsMaximized] = useState(true);

  useEffect(() => {
    if (isOpen) {
      setIsMaximized(true);
    }
  }, [isOpen]);
  const [menuSearch, setMenuSearch] = useState('');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<CategoryType | 'all'>('all');
  const [menuNotice, setMenuNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // ==========================================
  // MENU CATEGORIES (BOTÕES DO CARDÁPIO) STATE
  // ==========================================
  const [currentCategories, setCurrentCategories] = useState<MenuCategory[]>(() => {
    if (menuCategories && menuCategories.length > 0) return ensureAdditionalDrinkCategories(menuCategories);
    try {
      const saved = localStorage.getItem('deolinda_custom_menu_categories');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return ensureAdditionalDrinkCategories(parsed);
      }
    } catch {}
    return DEFAULT_MENU_CATEGORIES;
  });

  useEffect(() => {
    if (menuCategories && menuCategories.length > 0) {
      setCurrentCategories(ensureAdditionalDrinkCategories(menuCategories));
    }
  }, [menuCategories]);

  // Category Modal State
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<MenuCategory | null>(null);
  const [categoryFormData, setCategoryFormData] = useState({
    label: '',
    icon: '🍕',
    id: ''
  });
  const [categoryFormError, setCategoryFormError] = useState<string | null>(null);
  const [confirmDeleteCatId, setConfirmDeleteCatId] = useState<string | null>(null);
  const [isSavingCategory, setIsSavingCategory] = useState(false);
  const [isConfirmingRestoreDefaultCats, setIsConfirmingRestoreDefaultCats] = useState(false);

  // Helper for real currency formatting (R$ 00,00)
  const formatPriceInput = (rawValue: string | number): string => {
    const digits = String(rawValue).replace(/\D/g, '');
    if (!digits) return 'R$ 0,00';
    const cents = parseInt(digits, 10);
    const value = cents / 100;
    return value.toLocaleString('pt-BR', {
      style: 'currency',
      currency: 'BRL',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  };

  const parsePriceNumber = (formattedValue: string): number => {
    const digits = formattedValue.replace(/\D/g, '');
    if (!digits) return 0;
    return parseInt(digits, 10) / 100;
  };

  const getCategoryNameInPortuguese = (category: string) => {
    const normalizedId = normalizeMenuItemCategory(category);
    const found = currentCategories.find(c => c.id === normalizedId || c.id === category);
    if (found) return found.label;
    switch (normalizedId) {
      case 'entrada':
        return 'Entradas';
      case 'pizzas_napoletanas':
      case 'napolitane_moderne':
      case 'tradizionali':
      case 'speciali':
        return 'Pizzas Napoletanas';
      case 'dolci':
        return 'Sobremesas';
      case 'bevande':
        return 'Bebidas';
      default:
        return category;
    }
  };

  const handleOpenAddCategory = () => {
    setEditingCategory(null);
    setCategoryFormData({ label: '', icon: '🍕', id: '' });
    setCategoryFormError(null);
    setConfirmDeleteCatId(null);
  };

  const handleOpenEditCategory = (cat: MenuCategory) => {
    setEditingCategory(cat);
    setCategoryFormData({
      label: cat.label,
      icon: cat.icon || '🍕',
      id: cat.id
    });
    setCategoryFormError(null);
    setConfirmDeleteCatId(null);
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setCategoryFormError(null);

    const trimmedLabel = categoryFormData.label.trim();
    if (!trimmedLabel) {
      setCategoryFormError('Por favor, informe o nome do botão/categoria.');
      return;
    }

    // Generate or sanitize ID
    let slug = categoryFormData.id.trim()
      ? categoryFormData.id.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '-')
      : trimmedLabel.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, '-').replace(/-+/g, '-');

    if (!slug) {
      slug = `cat-${Date.now()}`;
    }

    // Check duplicate ID
    const duplicate = currentCategories.find(c => c.id === slug && (!editingCategory || editingCategory.id !== slug));
    if (duplicate) {
      setCategoryFormError(`Já existe um botão com o identificador "${slug}". Escolha outro nome ou ID.`);
      return;
    }

    setIsSavingCategory(true);
    showSavingToast(`Enviando categoria "${trimmedLabel}" para o Firestore...`);
    try {
      const newCategory: MenuCategory = {
        id: slug,
        label: trimmedLabel,
        icon: categoryFormData.icon.trim() || '🍕'
      };

      let updatedCategories: MenuCategory[];
      if (editingCategory) {
        updatedCategories = currentCategories.map(c => c.id === editingCategory.id ? newCategory : c);

        // If the ID changed, also update items that had the old category ID
        if (editingCategory.id !== slug) {
          const updatedMenuItems = currentMenuItems.map(item => {
            if (item.category === editingCategory.id) {
              return { ...item, category: slug as any };
            }
            return item;
          });
          setCurrentMenuItems(updatedMenuItems);
          if (onMenuItemsUpdated) onMenuItemsUpdated(updatedMenuItems, { skipCloudBatch: true });
          await saveMenuItemsToFirestore(updatedMenuItems);
        }

        setMenuNotice({ type: 'success', text: `Botão "${trimmedLabel}" atualizado com sucesso!` });
      } else {
        updatedCategories = [...currentCategories, newCategory];
        setMenuNotice({ type: 'success', text: `Novo botão "${trimmedLabel}" adicionado ao cardápio!` });
      }

      setCurrentCategories(updatedCategories);
      if (onMenuCategoriesUpdated) {
        onMenuCategoriesUpdated(updatedCategories, { skipCloudSync: true });
      }
      await saveMenuCategoriesToFirestore(updatedCategories);
      showFirestoreOutcomeToast(
        `Categoria "${trimmedLabel}" enviada com sucesso ao Firestore!`,
        `Categoria "${trimmedLabel}" salva localmente.`
      );

      // Reset form
      setEditingCategory(null);
      setCategoryFormData({ label: '', icon: '🍕', id: '' });
      setTimeout(() => setMenuNotice(null), 5000);
    } catch (err: any) {
      console.error('Erro ao salvar categoria:', err);
      const errMsg = err?.message || 'Erro ao salvar o botão. Tente novamente.';
      setCategoryFormError(errMsg);
      showToastError(errMsg);
    } finally {
      setIsSavingCategory(false);
    }
  };

  const handleDeleteCategory = async (catId: string, catLabel: string) => {
    setIsSavingCategory(true);
    showSavingToast(`Removendo categoria "${catLabel}" no Firestore...`);
    try {
      const updated = currentCategories.filter(c => c.id !== catId);
      setCurrentCategories(updated);
      if (onMenuCategoriesUpdated) {
        onMenuCategoriesUpdated(updated, { skipCloudSync: true });
      }
      await saveMenuCategoriesToFirestore(updated);
      showFirestoreOutcomeToast(
        `Categoria "${catLabel}" removida com sucesso do Firestore!`,
        `Categoria "${catLabel}" removida localmente.`
      );
      setConfirmDeleteCatId(null);
      if (editingCategory?.id === catId) {
        setEditingCategory(null);
        setCategoryFormData({ label: '', icon: '🍕', id: '' });
      }
      setMenuNotice({ type: 'success', text: `Botão "${catLabel}" removido do cardápio com sucesso!` });
      setTimeout(() => setMenuNotice(null), 5000);
    } catch (err: any) {
      console.error('Erro ao excluir categoria:', err);
      const errMsg = err?.message || 'Erro ao excluir o botão. Tente novamente.';
      setCategoryFormError(errMsg);
      showToastError(errMsg);
    } finally {
      setIsSavingCategory(false);
    }
  };

  const handleMoveCategory = async (index: number, direction: 'up' | 'down') => {
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === currentCategories.length - 1) return;

    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    const reordered = [...currentCategories];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIndex, 0, moved);

    setCurrentCategories(reordered);
    if (onMenuCategoriesUpdated) {
      onMenuCategoriesUpdated(reordered, { skipCloudSync: true });
    }
    showSavingToast('Salvando nova ordem das categorias no Firestore...');
    try {
      await saveMenuCategoriesToFirestore(reordered);
      showFirestoreOutcomeToast(
        'Ordem das categorias salva com sucesso no Firestore!',
        'Ordem salva localmente.'
      );
    } catch (err: any) {
      showToastError(err?.message || 'Erro ao salvar ordem das categorias.');
    }
  };

  const handleRestoreDefaultCategories = async () => {
    setIsSavingCategory(true);
    showSavingToast('Restaurando categorias padrão no Firestore...');
    try {
      setCurrentCategories(DEFAULT_MENU_CATEGORIES);
      if (onMenuCategoriesUpdated) {
        onMenuCategoriesUpdated(DEFAULT_MENU_CATEGORIES, { skipCloudSync: true });
      }
      await saveMenuCategoriesToFirestore(DEFAULT_MENU_CATEGORIES);
      showFirestoreOutcomeToast(
        'Categorias padrão restauradas e enviadas ao Firestore!',
        'Categorias restauradas localmente.'
      );
      setIsConfirmingRestoreDefaultCats(false);
      setEditingCategory(null);
      setCategoryFormData({ label: '', icon: '🍕', id: '' });
      setMenuNotice({ type: 'success', text: 'Botões de categoria restaurados para o padrão original!' });
      setTimeout(() => setMenuNotice(null), 5000);
    } catch (err: any) {
      console.error('Erro ao restaurar categorias padrão:', err);
      showToastError(err?.message || 'Erro ao restaurar categorias padrão.');
    } finally {
      setIsSavingCategory(false);
    }
  };

  // Item Editor Modal State
  const [isItemModalOpen, setIsItemModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [itemFormError, setItemFormError] = useState<string | null>(null);
  const [itemToDelete, setItemToDelete] = useState<{ id: string; name: string } | null>(null);
  const [confirmDeleteMenuId, setConfirmDeleteMenuId] = useState<string | null>(null);
  const [isDeletingItem, setIsDeletingItem] = useState(false);
  const [isSavingItem, setIsSavingItem] = useState(false);
  const [isProcessingItemImage, setIsProcessingItemImage] = useState(false);
  const [isConfirmingRestoreLogo, setIsConfirmingRestoreLogo] = useState(false);
  const [isConfirmingRestoreDefaultMenu, setIsConfirmingRestoreDefaultMenu] = useState(false);

  const [itemFormData, setItemFormData] = useState({
    name: '',
    italianName: '',
    category: 'pizzas_napoletanas' as CategoryType,
    price: 'R$ 0,00',
    description: '',
    ingredientsStr: '',
    pairing: '',
    image: '',
    isAvailable: true
  });
  const itemImageInputRef = useRef<HTMLInputElement>(null);

  // Quick Photo Suggestions
  const quickPhotoPresets = [
    { label: 'Pizza Margherita', url: 'https://images.unsplash.com/photo-1604382355076-af4b0eb60143?auto=format&fit=crop&w=800&q=80' },
    { label: 'Pizza Especial', url: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=800&q=80' },
    { label: 'Burrata / Entrada', url: 'https://images.unsplash.com/photo-1592417817098-8f3d69102353?auto=format&fit=crop&w=800&q=80' },
    { label: 'Sobremesa / Dolci', url: 'https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?auto=format&fit=crop&w=800&q=80' },
    { label: 'Vinho Italiano', url: 'https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?auto=format&fit=crop&w=800&q=80' }
  ];

  const handleRestoreDefaultMenu = async () => {
    setIsSavingItem(true);
    showSavingToast('Restaurando cardápio padrão no Firestore...');
    try {
      setCurrentMenuItems(MENU_ITEMS);
      if (onMenuItemsUpdated) {
        onMenuItemsUpdated(MENU_ITEMS, { skipCloudBatch: true });
      }
      await saveMenuItemsToFirestore(MENU_ITEMS);
      showFirestoreOutcomeToast(
        'Cardápio padrão restaurado e enviado com sucesso ao Firestore!',
        'Cardápio restaurado localmente.'
      );
      setIsConfirmingRestoreDefaultMenu(false);
      setEditingItem(null);
      setMenuNotice({ type: 'success', text: 'Cardápio restaurado com sucesso para os pratos cadastrados da casa!' });
      setTimeout(() => setMenuNotice(null), 5000);
    } catch (err: any) {
      console.error('Erro ao restaurar cardápio padrão:', err);
      const errMsg = err?.message || 'Erro ao restaurar o cardápio padrão.';
      setMenuNotice({ type: 'error', text: errMsg });
      showToastError(errMsg);
    } finally {
      setIsSavingItem(false);
    }
  };

  const openAddItemModal = () => {
    setEditingItem(null);
    setItemFormError(null);
    const defaultCat =
      selectedCategoryFilter !== 'all'
        ? selectedCategoryFilter
        : (currentCategories.find(c => c.id === 'pizzas_napoletanas')?.id || currentCategories[0]?.id || 'pizzas_napoletanas');
    setItemFormData({
      name: '',
      italianName: '',
      category: defaultCat as CategoryType,
      price: 'R$ 0,00',
      description: '',
      ingredientsStr: '',
      pairing: '',
      image: 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=800&q=80',
      isAvailable: true
    });
    setIsItemModalOpen(true);
  };

  const openEditItemModal = (item: MenuItem) => {
    setEditingItem(item);
    setItemFormError(null);
    setItemFormData({
      name: item.name,
      italianName: item.italianName || '',
      category: item.category,
      price: formatPriceInput(Math.round(item.price * 100).toString()),
      description: item.description,
      ingredientsStr: item.ingredients.join(', '),
      pairing: item.pairing || '',
      image: item.image,
      isAvailable: item.isAvailable !== false
    });
    setIsItemModalOpen(true);
  };

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    setItemFormError(null);
    if (!itemFormData.name.trim()) {
      setItemFormError('Por favor, informe o nome do prato.');
      return;
    }

    const parsedPrice = parsePriceNumber(itemFormData.price);
    if (parsedPrice <= 0 || parsedPrice > 10000) {
      setItemFormError('Por favor, informe um valor de preço válido entre R$ 0,01 e R$ 10.000,00.');
      return;
    }

    const ingredientsList = itemFormData.ingredientsStr
      .split(',')
      .map(s => s.trim())
      .filter(Boolean);

    setIsSavingItem(true);
    showSavingToast(`Enviando "${itemFormData.name.trim()}" para o Firestore...`);
    try {
      let finalImage = itemFormData.image.trim() || 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=800&q=80';
      if (finalImage.startsWith('data:image/')) {
        finalImage = await compressImageForFirestore(finalImage, 420000);
      }

      const savedItem: MenuItem = {
        id: editingItem ? editingItem.id : `item-${Date.now()}`,
        name: itemFormData.name.trim(),
        italianName: itemFormData.italianName.trim() || undefined,
        category: itemFormData.category,
        price: parsedPrice,
        description: itemFormData.description.trim() || 'Prato artesanal preparado com ingredientes frescos e selecionados.',
        ingredients: ingredientsList.length > 0 ? ingredientsList : ['Ingredientes frescos da casa'],
        pairing: itemFormData.pairing.trim() || undefined,
        image: finalImage,
        tags: editingItem?.tags || [],
        isAvailable: itemFormData.isAvailable,
        isPopular: editingItem?.isPopular || false,
        pointsEarned: editingItem?.pointsEarned || Math.round(parsedPrice),
        pointsToRedeem: editingItem?.pointsToRedeem || Math.round(parsedPrice * 6),
        pointsBonusTag: editingItem?.pointsBonusTag || undefined
      };

      const persistedItem = await saveSingleMenuItemToFirestore(savedItem);
      const syncStatus = getLastCloudSyncStatus();
      setCloudSyncStatus(syncStatus);
      setPendingCloudCount(getPendingMenuCloudSyncCount());

      let updatedList: MenuItem[];
      if (editingItem) {
        updatedList = currentMenuItems.map(it => it.id === editingItem.id ? persistedItem : it);
        setMenuNotice(
          syncStatus.firestoreSaved
            ? {
                type: 'success',
                text: `Item "${persistedItem.name}" atualizado e salvo no Cloud Firestore com sucesso!`
              }
            : {
                type: 'error',
                text: `Atenção: "${persistedItem.name}" foi salvo apenas localmente${syncStatus.quotaExceeded ? ' porque a cota diária do Firestore foi atingida' : ' por falha de conexão com o Firestore'}. Clique em "Sincronizar" antes de fazer um novo deploy.`
              }
        );
      } else {
        updatedList = [persistedItem, ...currentMenuItems];
        setMenuNotice(
          syncStatus.firestoreSaved
            ? {
                type: 'success',
                text: `Novo item "${persistedItem.name}" cadastrado e salvo no Cloud Firestore com sucesso!`
              }
            : {
                type: 'error',
                text: `Atenção: "${persistedItem.name}" foi cadastrado apenas localmente${syncStatus.quotaExceeded ? ' porque a cota diária do Firestore foi atingida' : ' por falha de conexão com o Firestore'}. Clique em "Sincronizar" antes de fazer um novo deploy.`
              }
        );
      }

      showFirestoreOutcomeToast(
        `Prato "${persistedItem.name}" enviado e salvo com sucesso no Firestore!`,
        `Prato "${persistedItem.name}" salvo localmente.`
      );

      setCurrentMenuItems(updatedList);
      if (onMenuItemsUpdated) {
        onMenuItemsUpdated(updatedList, { skipCloudBatch: true });
      }

      setIsItemModalOpen(false);
      setEditingItem(null);
      setTimeout(() => setMenuNotice(null), syncStatus.firestoreSaved ? 5000 : 12000);
    } catch (err: any) {
      console.error('Erro ao salvar item do cardápio:', err);
      const errMsg = err?.message || 'Erro ao salvar item no banco de dados. Tente novamente.';
      setItemFormError(errMsg);
      showToastError(errMsg);
    } finally {
      setIsSavingItem(false);
    }
  };

  const executeDeleteItem = async (id: string, name: string) => {
    setIsDeletingItem(true);
    showSavingToast(`Excluindo "${name}" do Firestore...`);
    try {
      await deleteSingleMenuItemFromFirestore(id);
      const syncStatus = getLastCloudSyncStatus();
      setCloudSyncStatus(syncStatus);
      setPendingCloudCount(getPendingMenuCloudSyncCount());

      const updatedList = currentMenuItems.filter(it => it.id !== id);
      setCurrentMenuItems(updatedList);
      if (onMenuItemsUpdated) {
        onMenuItemsUpdated(updatedList, { skipCloudBatch: true });
      }

      setItemToDelete(null);
      setConfirmDeleteMenuId(null);
      setMenuNotice(
        syncStatus.firestoreSaved
          ? { type: 'success', text: `Item "${name}" foi excluído com sucesso do cardápio e do Firestore!` }
          : { type: 'error', text: `Item "${name}" excluído localmente, mas pendente de remoção no Firestore.` }
      );
      showFirestoreOutcomeToast(
        `Item "${name}" excluído com sucesso do Firestore!`,
        `Item "${name}" excluído localmente.`
      );
      setTimeout(() => setMenuNotice(null), 6000);
    } catch (err: any) {
      console.error('Erro ao excluir item do cardápio:', err);
      const errMsg = err?.message || `Erro ao excluir "${name}". Tente novamente.`;
      setMenuNotice({ type: 'error', text: errMsg });
      showToastError(errMsg);
      setItemToDelete(null);
    } finally {
      setIsDeletingItem(false);
    }
  };

  const handleToggleItemAvailability = async (id: string) => {
    const previousList = currentMenuItems;
    let targetItem: MenuItem | undefined;
    const updatedList = currentMenuItems.map(it => {
      if (it.id === id) {
        const nextState = it.isAvailable === false ? true : false;
        targetItem = { ...it, isAvailable: nextState };
        return targetItem;
      }
      return it;
    });
    setCurrentMenuItems(updatedList);
    if (onMenuItemsUpdated) {
      onMenuItemsUpdated(updatedList, { skipCloudBatch: true });
    }
    if (targetItem) {
      showSavingToast(`Atualizando "${targetItem.name}" no Firestore...`);
      try {
        await saveSingleMenuItemToFirestore(targetItem);
        showFirestoreOutcomeToast(
          `"${targetItem.name}" marcado como ${targetItem.isAvailable ? 'disponível' : 'pausado'} no Firestore!`,
          `Disponibilidade de "${targetItem.name}" salva localmente.`
        );
      } catch (err: any) {
        setCurrentMenuItems(previousList);
        if (onMenuItemsUpdated) {
          onMenuItemsUpdated(previousList, { skipCloudBatch: true });
        }
        const errMsg = err?.message || 'Erro ao atualizar disponibilidade no banco de dados.';
        setMenuNotice({ type: 'error', text: errMsg });
        showToastError(errMsg);
      }
    }
  };

  // Filtered menu items for admin view
  const filteredAdminItems = currentMenuItems.filter((item) => {
    const itemCat = String(item.category || '').trim().toLowerCase();
    const filterCat = String(selectedCategoryFilter).trim().toLowerCase();
    const matchCategory = selectedCategoryFilter === 'all' || itemCat === filterCat;
    const matchQuery = 
      item.name.toLowerCase().includes(menuSearch.toLowerCase()) ||
      (item.italianName && item.italianName.toLowerCase().includes(menuSearch.toLowerCase())) ||
      (item.description && item.description.toLowerCase().includes(menuSearch.toLowerCase())) ||
      (item.ingredients && item.ingredients.some(ing => ing.toLowerCase().includes(menuSearch.toLowerCase())));
    return matchCategory && matchQuery;
  });

  // ==========================================
  // FOTOS & MOMENTOS (GALLERY) STATE & CONTROLS
  // ==========================================
  const [currentSocialPosts, setCurrentSocialPosts] = useState<SocialPost[]>(() => {
    if (socialPosts && socialPosts.length > 0) return socialPosts;
    try {
      const saved = localStorage.getItem('deolinda_custom_social_posts') || localStorage.getItem('deolinda_custom_gallery_posts');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {}
    return SOCIAL_POSTS;
  });

  useEffect(() => {
    if (socialPosts && socialPosts.length > 0) {
      setCurrentSocialPosts(socialPosts);
    }
  }, [socialPosts]);

  const [gallerySearch, setGallerySearch] = useState('');
  const [isPostModalOpen, setIsPostModalOpen] = useState(false);
  const [editingPost, setEditingPost] = useState<SocialPost | null>(null);
  const [postFormError, setPostFormError] = useState<string | null>(null);
  const [postToDelete, setPostToDelete] = useState<{ id: string; caption: string } | null>(null);
  const [confirmDeletePostId, setConfirmDeletePostId] = useState<string | null>(null);
  const [isDeletingPost, setIsDeletingPost] = useState(false);
  const [isSavingPost, setIsSavingPost] = useState(false);
  const [isProcessingPostImage, setIsProcessingPostImage] = useState(false);
  const [galleryNotice, setGalleryNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [postFormData, setPostFormData] = useState({
    imageUrl: '',
    caption: '',
    author: '',
    tagsStr: '',
    timestamp: ''
  });
  const postImageInputRef = useRef<HTMLInputElement>(null);

  const openAddPostModal = () => {
    setEditingPost(null);
    setPostFormError(null);
    setPostFormData({
      imageUrl: '',
      caption: '',
      author: '',
      tagsStr: '',
      timestamp: ''
    });
    setIsPostModalOpen(true);
  };

  const openEditPostModal = (post: SocialPost) => {
    setEditingPost(post);
    setPostFormError(null);
    setPostFormData({
      imageUrl: post.imageUrl,
      caption: post.caption,
      author: post.author || '',
      tagsStr: (post.tags || []).join(', '),
      timestamp: post.timestamp || ''
    });
    setIsPostModalOpen(true);
  };

  const handleUploadPostImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (!file.type.startsWith('image/')) {
        setPostFormError('Selecione um arquivo de imagem válido (JPG, PNG, WebP).');
        return;
      }
      setIsProcessingPostImage(true);
      setPostFormError(null);
      try {
        // Compress client-side automatically to fit cleanly inside a Cloud Firestore document (< 420KB)
        // Keeping portable data:image/jpeg;base64 guarantees visibility across ALL devices & browsers
        const portableDataUrl = await compressImageForFirestore(file, 420000);
        setPostFormData(prev => ({
          ...prev,
          imageUrl: portableDataUrl,
          caption: prev.caption ? prev.caption : 'Momento especial na Deolinda Pizzaria Napoletana 🍕❤️'
        }));
      } catch (err) {
        console.warn('Erro ao processar imagem:', err);
        setPostFormError('Não foi possível processar o arquivo. Tente outro arquivo ou cole um link.');
      } finally {
        setIsProcessingPostImage(false);
        if (e.target) e.target.value = '';
      }
    }
  };

  const handleSavePost = async (e: React.FormEvent) => {
    e.preventDefault();
    setPostFormError(null);

    const rawUrl = postFormData.imageUrl.trim();
    if (!rawUrl) {
      setPostFormError('Por favor, selecione um arquivo de foto ou informe o link da imagem.');
      return;
    }

    // Check if user pasted a social network webpage URL (e.g. facebook.com/share... or instagram.com/...)
    const isSocialPage = (rawUrl.includes('facebook.com') || rawUrl.includes('instagram.com')) &&
      !/\.(jpg|jpeg|png|webp|avif)(\?.*)?$/i.test(rawUrl) &&
      !rawUrl.includes('fbcdn.net') &&
      !rawUrl.includes('cdninstagram.com');

    if (isSocialPage) {
      setPostFormError('O link informado é de uma página do Facebook/Instagram e não uma imagem direta. Para fotos das redes sociais, clique no botão "Arquivo" para enviar o arquivo da foto salvo no seu celular/computador.');
      return;
    }

    setIsSavingPost(true);
    showSavingToast('Enviando foto e legenda para o Firestore...');
    try {
      let finalImageUrl = rawUrl;
      // Ensure any base64 data URL fits comfortably inside a Cloud Firestore document (< 420KB)
      if (finalImageUrl.startsWith('data:image/')) {
        finalImageUrl = await compressImageForFirestore(finalImageUrl, 420000);
      }

      const parsedTags = postFormData.tagsStr
        .split(/[\s,]+/)
        .map(t => t.trim())
        .filter(Boolean)
        .map(t => t.startsWith('#') ? t : `#${t}`);

      const savedPost: SocialPost = {
        id: editingPost ? editingPost.id : `post-${Date.now()}`,
        imageUrl: finalImageUrl,
        caption: postFormData.caption.trim() || 'Momento especial na Deolinda Pizzaria Napoletana 🍕❤️',
        author: postFormData.author.trim(),
        timestamp: postFormData.timestamp.trim(),
        tags: parsedTags,
        likes: editingPost?.likes ?? 100,
        isHotOutOfOven: false
      };

      let updatedPosts: SocialPost[];
      if (editingPost) {
        updatedPosts = currentSocialPosts.map(p => p.id === editingPost.id ? savedPost : p);
        setGalleryNotice({ type: 'success', text: 'Foto e informações atualizadas com sucesso no Firestore!' });
      } else {
        updatedPosts = [savedPost, ...currentSocialPosts];
        setGalleryNotice({ type: 'success', text: 'Nova foto cadastrada com sucesso na galeria e no Firestore!' });
      }

      // Synchronous persistence to backend and Cloud Firestore
      const cleanSavedPosts = await saveGalleryPostsToFirestore(updatedPosts);
      showFirestoreOutcomeToast(
        editingPost
          ? 'Foto e legenda atualizadas com sucesso no Firestore!'
          : 'Nova foto enviada e salva com sucesso no Firestore!',
        'Foto salva localmente.'
      );

      setCurrentSocialPosts(cleanSavedPosts);
      if (onSocialPostsUpdated) {
        onSocialPostsUpdated(cleanSavedPosts);
      }
      setIsPostModalOpen(false);
      setEditingPost(null);
      setIsSavingPost(false);
      setTimeout(() => setGalleryNotice(null), 5000);
    } catch (err: any) {
      console.error('Erro ao salvar foto na galeria:', err);
      const errMsg = err?.message || 'Erro ao salvar foto. Tente novamente.';
      setPostFormError(errMsg);
      showToastError(errMsg);
      setIsSavingPost(false);
    }
  };

  const executeDeletePost = async (id: string) => {
    setIsDeletingPost(true);
    showSavingToast('Removendo foto do Firestore...');
    try {
      const updated = currentSocialPosts.filter(p => p.id !== id);
      const cleanSavedPosts = await saveGalleryPostsToFirestore(updated);
      showFirestoreOutcomeToast(
        'Foto removida com sucesso do Firestore!',
        'Foto removida localmente.'
      );
      setCurrentSocialPosts(cleanSavedPosts);
      if (onSocialPostsUpdated) {
        onSocialPostsUpdated(cleanSavedPosts);
      }
      setPostToDelete(null);
      setConfirmDeletePostId(null);
      setGalleryNotice({ type: 'success', text: 'Foto removida com sucesso da galeria!' });
      setIsDeletingPost(false);
      setTimeout(() => setGalleryNotice(null), 5000);
    } catch (err: any) {
      console.error('Erro ao excluir foto:', err);
      const errMsg = err?.message || 'Erro ao remover foto. Tente novamente.';
      setGalleryNotice({ type: 'error', text: errMsg });
      showToastError(errMsg);
      setIsDeletingPost(false);
    }
  };

  const handleRestoreDefaultPosts = async () => {
    showSavingToast('Restaurando fotos padrão da galeria no Firestore...');
    try {
      setCurrentSocialPosts(SOCIAL_POSTS);
      if (onSocialPostsUpdated) {
        onSocialPostsUpdated(SOCIAL_POSTS);
      }
      await saveGalleryPostsToFirestore(SOCIAL_POSTS);
      showFirestoreOutcomeToast(
        'Galeria padrão restaurada e enviada ao Firestore!',
        'Galeria restaurada localmente.'
      );
      setGalleryNotice({ type: 'success', text: 'Galeria restaurada para as fotos padrão com sucesso!' });
      setTimeout(() => setGalleryNotice(null), 5000);
    } catch (err: any) {
      const errMsg = err?.message || 'Erro ao restaurar fotos padrão.';
      setGalleryNotice({ type: 'error', text: errMsg });
      showToastError(errMsg);
    }
  };

  const filteredGalleryPosts = currentSocialPosts.filter(post => {
    const q = gallerySearch.toLowerCase();
    return !gallerySearch ||
      post.caption.toLowerCase().includes(q) ||
      post.author.toLowerCase().includes(q) ||
      (post.tags && post.tags.some(t => t.toLowerCase().includes(q)));
  });

  // ==========================================
  // SITE INFORMATION STATE & CONTROLS
  // ==========================================
  const [currentSiteInfo, setCurrentSiteInfo] = useState<SiteInfo>(() => {
    if (siteInfo && typeof siteInfo === 'object') return siteInfo;
    try {
      const saved = localStorage.getItem('deolinda_custom_site_info');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') {
          return { ...DEFAULT_SITE_INFO, ...parsed };
        }
      }
    } catch {}
    return DEFAULT_SITE_INFO;
  });

  useEffect(() => {
    if (siteInfo && typeof siteInfo === 'object') {
      setCurrentSiteInfo(prev => ({ ...prev, ...siteInfo }));
    }
  }, [siteInfo]);

  const [siteInfoCategory, setSiteInfoCategory] = useState<'contact' | 'hero' | 'story' | 'hours' | 'environment'>('contact');
  const [siteInfoNotice, setSiteInfoNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [isSavingSiteInfo, setIsSavingSiteInfo] = useState(false);
  const [isProcessingStoryImage, setIsProcessingStoryImage] = useState(false);
  const [showStoryUrlInput, setShowStoryUrlInput] = useState(false);
  const [isConfirmingResetSiteInfo, setIsConfirmingResetSiteInfo] = useState(false);

  const handleUpdateSiteInfoField = (field: keyof SiteInfo, value: any) => {
    setCurrentSiteInfo(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleUpdateWeeklyHourField = (index: number, field: 'day' | 'hours', value: string) => {
    setCurrentSiteInfo(prev => {
      const list = getWeeklyHoursFromSiteInfo(prev).map((item, i) =>
        i === index ? { ...item, [field]: value } : item
      );
      const updated: SiteInfo = {
        ...prev,
        weeklyHours: list
      };
      if (field === 'hours') {
        const entryId = list[index]?.id;
        if (entryId === 'mon') updated.hoursMon = value;
        if (entryId === 'tue') updated.hoursTueThu = value;
        if (entryId === 'fri') updated.hoursFriSat = value;
        if (entryId === 'sun') updated.hoursSun = value;
      }
      return updated;
    });
  };

  const [isProcessingBgImage, setIsProcessingBgImage] = useState(false);
  const [bgUrlInput, setBgUrlInput] = useState('');
  const [dragBgActive, setDragBgActive] = useState(false);
  const bgFileInputRef = useRef<HTMLInputElement>(null);

  const activeBgPreviewUrl =
    currentSiteInfo.backgroundImageUrl !== undefined
      ? currentSiteInfo.backgroundImageUrl
      : DEFAULT_BACKGROUND_IMAGE_URL;
  const activeBgOpacity =
    typeof currentSiteInfo.backgroundOpacity === 'number' && Number.isFinite(currentSiteInfo.backgroundOpacity)
      ? Math.max(0, Math.min(100, Math.round(currentSiteInfo.backgroundOpacity)))
      : DEFAULT_BACKGROUND_OPACITY;

  const handleBackgroundFileSelect = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      showToastError('Selecione um arquivo de imagem válido (PNG, JPG, WebP ou GIF).');
      return;
    }
    setIsProcessingBgImage(true);
    try {
      const compressed = await compressImageForFirestore(file, 320000);
      if (compressed) {
        const nextOpacity = activeBgOpacity === 0 ? DEFAULT_BACKGROUND_OPACITY : activeBgOpacity;
        setCurrentSiteInfo(prev => ({
          ...prev,
          backgroundImageUrl: compressed,
          backgroundOpacity: nextOpacity
        }));
        setBgUrlInput('');
        showToastSuccess('Foto carregada! Clique em "Salvar Fundo e Transparência" para aplicar no site.');
      }
    } catch {
      showToastError('Erro ao processar a imagem de fundo selecionada.');
    } finally {
      setIsProcessingBgImage(false);
    }
  };

  const handleSaveSiteInfo = async () => {
    setIsSavingSiteInfo(true);
    showSavingToast('Enviando informações do site para o Firestore...');
    try {
      const infoToSave = { ...currentSiteInfo };
      if (infoToSave.storyImageUrl && infoToSave.storyImageUrl.startsWith('data:image/')) {
        infoToSave.storyImageUrl = await compressImageForFirestore(infoToSave.storyImageUrl, 280000);
      }
      if (infoToSave.backgroundImageUrl && infoToSave.backgroundImageUrl.startsWith('data:image/')) {
        infoToSave.backgroundImageUrl = await compressImageForFirestore(infoToSave.backgroundImageUrl, 320000);
      }
      setCurrentSiteInfo(infoToSave);
      if (onSiteInfoUpdated) {
        onSiteInfoUpdated(infoToSave, { skipCloudSync: true });
      }
      await saveSiteInfoToFirestore(infoToSave);
      showFirestoreOutcomeToast(
        'Informações e fotos do site enviadas com sucesso ao Firestore!',
        'Informações salvas localmente.'
      );
      setSiteInfoNotice({
        type: 'success',
        text: 'Todas as informações e fotos do site foram enviadas e salvas com sucesso no Firestore!'
      });
      setTimeout(() => setSiteInfoNotice(null), 5000);
    } catch (err: any) {
      console.error('Erro ao salvar informações do site:', err);
      const errMsg = err?.message || 'Erro ao salvar informações. Tente novamente.';
      setSiteInfoNotice({
        type: 'error',
        text: errMsg
      });
      showToastError(errMsg);
    } finally {
      setIsSavingSiteInfo(false);
    }
  };

  const handleResetSiteInfoToDefault = async () => {
    setCurrentSiteInfo(DEFAULT_SITE_INFO);
    setIsConfirmingResetSiteInfo(false);
    setIsSavingSiteInfo(true);
    showSavingToast('Restaurando informações padrão do site no Firestore...');
    try {
      if (onSiteInfoUpdated) {
        onSiteInfoUpdated(DEFAULT_SITE_INFO, { skipCloudSync: true });
      }
      await saveSiteInfoToFirestore(DEFAULT_SITE_INFO);
      showFirestoreOutcomeToast(
        'Informações padrão do site enviadas com sucesso ao Firestore!',
        'Informações restauradas localmente.'
      );
      setSiteInfoNotice({
        type: 'success',
        text: 'Informações do site restauradas com sucesso para os valores padrão!'
      });
      setTimeout(() => setSiteInfoNotice(null), 5000);
    } catch (err: any) {
      const errMsg = err?.message || 'Erro ao restaurar padrões.';
      setSiteInfoNotice({
        type: 'error',
        text: errMsg
      });
      showToastError(errMsg);
    } finally {
      setIsSavingSiteInfo(false);
    }
  };

  // ==========================================
  // MESSAGE CENTER (WHATSAPP) STATE & HANDLERS
  // ==========================================
  const [messageCenterNotice, setMessageCenterNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [isSavingMessageCenter, setIsSavingMessageCenter] = useState(false);

  const reservationMsgValue =
    currentSiteInfo.reservationWhatsappMessage !== undefined
      ? currentSiteInfo.reservationWhatsappMessage
      : (DEFAULT_SITE_INFO.reservationWhatsappMessage || 'Quero reservar uma mesa.');

  const menuItemMsgValue =
    currentSiteInfo.menuItemWhatsappMessage !== undefined
      ? currentSiteInfo.menuItemWhatsappMessage
      : (DEFAULT_SITE_INFO.menuItemWhatsappMessage || 'Olá Deolinda Pizzaria! Gostaria de pedir: *{item}* ({preco}).');

  const handleInsertMenuPlaceholder = (token: '{item}' | '{preco}') => {
    const base = menuItemMsgValue;
    const spacer = base && !base.endsWith(' ') && !base.endsWith('\n') ? ' ' : '';
    handleUpdateSiteInfoField('menuItemWhatsappMessage', `${base}${spacer}${token}`);
  };

  const buildPreviewMenuItemMessage = (template: string) => {
    const normalized = (template || '').trim() || DEFAULT_SITE_INFO.menuItemWhatsappMessage || '';
    return normalized
      .replace(/\{item\}|\{produto\}/gi, 'Margherita Napoletana')
      .replace(/\{preco\}|\{preço\}|\{valor\}/gi, 'R$ 68,00');
  };

  const handleSaveMessageCenter = async () => {
    setIsSavingMessageCenter(true);
    showSavingToast('Salvando mensagens do WhatsApp no Firestore...');
    try {
      const nextReservationMsg =
        (currentSiteInfo.reservationWhatsappMessage ?? DEFAULT_SITE_INFO.reservationWhatsappMessage ?? '').trim() ||
        DEFAULT_SITE_INFO.reservationWhatsappMessage ||
        'Quero reservar uma mesa.';
      const nextMenuItemMsg =
        (currentSiteInfo.menuItemWhatsappMessage ?? DEFAULT_SITE_INFO.menuItemWhatsappMessage ?? '').trim() ||
        DEFAULT_SITE_INFO.menuItemWhatsappMessage ||
        'Olá Deolinda Pizzaria! Gostaria de pedir: *{item}* ({preco}).';
      const nextGeneralMsg =
        (currentSiteInfo.whatsappMessage ?? DEFAULT_SITE_INFO.whatsappMessage ?? '').trim() ||
        DEFAULT_SITE_INFO.whatsappMessage ||
        '';
      const nextWhatsappNumber =
        (currentSiteInfo.whatsappNumber ?? DEFAULT_SITE_INFO.whatsappNumber ?? '').trim() ||
        DEFAULT_SITE_INFO.whatsappNumber;

      const infoToSave: SiteInfo = {
        ...currentSiteInfo,
        whatsappNumber: nextWhatsappNumber,
        whatsappMessage: nextGeneralMsg,
        reservationWhatsappMessage: nextReservationMsg,
        menuItemWhatsappMessage: nextMenuItemMsg
      };

      setCurrentSiteInfo(infoToSave);
      if (onSiteInfoUpdated) {
        onSiteInfoUpdated(infoToSave, { skipCloudSync: true });
      }
      await saveSiteInfoToFirestore(infoToSave);
      showFirestoreOutcomeToast(
        'Mensagens da Central de Mensagens salvas no Firestore!',
        'Mensagens salvas localmente.'
      );
      setMessageCenterNotice({
        type: 'success',
        text: 'Mensagens de Reservas e dos Itens do Cardápio atualizadas com sucesso!'
      });
      setTimeout(() => setMessageCenterNotice(null), 5000);
    } catch (err: any) {
      const errMsg = err?.message || 'Erro ao salvar mensagens. Tente novamente.';
      setMessageCenterNotice({
        type: 'error',
        text: errMsg
      });
      showToastError(errMsg);
    } finally {
      setIsSavingMessageCenter(false);
    }
  };

  const handleResetMessageCenterToDefault = async () => {
    setIsSavingMessageCenter(true);
    showSavingToast('Restaurando mensagens padrão no Firestore...');
    try {
      const infoToSave: SiteInfo = {
        ...currentSiteInfo,
        reservationWhatsappMessage: DEFAULT_SITE_INFO.reservationWhatsappMessage,
        menuItemWhatsappMessage: DEFAULT_SITE_INFO.menuItemWhatsappMessage,
        whatsappMessage: DEFAULT_SITE_INFO.whatsappMessage
      };
      setCurrentSiteInfo(infoToSave);
      if (onSiteInfoUpdated) {
        onSiteInfoUpdated(infoToSave, { skipCloudSync: true });
      }
      await saveSiteInfoToFirestore(infoToSave);
      showFirestoreOutcomeToast(
        'Mensagens restauradas para o padrão no Firestore!',
        'Mensagens restauradas localmente.'
      );
      setMessageCenterNotice({
        type: 'success',
        text: 'Mensagens restauradas para os textos padrão da pizzaria!'
      });
      setTimeout(() => setMessageCenterNotice(null), 5000);
    } catch (err: any) {
      const errMsg = err?.message || 'Erro ao restaurar mensagens padrão.';
      setMessageCenterNotice({
        type: 'error',
        text: errMsg
      });
      showToastError(errMsg);
    } finally {
      setIsSavingMessageCenter(false);
    }
  };

  // ==========================================
  // BRANDING EMBLEM TOOL STATE
  // ==========================================
  const [emblemPreview, setEmblemPreview] = useState<string | null>(customEmblemUrl || null);
  const [emblemBase64, setEmblemBase64] = useState<string | null>(null);
  const [emblemUrlInput, setEmblemUrlInput] = useState<string>('');
  const [emblemIsEnabled, setEmblemIsEnabled] = useState<boolean>(isEmblemEnabled !== false);
  const [isEmblemSaving, setIsEmblemSaving] = useState<boolean>(false);
  const [emblemNotice, setEmblemNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [dragEmblemActive, setDragEmblemActive] = useState<boolean>(false);
  const emblemFileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setEmblemPreview(customEmblemUrl || null);
    setEmblemIsEnabled(isEmblemEnabled !== false);
  }, [customEmblemUrl, isEmblemEnabled]);

  const handleSaveEmblemDirect = async () => {
    const finalUrl = emblemUrlInput.trim() || emblemBase64 || emblemPreview;
    if (!finalUrl) {
      setEmblemNotice({ type: 'error', text: 'Selecione ou informe uma imagem antes de salvar.' });
      return;
    }
    setIsEmblemSaving(true);
    setEmblemNotice(null);
    showSavingToast('Enviando imagem anexa para o Firestore...');
    try {
      await saveEmblemToFirestore(finalUrl, emblemIsEnabled);
      if (onEmblemUpdated) {
        onEmblemUpdated(finalUrl, emblemIsEnabled, { skipCloudSync: true });
      }
      showFirestoreOutcomeToast(
        'Imagem anexa enviada e salva com sucesso no Firestore!',
        'Imagem anexa salva localmente.'
      );
      setEmblemNotice({ type: 'success', text: 'Imagem anexa salva com sucesso no Firestore! Exibida ao lado do logo do cabeçalho e embaixo do logo na página principal.' });
      setTimeout(() => setEmblemNotice(null), 5000);
    } catch (err: any) {
      const errMsg = err?.message || 'Erro ao salvar imagem anexa no Firestore.';
      setEmblemNotice({ type: 'error', text: errMsg });
      showToastError(errMsg);
    } finally {
      setIsEmblemSaving(false);
    }
  };

  const handleRemoveEmblemDirect = async () => {
    setIsEmblemSaving(true);
    setEmblemNotice(null);
    showSavingToast('Removendo imagem anexa no Firestore...');
    try {
      await saveEmblemToFirestore(null, false);
      setEmblemPreview(null);
      setEmblemBase64(null);
      setEmblemUrlInput('');
      if (onEmblemUpdated) {
        onEmblemUpdated(null, false, { skipCloudSync: true });
      }
      showFirestoreOutcomeToast(
        'Imagem anexa removida com sucesso no Firestore!',
        'Imagem anexa removida localmente.'
      );
      setEmblemNotice({ type: 'success', text: 'Imagem anexa removida com sucesso de todas as páginas!' });
      setTimeout(() => setEmblemNotice(null), 5000);
    } catch (err: any) {
      const errMsg = err?.message || 'Erro ao remover imagem anexa.';
      setEmblemNotice({ type: 'error', text: errMsg });
      showToastError(errMsg);
    } finally {
      setIsEmblemSaving(false);
    }
  };

  const handleManualSync = async () => {
    setIsManualSyncing(true);
    showSavingToast('Sincronizando cardápio e pedidos com o Cloud Firestore...');
    try {
      const result = await reconcilePendingMenuCloudSync();
      setPendingCloudCount(getPendingMenuCloudSyncCount());
      if (onRefreshOrders) {
        await onRefreshOrders();
      }
      const now = new Date();
      setLastSyncTime(`${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}:${now.getSeconds().toString().padStart(2, '0')}`);

      if (result.quotaExceeded || result.failed > 0) {
        showToastError(
          result.quotaExceeded
            ? 'Cota diária gratuita do Cloud Firestore atingida hoje. Os itens pendentes serão sincronizados assim que a cota liberar.'
            : `${result.failed} item(ns) ainda não puderam ser enviados ao Cloud Firestore.`,
          'Sincronização Incompleta'
        );
      } else {
        showToastSuccess(
          result.syncedSaved > 0 || result.syncedDeleted > 0
            ? `Sincronização concluída! ${result.syncedSaved} item(ns) enviado(s) e ${result.syncedDeleted} remoção(ões) aplicada(s) no Cloud Firestore.`
            : 'Cardápio e servidor 100% sincronizados com o Cloud Firestore!'
        );
      }
    } catch (e: any) {
      console.warn(e);
      showToastError(e?.message || 'Não foi possível concluir a sincronização com o Firestore.');
    } finally {
      setTimeout(() => setIsManualSyncing(false), 500);
    }
  };

  // ==========================================
  // ADMIN PASSWORD & ACCESS CONTROL STATE
  // ==========================================
  const [currentPasswordInput, setCurrentPasswordInput] = useState('');
  const [newPasswordInput, setNewPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [passwordNotice, setPasswordNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [isSavingPassword, setIsSavingPassword] = useState(false);

  const handleSaveAdminPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordNotice(null);

    const newPwd = newPasswordInput.trim();
    const confirmPwd = confirmPasswordInput.trim();
    const currentPwd = currentPasswordInput.trim();

    if (!currentPwd) {
      setPasswordNotice({ type: 'error', text: 'Digite a senha atual para confirmar a alteração.' });
      return;
    }

    if (newPwd.length < 4) {
      setPasswordNotice({ type: 'error', text: 'A nova senha deve ter pelo menos 4 caracteres ou dígitos.' });
      return;
    }

    if (newPwd !== confirmPwd) {
      setPasswordNotice({ type: 'error', text: 'A confirmação de senha não confere com a nova senha digitada.' });
      return;
    }

    setIsSavingPassword(true);
    showSavingToast('Atualizando senha criptografada no servidor...');
    try {
      await changeAdminPassword(currentPwd, newPwd);
      showToastSuccess('Senha da Área ADM atualizada com sucesso!');
      setPasswordNotice({
        type: 'success',
        text: 'Senha da Área do Administrador atualizada e protegida com criptografia no servidor!'
      });
      setCurrentPasswordInput('');
      setNewPasswordInput('');
      setConfirmPasswordInput('');
      setTimeout(() => setPasswordNotice(null), 6000);
    } catch (err: any) {
      const errMsg = err?.message || 'Erro ao salvar nova senha. Tente novamente.';
      setPasswordNotice({ type: 'error', text: errMsg });
      showToastError(errMsg);
    } finally {
      setIsSavingPassword(false);
    }
  };

  if (!isOpen) return null;

  const formatBRL = (val: number) => {
    return val.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  };

  return (
    <div 
      className={`fixed inset-0 z-[60] overflow-hidden bg-black/80 backdrop-blur-md flex items-center justify-center transition-all duration-200 ${
        isMaximized ? 'p-0' : 'p-2 sm:p-6'
      }`}
    >
      {/* Floating Firestore Save Status Toast (Always visible above scroll/modals) */}
      {adminToast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-5 right-5 sm:top-5 sm:bottom-auto z-[10000] max-w-sm w-[calc(100%-2.5rem)] rounded-2xl p-4 shadow-2xl border backdrop-blur-md flex items-start gap-3 animate-in fade-in slide-in-from-top-2 duration-200 ${
            adminToast.status === 'saving'
              ? 'bg-[#181513]/95 border-[#E5A93C]/70 text-white'
              : adminToast.status === 'success'
              ? 'bg-emerald-950/95 border-emerald-400/70 text-white'
              : 'bg-rose-950/95 border-rose-400/70 text-white'
          }`}
        >
          <div className="mt-0.5 shrink-0">
            {adminToast.status === 'saving' ? (
              <RefreshCw className="w-5 h-5 text-[#E5A93C] animate-spin" />
            ) : adminToast.status === 'success' ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-400" />
            ) : (
              <AlertCircle className="w-5 h-5 text-rose-400" />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-extrabold uppercase tracking-wider text-white">
              {adminToast.title}
            </p>
            <p className="text-xs text-white/85 mt-0.5 leading-relaxed">
              {adminToast.message}
            </p>
          </div>
          {adminToast.status !== 'saving' && (
            <button
              type="button"
              onClick={() => {
                clearToastTimer();
                setAdminToast(null);
              }}
              aria-label="Fechar notificação"
              className="p-1 rounded-lg text-white/60 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      )}

      <div className={`bg-[#FAF7F2] shadow-2xl flex flex-col overflow-hidden border border-[#E0D5C3] transition-all duration-200 ${
        isMaximized 
          ? 'w-full h-full rounded-none border-none' 
          : 'rounded-3xl w-full max-w-6xl h-[92vh]'
      }`}>
        
        {/* Dashboard Top Header (Formato Claro) */}
        <div className="bg-white text-[#181513] p-4 sm:p-6 flex flex-wrap items-center justify-between gap-4 border-b border-[#EADFCF] shadow-2xs">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#C24D2C] flex items-center justify-center text-white shadow-lg shrink-0">
              <Flame className="w-6 h-6 text-[#E5A93C]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-serif-italian font-bold text-lg sm:text-xl text-[#181513]">
                  Controle de Cardápio e Identidade Visual
                </h3>
                {cloudSyncStatus.quotaExceeded ? (
                  <span className="bg-amber-50 text-amber-800 text-[10px] font-bold px-2 py-0.5 rounded-full border border-amber-300 flex items-center gap-1.5 shadow-2xs">
                    <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                    Cota Firestore Atingida
                  </span>
                ) : pendingCloudCount > 0 || !cloudSyncStatus.firestoreSaved ? (
                  <span className="bg-rose-50 text-rose-800 text-[10px] font-bold px-2 py-0.5 rounded-full border border-rose-300 flex items-center gap-1.5 shadow-2xs">
                    <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                    Pendente na Nuvem ({pendingCloudCount})
                  </span>
                ) : (
                  <span className="bg-emerald-50 text-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded-full border border-emerald-300 flex items-center gap-1.5 shadow-2xs">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                    Sincronizado ao Vivo
                  </span>
                )}
              </div>
              <p className="text-xs text-[#5C554E]">
                Gerenciamento de pratos, preços, horários e identidade visual
              </p>
            </div>
          </div>

          <div className="flex items-center flex-wrap gap-2.5">
            {/* Sync Status and Manual Refresh */}
            <div className="flex items-center gap-1.5 bg-[#FAF7F2] p-1 rounded-2xl border border-[#E0D5C3]">
              <div
                className={`flex items-center gap-1.5 px-2 py-1 rounded-xl text-[10px] font-bold border ${
                  cloudSyncStatus.quotaExceeded || pendingCloudCount > 0 || !cloudSyncStatus.firestoreSaved
                    ? 'bg-amber-100/80 text-amber-900 border-amber-300'
                    : 'bg-emerald-100/80 text-emerald-800 border-emerald-300'
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full animate-pulse ${
                    cloudSyncStatus.quotaExceeded || pendingCloudCount > 0 || !cloudSyncStatus.firestoreSaved
                      ? 'bg-amber-500'
                      : 'bg-emerald-500'
                  }`}
                ></span>
                <span>Nuvem Firebase</span>
              </div>
              <button
                type="button"
                onClick={handleManualSync}
                disabled={isManualSyncing}
                title="Sincronizar com a nuvem agora"
                className="px-2.5 py-1.5 rounded-xl bg-white hover:bg-neutral-100 text-[#181513] text-[11px] font-bold flex items-center gap-1.5 border border-[#E0D5C3] shadow-2xs transition-colors cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 text-[#C24D2C] ${isManualSyncing ? 'animate-spin' : ''}`} />
                <span className="hidden sm:inline">Sincronizar</span>
              </button>
            </div>

            {/* Maximize / Restore Screen Button */}
            <button
              type="button"
              onClick={() => setIsMaximized(prev => !prev)}
              title={isMaximized ? "Restaurar tamanho da janela" : "Maximizar tela"}
              className="p-2 rounded-full bg-[#FAF7F2] text-[#5C554E] hover:text-[#181513] hover:bg-[#EAE4D9] border border-[#E0D5C3] transition-colors cursor-pointer ml-1 shadow-2xs"
            >
              {isMaximized ? <Minimize2 className="w-5 h-5 text-[#C24D2C]" /> : <Maximize2 className="w-5 h-5" />}
            </button>

            <button
              onClick={onClose}
              className="p-2 rounded-full bg-[#FAF7F2] text-[#5C554E] hover:text-[#181513] hover:bg-[#EAE4D9] border border-[#E0D5C3] transition-colors cursor-pointer ml-1 shadow-2xs"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
        </div>

        {/* Dashboard Tabs Bar */}
        <div className="bg-white border-b border-[#E0D5C3] px-6 flex items-center gap-2 overflow-x-auto shrink-0">
          {[
            { id: 'menu', label: `📝 Controle de Cardápio (${currentMenuItems.length})` },
            { id: 'gallery', label: `📸 Fotos dos Momentos (${currentSocialPosts.length})` },
            { id: 'messages', label: `📬 Mensagens Recebidas (${contactMessages.length})` },
            { id: 'messageCenter', label: '💬 Central de Mensagens' },
            { id: 'siteInfo', label: '🌐 Informações do Site' },
            { id: 'branding', label: '🎨 Identidade & Logotipo' },
            { id: 'security', label: '🔒 Senha de Acesso ADM' }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`py-4 px-5 font-bold text-xs sm:text-sm border-b-2 whitespace-nowrap transition-all flex items-center gap-2 cursor-pointer ${
                activeTab === tab.id
                  ? 'border-[#C24D2C] text-[#C24D2C]'
                  : 'border-transparent text-[#5C554E] hover:text-[#181513]'
              }`}
            >
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {/* ========================================== */}
        {/* Tab 1: Controle de Cardápio (Completo)     */}
        {/* ========================================== */}
        {activeTab === 'menu' && (
          <div className="flex-1 p-4 sm:p-6 overflow-y-auto bg-[#F4EFE6] space-y-4">
            
            {/* Cloud Quota / Pending Sync Banner */}
            {(cloudSyncStatus.quotaExceeded || pendingCloudCount > 0 || !cloudSyncStatus.firestoreSaved) && (
              <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 text-amber-950 text-xs sm:text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="font-bold">
                      {cloudSyncStatus.quotaExceeded
                        ? 'Cota diária gratuita de leituras do Cloud Firestore atingida hoje'
                        : `Existem ${pendingCloudCount > 0 ? `${pendingCloudCount} alteração(ões)` : 'alterações'} pendentes de sincronização com a nuvem`}
                    </p>
                    <p className="text-xs text-amber-900/90 leading-relaxed">
                      {cloudSyncStatus.quotaExceeded
                        ? 'Quando a cota diária do plano gratuito acaba, leituras em tempo real podem cair no cache local e novos itens só ficam visíveis entre deploy e outros aparelhos quando o Firestore volta a aceitar gravações (no dia seguinte ou ao atualizar o plano).'
                        : 'Clique em "Sincronizar Nuvem Agora" antes de fazer um novo deploy para garantir que todas as pizzas estejam gravadas no Cloud Firestore e no servidor.'}
                    </p>
                    {cloudSyncStatus.quotaExceeded && (
                      <a
                        href={FIRESTORE_QUOTA_UPGRADE_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-bold text-[#C24D2C] underline hover:text-[#A63A1E]"
                      >
                        <span>Verificar cota/plano do Firestore no Firebase Console</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleManualSync}
                  disabled={isManualSyncing}
                  className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 shrink-0 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isManualSyncing ? 'animate-spin' : ''}`} />
                  <span>Sincronizar Nuvem Agora</span>
                </button>
              </div>
            )}

            {/* Notice Alert */}
            {menuNotice && (
              <div className={`p-4 rounded-2xl text-xs sm:text-sm font-semibold flex items-center gap-2.5 animate-in fade-in ${
                menuNotice.type === 'success' 
                  ? 'bg-emerald-100 border border-emerald-300 text-emerald-900' 
                  : 'bg-rose-100 border border-rose-300 text-rose-900'
              }`}>
                {menuNotice.type === 'success' ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                ) : (
                  <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
                )}
                <span>{menuNotice.text}</span>
              </div>
            )}

            {/* Header Action Bar */}
            <div className="bg-white rounded-3xl p-5 border border-[#E0D5C3] shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h4 className="font-serif-italian text-xl font-bold text-[#181513]">
                  Gestão & Editor de Cardápio
                </h4>
                <p className="text-xs text-[#5C554E] mt-0.5">
                  Adicione novos pratos, edite detalhes, fotos, ingredientes e preços ou exclua itens.
                </p>
              </div>

              <div className="flex items-center gap-2.5 flex-wrap shrink-0">
                {/* Botão Gerenciar Categorias / Botões do Cardápio */}
                <button
                  type="button"
                  onClick={() => setIsCategoryModalOpen(true)}
                  className="px-4 py-3 rounded-2xl bg-[#FAF7F2] hover:bg-[#EAE4D9] text-[#181513] border border-[#E0D5C3] font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                  title="Adicionar, editar, reordenar ou excluir categorias/opções do cardápio"
                >
                  <Tag className="w-3.5 h-3.5 text-[#C24D2C]" />
                  <span>Categorias</span>
                </button>

                {/* Botão Restaurar Cardápio Original */}
                {isConfirmingRestoreDefaultMenu ? (
                  <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-amber-50 border border-amber-300 animate-in fade-in">
                    <span className="text-[11px] font-bold text-amber-900 px-2">Restaurar cardápio base?</span>
                    <button
                      type="button"
                      onClick={handleRestoreDefaultMenu}
                      disabled={isSavingItem}
                      className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs cursor-pointer shadow-xs"
                    >
                      {isSavingItem ? 'Restaurando...' : 'Sim, Restaurar'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsConfirmingRestoreDefaultMenu(false)}
                      className="px-2.5 py-1.5 rounded-xl bg-neutral-200 hover:bg-neutral-300 text-neutral-700 font-bold text-xs cursor-pointer"
                    >
                      Cancelar
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setIsConfirmingRestoreDefaultMenu(true)}
                    className="px-4 py-3 rounded-2xl bg-[#FAF7F2] hover:bg-[#EAE4D9] text-[#5C554E] hover:text-[#181513] border border-[#E0D5C3] font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                    title="Restaurar o cardápio padrão com as receitas autênticas de Nápoles"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-[#C24D2C]" />
                    <span>Restaurar Padrão</span>
                  </button>
                )}

                {/* Botão Adicionar Prato */}
                <button
                  type="button"
                  onClick={openAddItemModal}
                  className="px-5 py-3 rounded-2xl bg-[#C24D2C] hover:bg-[#A63A1E] text-white font-bold text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg shadow-[#C24D2C]/30 hover:scale-105 active:scale-95 transition-all cursor-pointer shrink-0"
                >
                  <Plus className="w-4 h-4 text-[#E5A93C]" />
                  <span>Adicionar Novo Item</span>
                </button>
              </div>
            </div>

            {/* Filters Bar */}
            <div className="bg-white rounded-3xl p-4 sm:p-5 border border-[#E0D5C3] shadow-xs space-y-3">
              <div className="flex flex-col md:flex-row gap-3 items-center justify-between">
                
                {/* Search Input */}
                <div className="relative w-full md:w-80">
                  <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8C827A]" />
                  <input
                    type="text"
                    placeholder="Buscar por nome ou ingrediente..."
                    value={menuSearch}
                    onChange={(e) => setMenuSearch(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#E0D5C3] text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#C24D2C]/30 focus:border-[#C24D2C]"
                  />
                  {menuSearch && (
                    <button
                      onClick={() => setMenuSearch('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {/* Category Filter Chips */}
                <div className="flex items-center gap-2 overflow-x-auto w-full md:w-auto pb-1 scrollbar-none">
                  <TricolorBands direction="left" theme="light" className="w-5 sm:w-10 shrink-0" size="sm" />
                  <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none">
                    <button
                      type="button"
                      onClick={() => setSelectedCategoryFilter('all')}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                        selectedCategoryFilter === 'all'
                          ? 'bg-[#181513] text-white shadow-sm'
                          : 'bg-[#FAF7F2] text-[#5C554E] hover:bg-[#EAE4D9] border border-[#E0D5C3]'
                      }`}
                    >
                      Todos ({currentMenuItems.length})
                    </button>
                    {currentCategories.map(cat => {
                      const count = currentMenuItems.filter(i => i.category === cat.id).length;
                      return (
                        <button
                          type="button"
                          key={cat.id}
                          onClick={() => setSelectedCategoryFilter(cat.id as any)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                            selectedCategoryFilter === cat.id
                              ? 'bg-[#181513] text-white shadow-sm'
                              : 'bg-[#FAF7F2] text-[#5C554E] hover:bg-[#EAE4D9] border border-[#E0D5C3]'
                          }`}
                        >
                          {cat.icon ? `${cat.icon} ` : ''}{cat.label} ({count})
                        </button>
                      );
                    })}
                  </div>
                  <TricolorBands direction="right" theme="light" className="w-5 sm:w-10 shrink-0" size="sm" />
                </div>
              </div>
            </div>

            {/* Menu Items Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredAdminItems.map((item) => {
                const isAvailable = item.isAvailable !== false;
                return (
                  <div
                    key={item.id}
                    className="bg-white rounded-3xl border border-[#E0D5C3] overflow-hidden shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between group"
                  >
                    <div>
                      {/* Item Image Header with Badges */}
                      <div
                        onClick={() => openEditItemModal(item)}
                        className="relative h-44 bg-[#181513] overflow-hidden cursor-pointer group/img"
                        title={`Clique para editar "${item.name}"`}
                      >
                        <img
                          src={item.image}
                          alt={item.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          onError={(e) => {
                            const fallback = 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=800&q=80';
                            if (e.currentTarget.src !== fallback) {
                              e.currentTarget.src = fallback;
                            }
                          }}
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />

                        {/* Category Badge */}
                        <div className="absolute top-2.5 left-2.5 flex flex-wrap gap-1.5">
                          <span className="px-2.5 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-black/75 text-white backdrop-blur-md">
                            {getCategoryNameInPortuguese(item.category)}
                          </span>
                        </div>

                        {/* Price Badge */}
                        <div className="absolute bottom-2.5 right-2.5 bg-[#181513]/90 backdrop-blur-md px-3 py-1 rounded-full border border-[#E5A93C]/40 text-[#E5A93C] font-black text-sm shadow">
                          {formatBRL(item.price)}
                        </div>

                        {/* Availability Pill */}
                        <div className="absolute top-2.5 right-2.5">
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider backdrop-blur-md shadow-sm ${
                            isAvailable 
                              ? 'bg-emerald-500/90 text-white' 
                              : 'bg-rose-500/90 text-white'
                          }`}>
                            {isAvailable ? '✓ Disponível' : '✕ Pausado'}
                          </span>
                        </div>
                      </div>

                      {/* Content */}
                      <div className="p-4 space-y-2">
                        {item.italianName && (
                          <p className="text-[10px] font-cinzel font-semibold uppercase tracking-wider text-[#C24D2C]">
                            {item.italianName}
                          </p>
                        )}
                        <h5
                          onClick={() => openEditItemModal(item)}
                          className="font-serif-italian text-base font-bold text-[#181513] hover:text-[#C24D2C] cursor-pointer transition-colors leading-snug"
                          title={`Clique para editar "${item.name}"`}
                        >
                          {item.name}
                        </h5>
                        <p className="text-xs text-[#5C554E] line-clamp-2 leading-relaxed">
                          {item.description}
                        </p>

                        {/* Ingredients */}
                        <div className="flex flex-wrap gap-1 pt-1">
                          {item.ingredients.slice(0, 4).map((ing, idx) => (
                            <span key={idx} className="px-1.5 py-0.5 rounded bg-[#FAF7F2] text-[#5C554E] text-[10px] border border-[#EADFCF]">
                              {ing}
                            </span>
                          ))}
                          {item.ingredients.length > 4 && (
                            <span className="text-[10px] text-neutral-400 self-center">
                              +{item.ingredients.length - 4}
                            </span>
                          )}
                        </div>

                        {item.pairing && (
                          <p className="text-[11px] text-[#1B382B] flex items-center gap-1 pt-1">
                            <Wine className="w-3 h-3 text-[#C24D2C]" />
                            <span className="truncate"><strong>Harmonização:</strong> {item.pairing}</span>
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Actions Toolbar */}
                    <div className="p-3 bg-[#FAF7F2] border-t border-[#EADFCF] flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => handleToggleItemAvailability(item.id)}
                        className={`px-3 py-1.5 rounded-xl font-bold text-[10px] uppercase transition-all cursor-pointer ${
                          isAvailable
                            ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                            : 'bg-rose-100 text-rose-800 hover:bg-rose-200'
                        }`}
                        title="Alternar disponibilidade no cardápio"
                      >
                        {isAvailable ? 'Disponível' : 'Pausado'}
                      </button>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditItemModal(item)}
                          className="px-3.5 py-1.5 rounded-xl bg-[#181513] hover:bg-[#2A2420] text-white border border-[#E5A93C]/50 font-bold text-xs flex items-center gap-1.5 shadow-xs hover:scale-105 active:scale-95 transition-all cursor-pointer"
                          title={`Editar "${item.name}"`}
                        >
                          <Edit3 className="w-3.5 h-3.5 text-[#E5A93C]" />
                          <span>Editar</span>
                        </button>

                        {confirmDeleteMenuId === item.id ? (
                          <div className="flex items-center gap-1 animate-in fade-in duration-150">
                            <button
                              type="button"
                              onClick={() => executeDeleteItem(item.id, item.name)}
                              disabled={isDeletingItem}
                              className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm active:scale-95 transition-all cursor-pointer disabled:opacity-50"
                              title="Confirmar exclusão definitiva deste item"
                            >
                              {isDeletingItem ? (
                                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Trash2 className="w-3.5 h-3.5" />
                              )}
                              <span>Sim, Excluir</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteMenuId(null)}
                              disabled={isDeletingItem}
                              className="px-2.5 py-1.5 rounded-xl bg-neutral-200 hover:bg-neutral-300 text-neutral-700 font-bold text-xs transition-colors cursor-pointer"
                              title="Cancelar"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteMenuId(item.id)}
                            className="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 hover:text-rose-900 border border-rose-200 font-bold text-xs flex items-center gap-1.5 transition-all shadow-2xs cursor-pointer active:scale-95"
                            title={`Excluir "${item.name}" do cardápio`}
                          >
                            <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                            <span>Excluir</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {filteredAdminItems.length === 0 && (
              <div className="bg-white rounded-3xl p-10 sm:p-12 text-center border border-[#E0D5C3] max-w-md mx-auto my-8 space-y-4">
                <UtensilsCrossed className="w-12 h-12 text-[#C24D2C] mx-auto opacity-60" />
                <div>
                  <h4 className="font-serif-italian text-lg font-bold text-[#181513] mb-1">
                    {currentMenuItems.length === 0
                      ? 'Nenhum item cadastrado no cardápio'
                      : 'Nenhum item encontrado'}
                  </h4>
                  <p className="text-xs text-[#5C554E]">
                    {currentMenuItems.length === 0 || (!menuSearch.trim() && selectedCategoryFilter !== 'all')
                      ? 'Cadastre novos pratos, pizzas, sobremesas ou bebidas manualmente abaixo.'
                      : 'Não encontramos nenhum item correspondente aos filtros de busca.'}
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={openAddItemModal}
                    className="px-4 py-2.5 rounded-xl bg-[#C24D2C] hover:bg-[#A63A1E] text-white text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer shadow-sm"
                  >
                    <Plus className="w-4 h-4 text-[#E5A93C]" />
                    <span>Adicionar Novo Item</span>
                  </button>
                  {(menuSearch.trim() !== '' || selectedCategoryFilter !== 'all') && (
                    <button
                      type="button"
                      onClick={() => { setMenuSearch(''); setSelectedCategoryFilter('all'); }}
                      className="px-4 py-2.5 rounded-xl bg-[#FAF7F2] hover:bg-[#EAE4D9] text-[#5C554E] border border-[#E0D5C3] text-xs font-bold uppercase tracking-wider cursor-pointer"
                    >
                      Limpar Filtros
                    </button>
                  )}
                </div>
              </div>
            )}

          </div>
        )}

        {/* ========================================== */}
        {/* Tab 2: Fotos dos Momentos (Galeria)        */}
        {/* ========================================== */}
        {activeTab === 'gallery' && (
          <div className="flex-1 p-4 sm:p-6 overflow-y-auto bg-[#FAF7F2] space-y-4">
            
            {/* Notice Alert */}
            {galleryNotice && (
              <div className={`p-4 rounded-2xl text-xs sm:text-sm font-semibold flex items-center gap-2.5 animate-in fade-in ${
                galleryNotice.type === 'success' 
                  ? 'bg-emerald-100 border border-emerald-300 text-emerald-900' 
                  : 'bg-rose-100 border border-rose-300 text-rose-900'
              }`}>
                {galleryNotice.type === 'success' ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                ) : (
                  <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
                )}
                <span>{galleryNotice.text}</span>
              </div>
            )}

            {/* Top Bar: Pesquisa, Contagem e Botão Adicionar */}
            <div className="bg-white p-4 sm:p-5 rounded-3xl border border-[#E0D5C3] shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
              <div>
                <h4 className="font-serif-italian text-xl font-bold text-[#181513] flex items-center gap-2">
                  <Camera className="w-5 h-5 text-[#C24D2C]" />
                  <span>Fotos dos Momentos ({currentSocialPosts.length})</span>
                </h4>
                <p className="text-xs text-[#5C554E] mt-0.5">
                  Gerencie as fotos, legendas e momentos exibidos na galeria da página inicial.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {/* Search */}
                <div className="relative flex-1 sm:w-64">
                  <Search className="w-4 h-4 text-[#8C827A] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={gallerySearch}
                    onChange={(e) => setGallerySearch(e.target.value)}
                    placeholder="Buscar por legenda, tag ou autor..."
                    className="w-full pl-9 pr-4 py-2 rounded-xl bg-[#FAF7F2] border border-[#E0D5C3] text-xs text-[#181513] placeholder:text-[#8C827A] focus:outline-none focus:ring-2 focus:ring-[#C24D2C]/30 focus:border-[#C24D2C]"
                  />
                  {gallerySearch && (
                    <button
                      type="button"
                      onClick={() => setGallerySearch('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Reset to Default Button */}
                <button
                  type="button"
                  onClick={handleRestoreDefaultPosts}
                  title="Restaurar fotos padrão originais"
                  className="px-3.5 py-2 rounded-xl bg-[#FAF7F2] hover:bg-[#F2ECE1] text-[#5C554E] hover:text-[#181513] border border-[#E0D5C3] text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Restaurar</span>
                </button>

                {/* Add New Photo Button */}
                <button
                  type="button"
                  onClick={openAddPostModal}
                  className="px-4 py-2 rounded-xl bg-[#C24D2C] hover:bg-[#A63A1E] text-white text-xs font-bold uppercase tracking-wider transition-all cursor-pointer shadow-md flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>Nova Foto</span>
                </button>
              </div>
            </div>

            {/* Gallery Cards Grid */}
            {filteredGalleryPosts.length === 0 ? (
              <div className="bg-white rounded-3xl p-12 text-center border border-[#E0D5C3] shadow-xs">
                <Camera className="w-12 h-12 text-[#C24D2C]/40 mx-auto mb-3" />
                <h5 className="font-bold text-base text-[#181513] mb-1">Nenhuma foto encontrada</h5>
                <p className="text-xs text-[#5C554E] max-w-md mx-auto mb-4">
                  {gallerySearch ? 'Nenhum momento corresponde ao termo de busca.' : 'Sua galeria de momentos está vazia.'}
                </p>
                <button
                  type="button"
                  onClick={openAddPostModal}
                  className="px-5 py-2.5 rounded-xl bg-[#C24D2C] text-white font-bold text-xs uppercase tracking-wider inline-flex items-center gap-2"
                >
                  <Plus className="w-4 h-4" />
                  <span>Adicionar Primeira Foto</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {filteredGalleryPosts.map((post) => (
                  <div
                    key={post.id}
                    className="bg-white rounded-2xl overflow-hidden border border-[#E0D5C3] shadow-xs hover:shadow-md transition-all flex flex-col group"
                  >
                    {/* Thumbnail Image */}
                    <div className="relative h-44 bg-[#181513] overflow-hidden">
                      <img
                        src={post.imageUrl}
                        alt={post.caption}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        loading="lazy"
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).src = 'https://images.unsplash.com/photo-1593560708920-61dd98c46a4e?auto=format&fit=crop&w=800&q=80';
                        }}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                      
                      {/* Author badge */}
                      <span className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-black/60 backdrop-blur-md text-white text-[10px] font-semibold">
                        {post.author}
                      </span>

                      {/* Hot badge */}
                      {post.isHotOutOfOven && (
                        <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-[#C24D2C] text-white text-[10px] font-bold flex items-center gap-1 shadow-xs">
                          <Flame className="w-3 h-3 text-amber-300" />
                          <span>No Forno</span>
                        </span>
                      )}

                      <span className="absolute bottom-2 left-2 text-white/80 text-[10px] bg-black/40 px-2 py-0.5 rounded-full">
                        {post.timestamp}
                      </span>
                    </div>

                    {/* Content Details */}
                    <div className="p-3.5 flex flex-col flex-1 justify-between space-y-2.5">
                      <p className="text-xs text-[#181513] leading-relaxed line-clamp-3">
                        {post.caption}
                      </p>

                      <div className="space-y-2 pt-2 border-t border-[#F0EAE1]">
                        {post.tags && post.tags.length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {post.tags.slice(0, 3).map((tag, tIdx) => (
                              <span key={tIdx} className="text-[10px] font-semibold text-[#C24D2C]">
                                {tag}
                              </span>
                            ))}
                            {post.tags.length > 3 && (
                              <span className="text-[10px] text-[#8C827A]">
                                +{post.tags.length - 3}
                              </span>
                            )}
                          </div>
                        )}

                        {/* Action buttons: Edit & Delete */}
                        <div className="flex items-center justify-end gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => openEditPostModal(post)}
                            title="Editar foto e informações"
                            className="px-3 py-1.5 rounded-lg bg-[#FAF7F2] hover:bg-[#F2ECE1] text-[#181513] border border-[#E0D5C3] text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5 text-[#C24D2C]" />
                            <span>Editar</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setPostToDelete({ id: post.id, caption: post.caption })}
                            title="Excluir foto"
                            className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

          </div>
        )}

        {/* ========================================== */}
        {/* Tab: Mensagens Recebidas (Fale Conosco)   */}
        {/* ========================================== */}
        {activeTab === 'messages' && (
          <div className="flex-1 p-4 sm:p-6 overflow-y-auto bg-[#FAF7F2] space-y-4">
            {/* Top Bar: Pesquisa e Contagem */}
            <div className="bg-white p-4 sm:p-5 rounded-3xl border border-[#E0D5C3] shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
              <div>
                <h4 className="font-serif-italian text-xl font-bold text-[#181513] flex items-center gap-2">
                  <Mail className="w-5 h-5 text-[#C24D2C]" />
                  <span>Mensagens do Fale Conosco ({contactMessages.length})</span>
                </h4>
                <p className="text-xs text-[#5C554E] mt-0.5">
                  Mensagens enviadas pelos clientes pelo formulário do site e sincronizadas no Firestore.
                </p>
              </div>

              <div className="flex items-center gap-3">
                {/* Search */}
                <div className="relative w-full sm:w-72">
                  <Search className="w-4 h-4 text-[#8C827A] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={messagesSearch}
                    onChange={(e) => setMessagesSearch(e.target.value)}
                    placeholder="Buscar por nome, e-mail ou assunto..."
                    className="w-full pl-9 pr-4 py-2 rounded-xl bg-[#FAF7F2] border border-[#E0D5C3] text-xs text-[#181513] focus:outline-hidden focus:border-[#C24D2C]"
                  />
                  {messagesSearch && (
                    <button
                      type="button"
                      onClick={() => setMessagesSearch('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600 text-xs"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Messages List */}
            {(() => {
              const q = messagesSearch.toLowerCase().trim();
              const filtered = contactMessages.filter((m) =>
                !q ||
                m.name.toLowerCase().includes(q) ||
                m.email.toLowerCase().includes(q) ||
                (m.subject && m.subject.toLowerCase().includes(q)) ||
                m.message.toLowerCase().includes(q)
              );

              if (filtered.length === 0) {
                return (
                  <div className="bg-white rounded-3xl p-12 text-center border border-[#E0D5C3] shadow-xs">
                    <Mail className="w-12 h-12 text-[#C24D2C]/40 mx-auto mb-3" />
                    <h5 className="font-bold text-base text-[#181513] mb-1">
                      {messagesSearch ? 'Nenhuma mensagem encontrada' : 'Nenhuma mensagem recebida ainda'}
                    </h5>
                    <p className="text-xs text-[#5C554E] max-w-md mx-auto">
                      {messagesSearch
                        ? 'Nenhuma mensagem corresponde aos termos digitados na busca.'
                        : 'Quando os clientes enviarem mensagens pelo formulário "Fale Conosco", elas aparecerão aqui em tempo real.'}
                    </p>
                  </div>
                );
              }

              return (
                <div className="space-y-3">
                  {filtered.map((msg) => (
                    <div
                      key={msg.id}
                      className={`bg-white rounded-2xl p-4 sm:p-5 border transition-all ${
                        msg.read ? 'border-[#E0D5C3]' : 'border-[#C24D2C]/50 shadow-xs ring-1 ring-[#C24D2C]/20'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-2.5">
                        <div className="flex items-start gap-3">
                          <div className="w-10 h-10 rounded-full bg-[#C24D2C] text-white flex items-center justify-center font-bold text-sm shrink-0">
                            {msg.name.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <h5 className="font-bold text-sm text-[#181513]">{msg.name}</h5>
                              {!msg.read && (
                                <span className="px-2 py-0.5 rounded-full bg-[#C24D2C] text-white text-[10px] font-bold">
                                  Nova
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-3 text-xs text-[#5C554E] mt-0.5 flex-wrap">
                              <span><strong>E-mail:</strong> {msg.email}</span>
                              {msg.phone && <span>• <strong>Tel:</strong> {msg.phone}</span>}
                            </div>
                          </div>
                        </div>

                        <div className="text-left sm:text-right text-[11px] text-[#8C827A] shrink-0">
                          {new Date(msg.createdAt).toLocaleString('pt-BR', {
                            dateStyle: 'short',
                            timeStyle: 'short'
                          })}
                        </div>
                      </div>

                      {msg.subject && (
                        <div className="mb-2">
                          <span className="inline-block px-2.5 py-0.5 rounded-md bg-[#FAF7F2] text-[#C24D2C] text-xs font-bold border border-[#E0D5C3]">
                            Assunto: {msg.subject}
                          </span>
                        </div>
                      )}

                      <div className="p-3.5 rounded-xl bg-[#FAF7F2] border border-[#F0EAE1] text-xs sm:text-sm text-[#181513] leading-relaxed whitespace-pre-wrap mb-3 font-normal">
                        {msg.message}
                      </div>

                      {/* Action buttons */}
                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#F0EAE1] flex-wrap">
                        <div className="flex items-center gap-2 flex-wrap">
                          {/* Reply by Email */}
                          <a
                            href={`mailto:${msg.email}?subject=${encodeURIComponent(`Re: ${msg.subject || 'Contato Deolinda Pizzaria'}`)}&body=${encodeURIComponent(`Olá, ${msg.name}!\n\nRecebemos sua mensagem enviada pelo site:\n"${msg.message}"\n\n`)}`}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#C24D2C] hover:bg-[#A83D22] text-white text-xs font-bold transition-colors cursor-pointer"
                          >
                            <Mail className="w-3.5 h-3.5" />
                            <span>Responder por E-mail</span>
                          </a>

                          {/* Reply by WhatsApp */}
                          {msg.phone && (
                            <a
                              href={`https://wa.me/${msg.phone.replace(/\D/g, '')}?text=${encodeURIComponent(`Olá ${msg.name}! Aqui é da Deolinda Pizzaria Napoletana. Recebemos sua mensagem pelo site: "${msg.message}"`)}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors cursor-pointer"
                            >
                              <Phone className="w-3.5 h-3.5" />
                              <span>WhatsApp</span>
                            </a>
                          )}

                          {!msg.read && (
                            <button
                              type="button"
                              onClick={() => markContactMessageAsRead(msg.id)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-neutral-100 hover:bg-neutral-200 text-neutral-700 text-xs font-semibold transition-colors cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                              <span>Marcar como Lida</span>
                            </button>
                          )}
                        </div>

                        {/* Delete button */}
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm(`Deseja excluir a mensagem de "${msg.name}"?`)) {
                              deleteContactMessageFromFirestore(msg.id);
                            }
                          }}
                          className="p-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 transition-colors cursor-pointer"
                          title="Excluir mensagem"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              );
            })()}
          </div>
        )}

        {/* ========================================== */}
        {/* Tab: Central de Mensagens (WhatsApp)       */}
        {/* ========================================== */}
        {activeTab === 'messageCenter' && (() => {
          const cleanWaNumber = (currentSiteInfo.whatsappNumber || DEFAULT_SITE_INFO.whatsappNumber || '').replace(/\D/g, '');
          const reservationPreviewText = reservationMsgValue.trim() || DEFAULT_SITE_INFO.reservationWhatsappMessage || '';
          const menuItemPreviewText = buildPreviewMenuItemMessage(menuItemMsgValue);

          return (
            <div className="flex-1 p-4 sm:p-6 overflow-y-auto bg-[#F4EFE6] space-y-5">
              {/* Notice Alert */}
              {messageCenterNotice && (
                <div className={`p-4 rounded-2xl text-xs sm:text-sm font-semibold flex items-center gap-2.5 animate-in fade-in ${
                  messageCenterNotice.type === 'success'
                    ? 'bg-emerald-100 border border-emerald-300 text-emerald-900'
                    : 'bg-rose-100 border border-rose-300 text-rose-900'
                }`}>
                  {messageCenterNotice.type === 'success' ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  ) : (
                    <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
                  )}
                  <span>{messageCenterNotice.text}</span>
                </div>
              )}

              {/* Header Bar */}
              <div className="bg-white rounded-3xl p-5 border border-[#E0D5C3] shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2.5 mb-1">
                    <div className="w-9 h-9 rounded-xl bg-emerald-600/10 flex items-center justify-center text-emerald-700">
                      <MessageSquare className="w-4 h-4" />
                    </div>
                    <h4 className="font-serif-italian text-xl font-bold text-[#181513]">
                      Central de Mensagens (WhatsApp)
                    </h4>
                  </div>
                  <p className="text-xs text-[#5C554E]">
                    Personalize as mensagens automáticas enviadas pelo menu de Reservas e pelos botões de pedido no WhatsApp do cardápio.
                  </p>
                </div>

                <div className="flex items-center flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={handleResetMessageCenterToDefault}
                    disabled={isSavingMessageCenter}
                    className="px-4 py-2.5 rounded-xl border border-[#E0D5C3] bg-white hover:bg-neutral-100 text-[#5C554E] hover:text-[#181513] font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-[#C24D2C]" />
                    <span>Restaurar Padrões</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleSaveMessageCenter}
                    disabled={isSavingMessageCenter}
                    className="px-5 py-2.5 rounded-2xl bg-[#C24D2C] hover:bg-[#A63A1E] text-white font-bold text-xs uppercase tracking-wider flex items-center gap-2 shadow-lg shadow-[#C24D2C]/25 transition-all cursor-pointer disabled:opacity-50"
                  >
                    {isSavingMessageCenter ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin text-[#E5A93C]" />
                        <span>Salvando...</span>
                      </>
                    ) : (
                      <>
                        <Save className="w-4 h-4 text-[#E5A93C]" />
                        <span>Salvar Mensagens</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Editors Grid: Reservas & Itens do Cardápio */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {/* 1. Menu de Reservas */}
                <div className="bg-white rounded-3xl p-5 sm:p-6 border border-[#E0D5C3] shadow-xs flex flex-col justify-between gap-4">
                  <div className="space-y-4">
                    <div className="flex items-start gap-3">
                      <div className="w-9 h-9 rounded-xl bg-[#C24D2C]/10 flex items-center justify-center text-[#C24D2C] shrink-0">
                        <Calendar className="w-4 h-4" />
                      </div>
                      <div>
                        <h5 className="font-serif-italian text-lg font-bold text-[#181513]">
                          Mensagem do Menu de Reservas
                        </h5>
                        <p className="text-xs text-[#5C554E] mt-0.5">
                          Texto preenchido automaticamente quando o cliente clica em <strong>Reservas</strong> no menu superior (computador e celular).
                        </p>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#181513] uppercase tracking-wider mb-1.5">
                        Texto da Mensagem de Reserva
                      </label>
                      <textarea
                        rows={4}
                        value={reservationMsgValue}
                        onChange={(e) => handleUpdateSiteInfoField('reservationWhatsappMessage', e.target.value)}
                        placeholder="Ex: Quero reservar uma mesa."
                        className="w-full px-4 py-3 rounded-2xl bg-[#FAF7F2] border border-[#E0D5C3] text-sm text-[#181513] leading-relaxed focus:outline-hidden focus:border-[#C24D2C]"
                      />
                    </div>
                  </div>

                  <div className="bg-[#FAF7F2] rounded-2xl p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#5C554E]">
                        Pré-visualização no WhatsApp
                      </span>
                      {cleanWaNumber && (
                        <a
                          href={`https://wa.me/${cleanWaNumber}?text=${encodeURIComponent(reservationPreviewText)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 hover:text-emerald-800"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>Testar link</span>
                        </a>
                      )}
                    </div>
                    <p className="text-sm text-[#181513] whitespace-pre-wrap leading-relaxed">
                      {reservationPreviewText}
                    </p>
                  </div>
                </div>

                {/* 2. Botão de WhatsApp nos Itens do Cardápio */}
                <div className="bg-white rounded-3xl p-5 sm:p-6 border border-[#E0D5C3] shadow-xs flex flex-col justify-between gap-4">
                  <div className="space-y-4">
                    <div className="flex items-start gap-3">
                      <div className="w-9 h-9 rounded-xl bg-emerald-600/10 flex items-center justify-center text-emerald-700 shrink-0">
                        <UtensilsCrossed className="w-4 h-4" />
                      </div>
                      <div>
                        <h5 className="font-serif-italian text-lg font-bold text-[#181513]">
                          Mensagem dos Itens do Cardápio
                        </h5>
                        <p className="text-xs text-[#5C554E] mt-0.5">
                          Modelo enviado ao clicar em <strong>Pedir</strong> ou <strong>Pedir no WhatsApp</strong> em qualquer pizza, entrada ou bebida.
                        </p>
                      </div>
                    </div>

                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                        <label className="text-xs font-bold text-[#181513] uppercase tracking-wider">
                          Modelo da Mensagem do Item
                        </label>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleInsertMenuPlaceholder('{item}')}
                            className="px-2.5 py-1 rounded-lg bg-[#FAF7F2] hover:bg-[#EAE4D9] border border-[#E0D5C3] text-[11px] font-bold text-[#C24D2C] transition-colors cursor-pointer"
                            title="Inserir o nome do item selecionado"
                          >
                            + {'{item}'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleInsertMenuPlaceholder('{preco}')}
                            className="px-2.5 py-1 rounded-lg bg-[#FAF7F2] hover:bg-[#EAE4D9] border border-[#E0D5C3] text-[11px] font-bold text-[#C24D2C] transition-colors cursor-pointer"
                            title="Inserir o preço do item selecionado"
                          >
                            + {'{preco}'}
                          </button>
                        </div>
                      </div>
                      <textarea
                        rows={4}
                        value={menuItemMsgValue}
                        onChange={(e) => handleUpdateSiteInfoField('menuItemWhatsappMessage', e.target.value)}
                        placeholder="Ex: Olá Deolinda Pizzaria! Gostaria de pedir: *{item}* ({preco})."
                        className="w-full px-4 py-3 rounded-2xl bg-[#FAF7F2] border border-[#E0D5C3] text-sm text-[#181513] leading-relaxed focus:outline-hidden focus:border-[#C24D2C]"
                      />
                      <p className="text-[11px] text-[#5C554E] mt-1.5">
                        Use <code className="px-1 py-0.5 rounded bg-[#FAF7F2] font-semibold text-[#181513]">{'{item}'}</code> para o nome do prato e <code className="px-1 py-0.5 rounded bg-[#FAF7F2] font-semibold text-[#181513]">{'{preco}'}</code> para o valor.
                      </p>
                    </div>
                  </div>

                  <div className="bg-[#FAF7F2] rounded-2xl p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#5C554E]">
                        Exemplo com Margherita Napoletana · R$ 68,00
                      </span>
                      {cleanWaNumber && (
                        <a
                          href={`https://wa.me/${cleanWaNumber}?text=${encodeURIComponent(menuItemPreviewText)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 hover:text-emerald-800"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>Testar link</span>
                        </a>
                      )}
                    </div>
                    <p className="text-sm text-[#181513] whitespace-pre-wrap leading-relaxed">
                      {menuItemPreviewText}
                    </p>
                  </div>
                </div>
              </div>

              {/* 3. Número do WhatsApp & Mensagem Geral de Contato */}
              <div className="bg-white rounded-3xl p-5 sm:p-6 border border-[#E0D5C3] shadow-xs space-y-4">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#C24D2C]/10 flex items-center justify-center text-[#C24D2C] shrink-0">
                    <Phone className="w-4 h-4" />
                  </div>
                  <div>
                    <h5 className="font-serif-italian text-lg font-bold text-[#181513]">
                      Número de Destino e Mensagem Geral de Atendimento
                    </h5>
                    <p className="text-xs text-[#5C554E] mt-0.5">
                      Número que recebe os pedidos e reservas, além da mensagem padrão usada no botão geral de contato do site.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-[#181513] uppercase tracking-wider mb-1.5">
                      Número do WhatsApp (com DDI e DDD)
                    </label>
                    <input
                      type="text"
                      value={currentSiteInfo.whatsappNumber ?? DEFAULT_SITE_INFO.whatsappNumber}
                      onChange={(e) => handleUpdateSiteInfoField('whatsappNumber', e.target.value)}
                      placeholder="Ex: 5511974099864"
                      className="w-full px-4 py-2.5 rounded-2xl bg-[#FAF7F2] border border-[#E0D5C3] text-sm text-[#181513] focus:outline-hidden focus:border-[#C24D2C]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#181513] uppercase tracking-wider mb-1.5">
                      Mensagem Padrão do Botão Geral de WhatsApp
                    </label>
                    <input
                      type="text"
                      value={currentSiteInfo.whatsappMessage ?? DEFAULT_SITE_INFO.whatsappMessage}
                      onChange={(e) => handleUpdateSiteInfoField('whatsappMessage', e.target.value)}
                      placeholder="Ex: Olá! Gostaria de falar com a Deolinda Pizzaria."
                      className="w-full px-4 py-2.5 rounded-2xl bg-[#FAF7F2] border border-[#E0D5C3] text-sm text-[#181513] focus:outline-hidden focus:border-[#C24D2C]"
                    />
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

        {/* ========================================== */}
        {/* Tab 3: Informações do Site (Completo)      */}
        {/* ========================================== */}
        {activeTab === 'siteInfo' && (
          <div className="flex-1 p-4 sm:p-6 overflow-y-auto bg-[#F4EFE6] space-y-4">
            
            {/* Notice Alert */}
            {siteInfoNotice && (
              <div className={`p-4 rounded-2xl text-xs sm:text-sm font-semibold flex items-center gap-2.5 animate-in fade-in ${
                siteInfoNotice.type === 'success' 
                  ? 'bg-emerald-100 border border-emerald-300 text-emerald-900' 
                  : 'bg-rose-100 border border-rose-300 text-rose-900'
              }`}>
                {siteInfoNotice.type === 'success' ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                ) : (
                  <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
                )}
                <span>{siteInfoNotice.text}</span>
              </div>
            )}

            {/* Header Action Bar */}
            <div className="bg-white rounded-3xl p-5 border border-[#E0D5C3] shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <div className="w-8 h-8 rounded-xl bg-[#C24D2C]/10 flex items-center justify-center text-[#C24D2C]">
                    <Globe className="w-4 h-4" />
                  </div>
                  <h4 className="font-serif-italian text-xl font-bold text-[#181513]">
                    Alterar Todas as Informações do Site
                  </h4>
                </div>
                <p className="text-xs text-[#5C554E]">
                  Edite textos, contatos, telefones, horários, história e processo de fermentação com sincronização instantânea.
                </p>
              </div>

              <div className="flex items-center flex-wrap gap-2.5">
                {isConfirmingResetSiteInfo ? (
                  <div className="flex items-center gap-1.5 animate-in fade-in">
                    <button
                      type="button"
                      onClick={handleResetSiteInfoToDefault}
                      disabled={isSavingSiteInfo}
                      className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Confirmar Restauração?</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsConfirmingResetSiteInfo(false)}
                      disabled={isSavingSiteInfo}
                      className="px-3 py-2 rounded-xl bg-neutral-200 hover:bg-neutral-300 text-neutral-700 font-bold text-xs transition-colors cursor-pointer"
                    >
                      Cancelar
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setIsConfirmingResetSiteInfo(true)}
                    className="px-4 py-2.5 rounded-xl border border-[#E0D5C3] bg-white hover:bg-neutral-100 text-[#5C554E] hover:text-[#181513] font-bold text-xs flex items-center gap-1.5 transition-all shadow-2xs cursor-pointer"
                    title="Restaurar textos padrão originais da pizzaria"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-[#C24D2C]" />
                    <span>Restaurar Padrão</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleSaveSiteInfo}
                  disabled={isSavingSiteInfo}
                  className="px-5 py-2.5 rounded-2xl bg-[#C24D2C] hover:bg-[#A63A1E] text-white font-bold text-xs uppercase tracking-wider flex items-center gap-2 shadow-lg shadow-[#C24D2C]/25 hover:scale-102 active:scale-98 transition-all cursor-pointer disabled:opacity-50"
                >
                  {isSavingSiteInfo ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin text-[#E5A93C]" />
                      <span>Salvando...</span>
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4 text-[#E5A93C]" />
                      <span>Salvar Informações</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Sub-Category Navigation Bar */}
            <div className="bg-white rounded-3xl p-3 border border-[#E0D5C3] shadow-xs flex items-center gap-2 overflow-x-auto scrollbar-none">
              {[
                { id: 'contact', label: '📞 Contatos & Localização', icon: Phone },
                { id: 'hero', label: '🍕 Informações de Início', icon: Sparkles },
                { id: 'story', label: '📜 Nossa Tradição', icon: BookOpen },
                { id: 'hours', label: '⏰ Horários de Funcionamento', icon: Clock },
                { id: 'environment', label: '🏡 Ambiente & Rodapé', icon: MapPin }
              ].map((subCat) => {
                const IconComponent = subCat.icon;
                const isSelected = siteInfoCategory === subCat.id;
                return (
                  <button
                    key={subCat.id}
                    type="button"
                    onClick={() => setSiteInfoCategory(subCat.id as any)}
                    className={`px-4 py-2.5 rounded-2xl font-bold text-xs whitespace-nowrap flex items-center gap-2 transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-[#C24D2C] text-white shadow-md shadow-[#C24D2C]/20'
                        : 'bg-[#FAF7F2] text-[#5C554E] hover:text-[#181513] hover:bg-[#F0EAE1]'
                    }`}
                  >
                    <IconComponent className={`w-3.5 h-3.5 ${isSelected ? 'text-[#E5A93C]' : 'text-[#8C827A]'}`} />
                    <span>{subCat.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Sub-Category 1: Contatos, Redes & Localização */}
            {siteInfoCategory === 'contact' && (
              <div className="bg-white rounded-3xl p-6 border border-[#E0D5C3] shadow-xs space-y-6">
                <div>
                  <h5 className="font-serif-italian text-lg font-bold text-[#181513] mb-1">
                    Identidade Principal, Contatos e Redes Sociais
                  </h5>
                  <p className="text-xs text-[#5C554E]">
                    Estes dados são exibidos no cabeçalho, rodapé, botões de ação e na seção de contato do site.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-xs font-bold text-[#181513] uppercase tracking-wider mb-1.5">
                      Nome do Restaurante
                    </label>
                    <input
                      type="text"
                      value={currentSiteInfo.restaurantName}
                      onChange={(e) => handleUpdateSiteInfoField('restaurantName', e.target.value)}
                      placeholder="Ex: Deolinda Pizzaria Napoletana"
                      className="w-full px-4 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#E0D5C3] text-sm text-[#181513] focus:outline-none focus:ring-2 focus:ring-[#C24D2C]/30 focus:border-[#C24D2C]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#181513] uppercase tracking-wider mb-1.5">
                      Slogan / Subtítulo Institucional
                    </label>
                    <input
                      type="text"
                      value={currentSiteInfo.slogan}
                      onChange={(e) => handleUpdateSiteInfoField('slogan', e.target.value)}
                      placeholder="Ex: Pizzaria Napoletana • Tradição Centenária"
                      className="w-full px-4 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#E0D5C3] text-sm text-[#181513] focus:outline-none focus:ring-2 focus:ring-[#C24D2C]/30 focus:border-[#C24D2C]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#181513] uppercase tracking-wider mb-1.5">
                      Telefone Principal de Atendimento
                    </label>
                    <input
                      type="text"
                      value={currentSiteInfo.phone}
                      onChange={(e) => handleUpdateSiteInfoField('phone', e.target.value)}
                      placeholder="(11) 91533-1853"
                      className="w-full px-4 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#E0D5C3] text-sm text-[#181513] focus:outline-none focus:ring-2 focus:ring-[#C24D2C]/30 focus:border-[#C24D2C]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#181513] uppercase tracking-wider mb-1.5">
                      Número do WhatsApp (Apenas dígitos com 55 e DDD)
                    </label>
                    <input
                      type="text"
                      value={currentSiteInfo.whatsappNumber}
                      onChange={(e) => handleUpdateSiteInfoField('whatsappNumber', e.target.value.replace(/\D/g, ''))}
                      placeholder="5511915331853"
                      className="w-full px-4 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#E0D5C3] text-sm text-[#181513] focus:outline-none focus:ring-2 focus:ring-[#C24D2C]/30 focus:border-[#C24D2C]"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-xs font-bold text-[#181513] uppercase tracking-wider mb-1.5">
                      Mensagem Inicial Padrão do WhatsApp
                    </label>
                    <input
                      type="text"
                      value={currentSiteInfo.whatsappMessage}
                      onChange={(e) => handleUpdateSiteInfoField('whatsappMessage', e.target.value)}
                      placeholder="Olá Deolinda Pizzaria! Gostaria de fazer um pedido ou tirar dúvidas."
                      className="w-full px-4 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#E0D5C3] text-sm text-[#181513] focus:outline-none focus:ring-2 focus:ring-[#C24D2C]/30 focus:border-[#C24D2C]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#181513] uppercase tracking-wider mb-1.5">
                      Instagram (@usuario)
                    </label>
                    <input
                      type="text"
                      value={currentSiteInfo.instagramHandle}
                      onChange={(e) => handleUpdateSiteInfoField('instagramHandle', e.target.value)}
                      placeholder="@deolindapizzaria"
                      className="w-full px-4 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#E0D5C3] text-sm text-[#181513] focus:outline-none focus:ring-2 focus:ring-[#C24D2C]/30 focus:border-[#C24D2C]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#181513] uppercase tracking-wider mb-1.5">
                      Link Completo do Instagram
                    </label>
                    <input
                      type="url"
                      value={currentSiteInfo.instagramUrl}
                      onChange={(e) => handleUpdateSiteInfoField('instagramUrl', e.target.value)}
                      placeholder="https://www.instagram.com/deolindapizzaria/"
                      className="w-full px-4 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#E0D5C3] text-sm text-[#181513] focus:outline-none focus:ring-2 focus:ring-[#C24D2C]/30 focus:border-[#C24D2C]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#181513] uppercase tracking-wider mb-1.5">
                      Link da Página do Facebook
                    </label>
                    <input
                      type="url"
                      value={currentSiteInfo.facebookUrl || ''}
                      onChange={(e) => handleUpdateSiteInfoField('facebookUrl', e.target.value)}
                      placeholder="https://www.facebook.com/p/Deolinda-Pizzeria-61593126269315/"
                      className="w-full px-4 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#E0D5C3] text-sm text-[#181513] focus:outline-none focus:ring-2 focus:ring-[#C24D2C]/30 focus:border-[#C24D2C]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#181513] uppercase tracking-wider mb-1.5">
                      E-mail Institucional
                    </label>
                    <input
                      type="email"
                      value={currentSiteInfo.email}
                      onChange={(e) => handleUpdateSiteInfoField('email', e.target.value)}
                      placeholder="contato@deolindapizzaria.com.br"
                      className="w-full px-4 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#E0D5C3] text-sm text-[#181513] focus:outline-none focus:ring-2 focus:ring-[#C24D2C]/30 focus:border-[#C24D2C]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#181513] uppercase tracking-wider mb-1.5">
                      Endereço (Rua e Número)
                    </label>
                    <input
                      type="text"
                      value={currentSiteInfo.address}
                      onChange={(e) => handleUpdateSiteInfoField('address', e.target.value)}
                      placeholder="Rua Santa Cruz, 232"
                      className="w-full px-4 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#E0D5C3] text-sm text-[#181513] focus:outline-none focus:ring-2 focus:ring-[#C24D2C]/30 focus:border-[#C24D2C]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#181513] uppercase tracking-wider mb-1.5">
                      Bairro
                    </label>
                    <input
                      type="text"
                      value={currentSiteInfo.addressNeighborhood}
                      onChange={(e) => handleUpdateSiteInfoField('addressNeighborhood', e.target.value)}
                      placeholder="Centro"
                      className="w-full px-4 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#E0D5C3] text-sm text-[#181513] focus:outline-none focus:ring-2 focus:ring-[#C24D2C]/30 focus:border-[#C24D2C]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#181513] uppercase tracking-wider mb-1.5">
                      Cidade e Estado (UF)
                    </label>
                    <input
                      type="text"
                      value={currentSiteInfo.addressCityState}
                      onChange={(e) => handleUpdateSiteInfoField('addressCityState', e.target.value)}
                      placeholder="Itu - SP"
                      className="w-full px-4 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#E0D5C3] text-sm text-[#181513] focus:outline-none focus:ring-2 focus:ring-[#C24D2C]/30 focus:border-[#C24D2C]"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-xs font-bold text-[#181513] uppercase tracking-wider mb-1.5 flex items-center justify-between">
                      <span>Link Oficial do Google Maps / Rotas GPS</span>
                      <a 
                        href={currentSiteInfo.mapsUrl} 
                        target="_blank" 
                        rel="noreferrer" 
                        className="text-[#C24D2C] hover:underline flex items-center gap-1 text-[11px] normal-case"
                      >
                        <ExternalLink className="w-3 h-3" /> Testar link no Maps
                      </a>
                    </label>
                    <input
                      type="url"
                      value={currentSiteInfo.mapsUrl}
                      onChange={(e) => handleUpdateSiteInfoField('mapsUrl', e.target.value)}
                      placeholder="https://maps.app.goo.gl/..."
                      className="w-full px-4 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#E0D5C3] text-sm text-[#181513] focus:outline-none focus:ring-2 focus:ring-[#C24D2C]/30 focus:border-[#C24D2C]"
                    />
                  </div>
                </div>

                <div className="pt-4 border-t border-[#F0EAE1] flex justify-end">
                  <button
                    type="button"
                    onClick={handleSaveSiteInfo}
                    disabled={isSavingSiteInfo}
                    className="px-6 py-2.5 rounded-2xl bg-[#C24D2C] hover:bg-[#A63A1E] text-white font-bold text-xs uppercase tracking-wider flex items-center gap-2 shadow-md cursor-pointer disabled:opacity-50"
                  >
                    {isSavingSiteInfo ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin text-[#E5A93C]" />
                        <span>Salvando...</span>
                      </>
                    ) : (
                      <>
                        <Save className="w-4 h-4 text-[#E5A93C]" />
                        <span>Salvar Dados de Contato</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}

            {/* Sub-Category 2: Informações de Início */}
            {siteInfoCategory === 'hero' && (
              <div className="bg-white rounded-3xl p-6 border border-[#E0D5C3] shadow-xs space-y-6">
                <div>
                  <h5 className="font-serif-italian text-lg font-bold text-[#181513] mb-1">
                    Informações de Início
                  </h5>
                  <p className="text-xs text-[#5C554E]">
                    Subtítulo principal exibido na página inicial do site.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-5">
                  <div>
                    <label className="block text-xs font-bold text-[#181513] uppercase tracking-wider mb-1.5">
                      Subtítulo Principal do Hero
                    </label>
                    <textarea
                      rows={3}
                      value={currentSiteInfo.heroSubtitle}
                      onChange={(e) => handleUpdateSiteInfoField('heroSubtitle', e.target.value)}
                      placeholder="Fermentação natural lenta de 72 horas e o fogo intenso da pedra vulcânica a 430 °C.&#10;&#10;Porque aqui não fazemos apenas pizza. Criamos experiências com o verdadeiro sabor da Itália. ❤️"
                      className="w-full px-4 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#E0D5C3] text-sm text-[#181513] focus:outline-none focus:ring-2 focus:ring-[#C24D2C]/30 focus:border-[#C24D2C]"
                    />
                  </div>
                </div>

                <div className="pt-4 border-t border-[#F0EAE1] flex justify-end">
                  <button
                    type="button"
                    onClick={handleSaveSiteInfo}
                    disabled={isSavingSiteInfo}
                    className="px-6 py-2.5 rounded-2xl bg-[#C24D2C] hover:bg-[#A63A1E] text-white font-bold text-xs uppercase tracking-wider flex items-center gap-2 shadow-md cursor-pointer disabled:opacity-50"
                  >
                    {isSavingSiteInfo ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin text-[#E5A93C]" />
                        <span>Salvando...</span>
                      </>
                    ) : (
                      <>
                        <Save className="w-4 h-4 text-[#E5A93C]" />
                        <span>Salvar Informações de Início</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}

            {/* Sub-Category 3: Nossa Tradição */}
            {siteInfoCategory === 'story' && (
              <div className="bg-white rounded-3xl p-6 border border-[#E0D5C3] shadow-xs space-y-6">
                <div>
                  <h5 className="font-serif-italian text-lg font-bold text-[#181513] mb-1">
                    Nossa Tradição
                  </h5>
                  <p className="text-xs text-[#5C554E]">
                    Foto ilustrativa, subtítulo e narrativa da tradição da casa.
                  </p>
                </div>

                {/* Foto da História da Nonna Deolinda */}
                <div className="p-4 sm:p-5 rounded-2xl bg-[#FAF7F2] border border-[#E0D5C3] space-y-4 shadow-xs">
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-5">
                    <div className="flex items-center gap-4">
                      <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-xl overflow-hidden border-2 border-white shadow-md shrink-0 bg-black/10">
                        <img
                          src={currentSiteInfo.storyImageUrl || "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80"}
                          alt="Foto da História da Nonna Deolinda"
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).src = "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80";
                          }}
                        />
                      </div>
                      <div className="space-y-1">
                        <span className="text-xs font-bold uppercase tracking-wider text-[#181513] block">
                          Foto da História da Nonna Deolinda
                        </span>
                        <p className="text-xs text-[#5C554E]">
                          Imagem que ilustra a tradição e a história da casa na seção "História".
                        </p>
                        <p className="text-[11px] text-[#C24D2C]">
                          Carregue de qualquer dispositivo (otimizada automaticamente para nuvem) ou informe uma URL externa.
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row items-center gap-2 w-full sm:w-auto shrink-0">
                      <label className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-[#C24D2C] hover:bg-[#A63A1E] text-white text-xs font-bold flex items-center justify-center gap-2 shadow-sm cursor-pointer transition-colors">
                        {isProcessingStoryImage ? (
                          <RefreshCw className="w-4 h-4 animate-spin" />
                        ) : (
                          <Upload className="w-4 h-4" />
                        )}
                        <span>{isProcessingStoryImage ? 'Otimizando...' : 'Carregar Foto'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              setIsProcessingStoryImage(true);
                              try {
                                const compressed = await compressImageForFirestore(file, 360000);
                                if (compressed) {
                                  handleUpdateSiteInfoField('storyImageUrl', compressed);
                                }
                              } catch {
                                setSiteInfoNotice({
                                  type: 'error',
                                  text: 'Erro ao processar a foto selecionada.'
                                });
                              } finally {
                                setIsProcessingStoryImage(false);
                                e.target.value = '';
                              }
                            }
                          }}
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => setShowStoryUrlInput((prev) => !prev)}
                        className="w-full sm:w-auto px-3.5 py-2.5 rounded-xl bg-white hover:bg-gray-50 border border-[#E0D5C3] text-xs font-semibold text-[#181513] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <ImageIcon className="w-3.5 h-3.5 text-[#C24D2C]" />
                        <span>URL Externa</span>
                      </button>
                    </div>
                  </div>

                  {showStoryUrlInput && (
                    <div className="pt-2 border-t border-[#E0D5C3]/70 flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        value={currentSiteInfo.storyImageUrl || ''}
                        onChange={(e) => handleUpdateSiteInfoField('storyImageUrl', e.target.value)}
                        placeholder="https://exemplo.com/foto-historia.jpg"
                        className="flex-1 px-3.5 py-2 rounded-xl bg-white border border-[#E0D5C3] text-xs text-[#181513] focus:outline-none focus:ring-2 focus:ring-[#C24D2C]/30"
                      />
                      <button
                        type="button"
                        onClick={() => setShowStoryUrlInput(false)}
                        className="px-3.5 py-2 rounded-xl bg-[#181513] text-white text-xs font-bold cursor-pointer"
                      >
                        Aplicar URL
                      </button>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="md:col-span-2">
                    <label className="block text-xs font-bold text-[#181513] uppercase tracking-wider mb-1.5">
                      Subtítulo da Seção História
                    </label>
                    <input
                      type="text"
                      value={currentSiteInfo.storySubtitle}
                      onChange={(e) => handleUpdateSiteInfoField('storySubtitle', e.target.value)}
                      placeholder="O legado napolitano cultivado através de quatro gerações."
                      className="w-full px-4 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#E0D5C3] text-sm text-[#181513]"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-xs font-bold text-[#181513] uppercase tracking-wider mb-1.5">
                      História
                    </label>
                    <textarea
                      rows={3}
                      value={currentSiteInfo.storyParagraph1}
                      onChange={(e) => handleUpdateSiteInfoField('storyParagraph1', e.target.value)}
                      placeholder="A história da nossa pizzaria começou nos becos ensolarados de Nápoles..."
                      className="w-full px-4 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#E0D5C3] text-sm text-[#181513]"
                    />
                  </div>
                </div>

                <div className="pt-4 border-t border-[#F0EAE1] flex justify-end">
                  <button
                    type="button"
                    onClick={handleSaveSiteInfo}
                    disabled={isSavingSiteInfo}
                    className="px-6 py-2.5 rounded-2xl bg-[#C24D2C] hover:bg-[#A63A1E] text-white font-bold text-xs uppercase tracking-wider flex items-center gap-2 shadow-md cursor-pointer disabled:opacity-50"
                  >
                    {isSavingSiteInfo ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin text-[#E5A93C]" />
                        <span>Salvando...</span>
                      </>
                    ) : (
                      <>
                        <Save className="w-4 h-4 text-[#E5A93C]" />
                        <span>Salvar História</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}

            {/* Sub-Category 4: Horários de Funcionamento */}
            {siteInfoCategory === 'hours' && (
              <div className="bg-white rounded-3xl p-6 border border-[#E0D5C3] shadow-xs space-y-6">
                <div>
                  <h5 className="font-serif-italian text-lg font-bold text-[#181513] mb-1">
                    Horários de Funcionamento
                  </h5>
                  <p className="text-xs text-[#5C554E]">
                    Configure os dias da semana e, logo abaixo de cada dia, o respectivo horário de funcionamento exibido no site.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {getWeeklyHoursFromSiteInfo(currentSiteInfo).map((entry, idx) => (
                    <div
                      key={entry.id}
                      className="p-4 rounded-2xl bg-[#FAF7F2] border border-[#E0D5C3] space-y-3"
                    >
                      <div>
                        <label className="block text-[11px] font-bold text-[#181513] uppercase tracking-wider mb-1">
                          Dia da Semana
                        </label>
                        <input
                          type="text"
                          value={entry.day}
                          onChange={(e) => handleUpdateWeeklyHourField(idx, 'day', e.target.value)}
                          placeholder="Ex: Segunda-feira"
                          className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#E0D5C3] text-sm font-semibold text-[#181513] focus:outline-none focus:ring-2 focus:ring-[#C24D2C]/25 focus:border-[#C24D2C]"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-[#5C554E] uppercase tracking-wider mb-1">
                          Horário de Funcionamento
                        </label>
                        <input
                          type="text"
                          value={entry.hours}
                          onChange={(e) => handleUpdateWeeklyHourField(idx, 'hours', e.target.value)}
                          placeholder="Ex: 18h00 às 23h30"
                          className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#E0D5C3] text-sm text-[#181513] focus:outline-none focus:ring-2 focus:ring-[#C24D2C]/25 focus:border-[#C24D2C]"
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="pt-2">
                  <label className="block text-xs font-bold text-[#181513] uppercase tracking-wider mb-1.5">
                    Resumo de Horários (Linha Única)
                  </label>
                  <input
                    type="text"
                    value={currentSiteInfo.openingHoursSummary}
                    onChange={(e) => handleUpdateSiteInfoField('openingHoursSummary', e.target.value)}
                    placeholder="Terça a Domingo das 18h às 23h30"
                    className="w-full px-4 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#E0D5C3] text-sm text-[#181513]"
                  />
                </div>

                <div className="pt-4 border-t border-[#F0EAE1] flex justify-end">
                  <button
                    type="button"
                    onClick={handleSaveSiteInfo}
                    disabled={isSavingSiteInfo}
                    className="px-6 py-2.5 rounded-2xl bg-[#C24D2C] hover:bg-[#A63A1E] text-white font-bold text-xs uppercase tracking-wider flex items-center gap-2 shadow-md cursor-pointer disabled:opacity-50"
                  >
                    {isSavingSiteInfo ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin text-[#E5A93C]" />
                        <span>Salvando...</span>
                      </>
                    ) : (
                      <>
                        <Save className="w-4 h-4 text-[#E5A93C]" />
                        <span>Salvar Horários de Funcionamento</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}

            {/* Sub-Category 5: Ambiente & Rodapé */}
            {siteInfoCategory === 'environment' && (
              <div className="bg-white rounded-3xl p-6 border border-[#E0D5C3] shadow-xs space-y-6">
                <div>
                  <h5 className="font-serif-italian text-lg font-bold text-[#181513] mb-1">
                    Ambiente & Rodapé
                  </h5>
                  <p className="text-xs text-[#5C554E]">
                    Textos da seção de localização e mensagem de copyright do rodapé do site.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-xs font-bold text-[#181513] uppercase tracking-wider mb-1.5">
                      Badge da Seção Localização
                    </label>
                    <input
                      type="text"
                      value={currentSiteInfo.locationBadge}
                      onChange={(e) => handleUpdateSiteInfoField('locationBadge', e.target.value)}
                      placeholder="Onde Nos Encontrar"
                      className="w-full px-4 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#E0D5C3] text-sm text-[#181513]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#181513] uppercase tracking-wider mb-1.5">
                      Título da Seção Localização
                    </label>
                    <input
                      type="text"
                      value={currentSiteInfo.locationTitle}
                      onChange={(e) => handleUpdateSiteInfoField('locationTitle', e.target.value)}
                      placeholder="Visite a Deolinda Pizzaria Napoletana"
                      className="w-full px-4 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#E0D5C3] text-sm text-[#181513]"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-xs font-bold text-[#181513] uppercase tracking-wider mb-1.5">
                      Subtítulo da Seção Localização
                    </label>
                    <textarea
                      rows={2}
                      value={currentSiteInfo.locationSubtitle}
                      onChange={(e) => handleUpdateSiteInfoField('locationSubtitle', e.target.value)}
                      placeholder="Um refúgio italiano aconchegante com aroma de lenha queimando..."
                      className="w-full px-4 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#E0D5C3] text-sm text-[#181513]"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-xs font-bold text-[#181513] uppercase tracking-wider mb-1.5">
                      Texto de Copyright do Rodapé
                    </label>
                    <input
                      type="text"
                      value={currentSiteInfo.footerCopyright}
                      onChange={(e) => handleUpdateSiteInfoField('footerCopyright', e.target.value)}
                      placeholder="Deolinda Pizzaria Napoletana. Fatta con amore, lievito madre e farina pura."
                      className="w-full px-4 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#E0D5C3] text-sm text-[#181513]"
                    />
                  </div>
                </div>

                <div className="pt-4 border-t border-[#F0EAE1] flex justify-end">
                  <button
                    type="button"
                    onClick={handleSaveSiteInfo}
                    disabled={isSavingSiteInfo}
                    className="px-6 py-2.5 rounded-2xl bg-[#C24D2C] hover:bg-[#A63A1E] text-white font-bold text-xs uppercase tracking-wider flex items-center gap-2 shadow-md cursor-pointer disabled:opacity-50"
                  >
                    {isSavingSiteInfo ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin text-[#E5A93C]" />
                        <span>Salvando...</span>
                      </>
                    ) : (
                      <>
                        <Save className="w-4 h-4 text-[#E5A93C]" />
                        <span>Salvar Ambiente & Rodapé</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}

          </div>
        )}

        {/* ========================================== */}
        {/* Tab 4: Branding & Logomarca Management     */}
        {/* ========================================== */}
        {activeTab === 'branding' && (
          <div className="flex-1 p-4 sm:p-6 overflow-y-auto bg-[#F4EFE6]">
            {/* Hidden file input for attached emblem direct upload */}
            <input
              ref={emblemFileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={async (e) => {
                if (e.target.files && e.target.files[0]) {
                  const file = e.target.files[0];
                  if (!file.type.startsWith('image/')) {
                    setEmblemNotice({ type: 'error', text: 'Selecione um arquivo de imagem válido (PNG, JPG, WebP ou SVG).' });
                    return;
                  }
                  try {
                    const compressed = await compressBrandImageForFirestore(file, 380000);
                    setEmblemPreview(compressed);
                    setEmblemBase64(compressed);
                    setEmblemNotice({ type: 'success', text: 'Imagem carregada e otimizada! Clique em "Salvar Imagem Anexa" para aplicar.' });
                  } catch {
                    setEmblemNotice({ type: 'error', text: 'Erro ao processar a imagem selecionada.' });
                  } finally {
                    e.target.value = '';
                  }
                }
              }}
            />

            <div className="max-w-4xl mx-auto space-y-6">

              {/* CARD 1: LOGOMARCA PRINCIPAL CIRCULAR */}
              <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#E0D5C3] shadow-sm">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-6 border-b border-[#EADFCF]">
                  <div>
                    <div className="flex items-center gap-2.5 mb-1.5">
                      <span className="p-2 rounded-xl bg-[#C24D2C]/10 text-[#C24D2C]">
                        <Camera className="w-5 h-5" />
                      </span>
                      <h4 className="font-serif-italian text-2xl font-bold text-[#181513]">
                        1. Logomarca Principal da Pizzaria (Circular)
                      </h4>
                    </div>
                    <p className="text-xs sm:text-sm text-[#5C554E]">
                      Insígnia circular oficial da Pizzaria Deolinda. Visível no topo do cabeçalho, no centro do hero e em documentos oficiais.
                    </p>
                  </div>

                  {onOpenLogoModal && (
                    <button
                      type="button"
                      onClick={() => onOpenLogoModal('logo')}
                      className="px-5 py-3 rounded-2xl bg-gradient-to-r from-[#C24D2C] to-[#E5A93C] hover:from-[#A63A1E] hover:to-[#D4982B] text-white font-bold text-xs sm:text-sm flex items-center gap-2 shadow-lg shadow-[#C24D2C]/25 transition-all hover:scale-105 active:scale-95 cursor-pointer shrink-0"
                    >
                      <Camera className="w-4 h-4 text-amber-200" />
                      <span>Alterar Logotipo Principal</span>
                    </button>
                  )}
                </div>

                {/* Previews Grid */}
                <div className="pt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Dark Theme Header Preview */}
                  <div className="bg-[#181513] rounded-2xl p-6 text-white border border-[#C24D2C]/30 flex flex-col items-center justify-center text-center shadow-md">
                    <span className="text-[10px] uppercase font-bold tracking-widest text-[#E5A93C] mb-4 bg-white/10 px-3 py-1 rounded-full">
                      Visualização no Fundo Escuro
                    </span>
                    <div className="flex items-center justify-center mb-3">
                      <div className="w-16 h-16 rounded-full bg-[#181513] border-2 border-[#E5A93C] p-1 flex items-center justify-center shadow-xl shadow-[#C24D2C]/40 overflow-hidden shrink-0">
                        <img
                          src={customLogoUrl || "/deolinda_logo.png"}
                          alt="Logomarca Deolinda Preview"
                          className="w-full h-full object-contain"
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).src = '/deolinda_logo.png';
                          }}
                        />
                      </div>
                    </div>
                    <span className="font-serif-italian text-lg font-bold text-[#FAF7F2] mb-0.5">Deolinda</span>
                    <span className="text-[10px] tracking-widest uppercase font-semibold text-[#E5A93C]/90 font-cinzel">Pizzaria Napoletana</span>
                  </div>

                  {/* Light Theme Document Preview */}
                  <div className="bg-[#FAF7F2] rounded-2xl p-6 text-[#181513] border border-[#E0D5C3] flex flex-col items-center justify-center text-center shadow-md">
                    <span className="text-[10px] uppercase font-bold tracking-widest text-[#C24D2C] mb-4 bg-[#C24D2C]/10 px-3 py-1 rounded-full">
                      Visualização em Fundo Claro
                    </span>
                    <div className="flex items-center justify-center mb-3">
                      <div className="w-16 h-16 rounded-2xl bg-white border border-[#E0D5C3] p-1.5 flex items-center justify-center shadow-sm overflow-hidden shrink-0">
                        <img
                          src={customLogoUrl || "/deolinda_logo.png"}
                          alt="Logomarca Deolinda Preview Claro"
                          className="w-full h-full object-contain"
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).src = '/deolinda_logo.png';
                          }}
                        />
                      </div>
                    </div>
                    <span className="font-serif-italian text-lg font-bold text-[#181513] mb-0.5">Deolinda</span>
                    <span className="text-[10px] tracking-widest uppercase font-semibold text-[#C24D2C] font-cinzel">Pizzaria Napoletana</span>
                  </div>
                </div>

                {/* Logo Size Tool inside Card 1 */}
                {(() => {
                  const effectiveMobileScale = normalizeLogoScale(
                    customMobileLogoScale !== undefined ? customMobileLogoScale : customLogoScale
                  );
                  const effectiveDesktopScale = normalizeLogoScale(customLogoScale);

                  return (
                    <div className="mt-6 p-4 rounded-2xl bg-[#FAF7F2] border border-[#EADFCF] space-y-4">
                      <div className="flex items-center gap-2">
                        <Maximize2 className="w-4 h-4 text-[#C24D2C]" />
                        <span className="text-xs sm:text-sm font-bold text-[#181513]">
                          Tamanho do Logotipo Principal
                        </span>
                      </div>

                      {/* Linha 1: Versão Computador */}
                      <div className="space-y-2.5 pt-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <Monitor className="w-3.5 h-3.5 text-[#C24D2C]" />
                            <span className="text-xs font-bold text-[#181513]">
                              Versão Computador
                            </span>
                            <span className="px-2.5 py-0.5 rounded-lg bg-[#C24D2C]/10 border border-[#C24D2C]/30 text-[#C24D2C] text-xs font-bold tabular-nums">
                              {effectiveDesktopScale}%
                            </span>
                          </div>

                          {effectiveDesktopScale !== DEFAULT_LOGO_SCALE && (
                            <button
                              type="button"
                              onClick={async () => {
                                showSavingToast('Restaurando tamanho padrão no computador...');
                                try {
                                  await saveLogoScaleToFirestore(DEFAULT_LOGO_SCALE);
                                  onLogoScaleUpdated?.(DEFAULT_LOGO_SCALE, { skipCloudSync: true });
                                  showFirestoreOutcomeToast(
                                    'Tamanho no computador restaurado para 100%!',
                                    'Tamanho restaurado localmente.'
                                  );
                                } catch (err: any) {
                                  showToastError(err?.message || 'Erro ao salvar tamanho do logotipo.');
                                }
                              }}
                              className="px-2.5 py-1 rounded-lg bg-white hover:bg-neutral-100 border border-[#E0D5C3] text-xs font-semibold text-[#5C554E] flex items-center gap-1 cursor-pointer"
                            >
                              <RotateCcw className="w-3 h-3" />
                              <span>Restaurar 100%</span>
                            </button>
                          )}
                        </div>

                        <div className="flex items-center gap-2.5">
                          <button
                            type="button"
                            disabled={effectiveDesktopScale <= MIN_LOGO_SCALE}
                            onClick={async () => {
                              const next = normalizeLogoScale(effectiveDesktopScale - 10);
                              onLogoScaleUpdated?.(next, { skipCloudSync: true });
                              try {
                                await saveLogoScaleToFirestore(next);
                                showFirestoreOutcomeToast(
                                  `Tamanho no computador ajustado para ${next}%!`,
                                  'Tamanho salvo localmente.'
                                );
                              } catch (err: any) {
                                showToastError(err?.message || 'Erro ao salvar tamanho do logotipo.');
                              }
                            }}
                            className="px-3 py-2 rounded-xl bg-white hover:bg-[#C24D2C] hover:text-white border border-[#E0D5C3] text-[#181513] text-xs font-bold flex items-center gap-1 transition-all cursor-pointer active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
                          >
                            <Minus className="w-3.5 h-3.5" />
                            <span>Diminuir</span>
                          </button>

                          <input
                            type="range"
                            min={MIN_LOGO_SCALE}
                            max={MAX_LOGO_SCALE}
                            step={5}
                            value={effectiveDesktopScale}
                            onChange={(e) => {
                              const next = normalizeLogoScale(e.target.value);
                              onLogoScaleUpdated?.(next, { skipCloudSync: false });
                            }}
                            aria-label="Ajustar tamanho do logotipo na versão computador"
                            className="flex-1 accent-[#C24D2C] cursor-pointer h-2 bg-[#E0D5C3] rounded-lg"
                          />

                          <button
                            type="button"
                            disabled={effectiveDesktopScale >= MAX_LOGO_SCALE}
                            onClick={async () => {
                              const next = normalizeLogoScale(effectiveDesktopScale + 10);
                              onLogoScaleUpdated?.(next, { skipCloudSync: true });
                              try {
                                await saveLogoScaleToFirestore(next);
                                showFirestoreOutcomeToast(
                                  `Tamanho no computador ajustado para ${next}%!`,
                                  'Tamanho salvo localmente.'
                                );
                              } catch (err: any) {
                                showToastError(err?.message || 'Erro ao salvar tamanho do logotipo.');
                              }
                            }}
                            className="px-3 py-2 rounded-xl bg-white hover:bg-[#C24D2C] hover:text-white border border-[#E0D5C3] text-[#181513] text-xs font-bold flex items-center gap-1 transition-all cursor-pointer active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Aumentar</span>
                          </button>
                        </div>

                        <div className="flex items-center justify-between text-[10px] text-[#7A7067] px-0.5">
                          <span>{MIN_LOGO_SCALE}% (Menor)</span>
                          <span>{DEFAULT_LOGO_SCALE}% (Padrão)</span>
                          <span>{MAX_LOGO_SCALE}% (Maior)</span>
                        </div>
                      </div>

                      {/* Linha 2: Versão Celular */}
                      <div className="space-y-2.5 pt-3 border-t border-[#EADFCF]">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <Smartphone className="w-3.5 h-3.5 text-[#C24D2C]" />
                            <span className="text-xs font-bold text-[#181513]">
                              Versão Celular
                            </span>
                            <span className="px-2.5 py-0.5 rounded-lg bg-[#C24D2C]/10 border border-[#C24D2C]/30 text-[#C24D2C] text-xs font-bold tabular-nums">
                              {effectiveMobileScale}%
                            </span>
                          </div>

                          {effectiveMobileScale !== DEFAULT_LOGO_SCALE && (
                            <button
                              type="button"
                              onClick={async () => {
                                showSavingToast('Restaurando tamanho padrão no celular...');
                                try {
                                  await saveMobileLogoScaleToFirestore(DEFAULT_LOGO_SCALE);
                                  onMobileLogoScaleUpdated?.(DEFAULT_LOGO_SCALE, { skipCloudSync: true });
                                  showFirestoreOutcomeToast(
                                    'Tamanho no celular restaurado para 100%!',
                                    'Tamanho restaurado localmente.'
                                  );
                                } catch (err: any) {
                                  showToastError(err?.message || 'Erro ao salvar tamanho do logotipo no celular.');
                                }
                              }}
                              className="px-2.5 py-1 rounded-lg bg-white hover:bg-neutral-100 border border-[#E0D5C3] text-xs font-semibold text-[#5C554E] flex items-center gap-1 cursor-pointer"
                            >
                              <RotateCcw className="w-3 h-3" />
                              <span>Restaurar 100%</span>
                            </button>
                          )}
                        </div>

                        <div className="flex items-center gap-2.5">
                          <button
                            type="button"
                            disabled={effectiveMobileScale <= MIN_LOGO_SCALE}
                            onClick={async () => {
                              const next = normalizeLogoScale(effectiveMobileScale - 10);
                              onMobileLogoScaleUpdated?.(next, { skipCloudSync: true });
                              try {
                                await saveMobileLogoScaleToFirestore(next);
                                showFirestoreOutcomeToast(
                                  `Tamanho no celular ajustado para ${next}%!`,
                                  'Tamanho salvo localmente.'
                                );
                              } catch (err: any) {
                                showToastError(err?.message || 'Erro ao salvar tamanho do logotipo no celular.');
                              }
                            }}
                            className="px-3 py-2 rounded-xl bg-white hover:bg-[#C24D2C] hover:text-white border border-[#E0D5C3] text-[#181513] text-xs font-bold flex items-center gap-1 transition-all cursor-pointer active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
                          >
                            <Minus className="w-3.5 h-3.5" />
                            <span>Diminuir</span>
                          </button>

                          <input
                            type="range"
                            min={MIN_LOGO_SCALE}
                            max={MAX_LOGO_SCALE}
                            step={5}
                            value={effectiveMobileScale}
                            onChange={(e) => {
                              const next = normalizeLogoScale(e.target.value);
                              onMobileLogoScaleUpdated?.(next, { skipCloudSync: false });
                            }}
                            aria-label="Ajustar tamanho do logotipo na versão celular"
                            className="flex-1 accent-[#C24D2C] cursor-pointer h-2 bg-[#E0D5C3] rounded-lg"
                          />

                          <button
                            type="button"
                            disabled={effectiveMobileScale >= MAX_LOGO_SCALE}
                            onClick={async () => {
                              const next = normalizeLogoScale(effectiveMobileScale + 10);
                              onMobileLogoScaleUpdated?.(next, { skipCloudSync: true });
                              try {
                                await saveMobileLogoScaleToFirestore(next);
                                showFirestoreOutcomeToast(
                                  `Tamanho no celular ajustado para ${next}%!`,
                                  'Tamanho salvo localmente.'
                                );
                              } catch (err: any) {
                                showToastError(err?.message || 'Erro ao salvar tamanho do logotipo no celular.');
                              }
                            }}
                            className="px-3 py-2 rounded-xl bg-white hover:bg-[#C24D2C] hover:text-white border border-[#E0D5C3] text-[#181513] text-xs font-bold flex items-center gap-1 transition-all cursor-pointer active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Aumentar</span>
                          </button>
                        </div>

                        <div className="flex items-center justify-between text-[10px] text-[#7A7067] px-0.5">
                          <span>{MIN_LOGO_SCALE}% (Menor)</span>
                          <span>{DEFAULT_LOGO_SCALE}% (Padrão)</span>
                          <span>{MAX_LOGO_SCALE}% (Maior)</span>
                        </div>
                      </div>
                    </div>
                  );
                })()}

                {/* Status info */}
                <div className="mt-4 p-4 rounded-2xl bg-[#FAF7F2] border border-[#EADFCF] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div className="text-xs text-[#5C554E] space-y-1">
                    <p className="font-bold text-[#181513] flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      Status: {customLogoUrl ? 'Logomarca personalizada ativa' : 'Logomarca padrão ativa'}
                    </p>
                    <p>Formatos suportados: PNG (fundo transparente recomendado), WebP, JPG ou SVG.</p>
                  </div>

                  {customLogoUrl && (
                    <div className="flex items-center gap-2">
                      {isConfirmingRestoreLogo ? (
                        <div className="flex items-center gap-2 animate-in fade-in">
                          <span className="text-xs text-rose-700 font-bold">Confirmar?</span>
                          <button
                            type="button"
                            onClick={async () => {
                              showSavingToast('Restaurando logomarca padrão no Firestore...');
                              try {
                                await saveLogoToFirestore(null, DEFAULT_LOGO_SCALE, DEFAULT_LOGO_SCALE);
                                if (onLogoUpdated) onLogoUpdated(null, { skipCloudSync: true });
                                if (onLogoScaleUpdated) onLogoScaleUpdated(DEFAULT_LOGO_SCALE, { skipCloudSync: true });
                                if (onMobileLogoScaleUpdated) onMobileLogoScaleUpdated(DEFAULT_LOGO_SCALE, { skipCloudSync: true });
                                showFirestoreOutcomeToast(
                                  'Logomarca padrão restaurada e salva no Firestore!',
                                  'Logomarca restaurada localmente.'
                                );
                              } catch (e: any) {
                                console.error(e);
                                showToastError(e?.message || 'Erro ao restaurar logomarca no Firestore.');
                              } finally {
                                setIsConfirmingRestoreLogo(false);
                              }
                            }}
                            className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-colors cursor-pointer"
                          >
                            Sim, Restaurar
                          </button>
                          <button
                            type="button"
                            onClick={() => setIsConfirmingRestoreLogo(false)}
                            className="px-2.5 py-1.5 rounded-xl bg-white hover:bg-neutral-100 text-[#5C554E] border border-[#E0D5C3] text-xs font-bold transition-colors cursor-pointer"
                          >
                            Cancelar
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setIsConfirmingRestoreLogo(true)}
                          className="px-3.5 py-2 rounded-xl bg-white hover:bg-rose-50 text-rose-700 border border-rose-300 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Restaurar Padrão</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* CARD 2: FERRAMENTA DE IMAGEM ANEXA */}
              <div className="bg-white rounded-3xl p-6 sm:p-8 border-2 border-[#E5A93C]/40 shadow-md relative overflow-hidden">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-6 border-b border-[#EADFCF]">
                  <div>
                    <div className="flex items-center gap-2.5 mb-1.5">
                      <span className="p-2 rounded-xl bg-gradient-to-br from-[#C24D2C] to-[#E5A93C] text-white shadow-sm">
                        <Layers className="w-5 h-5" />
                      </span>
                      <h4 className="font-serif-italian text-2xl font-bold text-[#181513]">
                        2. Ferramenta de Imagem Anexa (Cabeçalho & Início)
                      </h4>
                    </div>
                    <p className="text-xs sm:text-sm text-[#5C554E]">
                      Coloque uma imagem ou letreiro personalizado para ficar posicionada <strong>ao lado do logo do cabeçalho</strong> e <strong>embaixo do logo na página principal</strong>, preservando 100% da integridade visual e proporção original.
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setEmblemIsEnabled(!emblemIsEnabled)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
                        emblemIsEnabled
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                          : 'bg-neutral-100 text-neutral-600 border border-neutral-300'
                      }`}
                      title={emblemIsEnabled ? 'Imagem ativa no site' : 'Imagem ocultada temporariamente'}
                    >
                      {emblemIsEnabled ? <Eye className="w-4 h-4 text-emerald-600" /> : <EyeOff className="w-4 h-4 text-neutral-500" />}
                      <span>{emblemIsEnabled ? 'Ativado no Site' : 'Pausado / Oculto'}</span>
                    </button>
                  </div>
                </div>

                {/* Feedback Alert */}
                {emblemNotice && (
                  <div className={`mt-4 p-3.5 rounded-2xl text-xs flex items-center gap-2.5 animate-in fade-in ${
                    emblemNotice.type === 'success' 
                      ? 'bg-emerald-50 border border-emerald-300 text-emerald-800' 
                      : 'bg-rose-50 border border-rose-300 text-rose-800'
                  }`}>
                    {emblemNotice.type === 'success' ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                    )}
                    <span className="font-medium">{emblemNotice.text}</span>
                  </div>
                )}

                {/* Upload & Drag Drop Area */}
                <div className="pt-6 space-y-5">
                  <div
                    onDragEnter={(e) => { e.preventDefault(); setDragEmblemActive(true); }}
                    onDragLeave={(e) => { e.preventDefault(); setDragEmblemActive(false); }}
                    onDragOver={(e) => { e.preventDefault(); }}
                    onDrop={async (e) => {
                      e.preventDefault();
                      setDragEmblemActive(false);
                      if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                        const file = e.dataTransfer.files[0];
                        if (!file.type.startsWith('image/')) {
                          setEmblemNotice({ type: 'error', text: 'Selecione um arquivo de imagem válido (PNG, JPG, WebP ou SVG).' });
                          return;
                        }
                        try {
                          const compressed = await compressBrandImageForFirestore(file, 380000);
                          setEmblemPreview(compressed);
                          setEmblemBase64(compressed);
                          setEmblemNotice({ type: 'success', text: 'Imagem carregada e otimizada! Clique em "Salvar Imagem Anexa" para aplicar.' });
                        } catch {
                          setEmblemNotice({ type: 'error', text: 'Erro ao processar a imagem selecionada.' });
                        }
                      }
                    }}
                    className={`border-2 border-dashed rounded-3xl p-6 sm:p-8 text-center transition-all flex flex-col items-center justify-center gap-3 cursor-pointer ${
                      dragEmblemActive 
                        ? 'border-[#C24D2C] bg-[#C24D2C]/5 scale-[1.01]' 
                        : 'border-[#E0D5C3] hover:border-[#C24D2C]/60 bg-[#FAF7F2]'
                    }`}
                    onClick={() => emblemFileInputRef.current?.click()}
                  >
                    <div className="w-14 h-14 rounded-2xl bg-white border border-[#E0D5C3] shadow-sm flex items-center justify-center text-[#C24D2C]">
                      <Upload className="w-7 h-7" />
                    </div>
                    <div>
                      <p className="font-bold text-sm text-[#181513]">
                        Clique para selecionar ou arraste sua imagem aqui
                      </p>
                      <p className="text-xs text-[#5C554E] mt-1">
                        PNG com fundo transparente, WebP, SVG ou JPG (qualquer proporção horizontal ou emblema)
                      </p>
                    </div>
                  </div>

                  {/* URL Input and Paste Option */}
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-[#181513] flex items-center gap-1.5">
                      <ImageIcon className="w-4 h-4 text-[#C24D2C]" />
                      <span>Ou cole a URL direta de uma imagem da internet:</span>
                    </label>
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <input
                          type="text"
                          placeholder="https://exemplo.com/minha-imagem-ou-logo.png"
                          value={emblemUrlInput}
                          onChange={(e) => {
                            setEmblemUrlInput(e.target.value);
                            if (e.target.value.trim()) {
                              setEmblemPreview(e.target.value.trim());
                            }
                          }}
                          className="w-full px-4 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#E0D5C3] text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#C24D2C]/30 focus:border-[#C24D2C]"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            const text = await navigator.clipboard.readText();
                            if (text) {
                              setEmblemUrlInput(text);
                              setEmblemPreview(text);
                            }
                          } catch {}
                        }}
                        className="px-3.5 py-2.5 rounded-xl bg-white hover:bg-neutral-100 border border-[#E0D5C3] text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                        title="Colar da área de transferência"
                      >
                        <ClipboardPaste className="w-4 h-4 text-[#5C554E]" />
                        <span className="hidden sm:inline">Colar</span>
                      </button>
                    </div>
                  </div>

                  {/* Live Preview Area */}
                  {emblemPreview && (
                    <div className="p-4 sm:p-6 rounded-2xl bg-[#181513] text-white border border-[#C24D2C]/40 space-y-4 animate-in fade-in">
                      <div className="flex items-center justify-between border-b border-white/10 pb-3">
                        <span className="text-xs font-bold uppercase tracking-wider text-[#E5A93C] flex items-center gap-1.5">
                          <Eye className="w-4 h-4" />
                          <span>Pré-visualização da Imagem Anexa</span>
                        </span>
                        <span className="text-[10px] text-white/50">
                          Preserva proporção natural e 100% da integridade
                        </span>
                      </div>

                      {/* Header Lockup Simulation */}
                      <div className="p-3 rounded-xl bg-black/40 border border-white/5 flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-[#181513] border border-[#E5A93C] flex items-center justify-center p-0.5 overflow-hidden shrink-0">
                          <img
                            src={customLogoUrl || "/deolinda_logo.png"}
                            alt="Logo"
                            className="w-full h-full object-contain"
                            onError={(e) => {
                              (e.currentTarget as HTMLImageElement).src = '/deolinda_logo.png';
                            }}
                          />
                        </div>
                        <img
                          src={emblemPreview}
                          alt="Imagem anexa simulada"
                          className="h-9 w-auto max-w-[200px] object-contain filter drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)]"
                        />
                      </div>
                    </div>
                  )}

                  {/* Save and Remove Action Buttons */}
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3">
                    <div>
                      {emblemPreview && (
                        <button
                          type="button"
                          onClick={handleRemoveEmblemDirect}
                          disabled={isEmblemSaving}
                          className="px-4 py-2.5 rounded-xl bg-white hover:bg-rose-50 text-rose-700 border border-rose-300 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Remover Imagem Anexa</span>
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleSaveEmblemDirect}
                        disabled={isEmblemSaving || (!emblemPreview && !emblemUrlInput.trim())}
                        className="flex-1 sm:flex-none px-6 py-3 rounded-2xl bg-gradient-to-r from-[#C24D2C] to-[#E5A93C] hover:from-[#A63A1E] hover:to-[#D4982B] text-white text-xs sm:text-sm font-bold shadow-lg shadow-[#C24D2C]/30 hover:scale-105 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2 cursor-pointer"
                      >
                        {isEmblemSaving ? (
                          <>
                            <RefreshCw className="w-4 h-4 animate-spin" />
                            <span>Salvando na Nuvem...</span>
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="w-4 h-4" />
                            <span>Salvar Imagem Anexa</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Hidden file input for site background upload */}
              <input
                ref={bgFileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    await handleBackgroundFileSelect(file);
                    e.target.value = '';
                  }
                }}
              />

              {/* CARD 3: FOTO DE FUNDO & TRANSPARÊNCIA DO SITE */}
              <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#E0D5C3] shadow-sm space-y-6">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-5 border-b border-[#EADFCF]">
                  <div>
                    <div className="flex items-center gap-2.5 mb-1.5">
                      <span className="p-2 rounded-xl bg-[#C24D2C]/10 text-[#C24D2C]">
                        <ImageIcon className="w-5 h-5" />
                      </span>
                      <h4 className="font-serif-italian text-2xl font-bold text-[#181513]">
                        3. Foto de Fundo &amp; Transparência do Site
                      </h4>
                    </div>
                    <p className="text-xs sm:text-sm text-[#5C554E]">
                      Personalize a imagem exibida com transparência ao fundo de todas as páginas e regule o grau da transparência/visibilidade.
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setCurrentSiteInfo(prev => ({
                          ...prev,
                          backgroundImageUrl: DEFAULT_BACKGROUND_IMAGE_URL,
                          backgroundOpacity: DEFAULT_BACKGROUND_OPACITY
                        }));
                        setBgUrlInput('');
                      }}
                      className="px-3.5 py-2 rounded-xl bg-[#FAF7F2] hover:bg-[#F0EAE1] border border-[#E0D5C3] text-xs font-bold text-[#181513] flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5 text-[#C24D2C]" />
                      <span>Restaurar Padrão</span>
                    </button>
                  </div>
                </div>

                {/* Upload & Drag Drop */}
                <div
                  onDragEnter={(e) => { e.preventDefault(); setDragBgActive(true); }}
                  onDragLeave={(e) => { e.preventDefault(); setDragBgActive(false); }}
                  onDragOver={(e) => { e.preventDefault(); }}
                  onDrop={async (e) => {
                    e.preventDefault();
                    setDragBgActive(false);
                    const file = e.dataTransfer.files?.[0];
                    if (file) {
                      await handleBackgroundFileSelect(file);
                    }
                  }}
                  onClick={() => bgFileInputRef.current?.click()}
                  className={`border-2 border-dashed rounded-3xl p-6 text-center transition-all flex flex-col items-center justify-center gap-2.5 cursor-pointer ${
                    dragBgActive
                      ? 'border-[#C24D2C] bg-[#C24D2C]/5 scale-[1.01]'
                      : 'border-[#E0D5C3] hover:border-[#C24D2C]/60 bg-[#FAF7F2]'
                  }`}
                >
                  <div className="w-12 h-12 rounded-2xl bg-white border border-[#E0D5C3] shadow-sm flex items-center justify-center text-[#C24D2C]">
                    {isProcessingBgImage ? <RefreshCw className="w-6 h-6 animate-spin" /> : <Upload className="w-6 h-6" />}
                  </div>
                  <p className="font-bold text-sm text-[#181513]">
                    {isProcessingBgImage ? 'Otimizando imagem para o Firestore...' : 'Clique para selecionar ou arraste a nova foto de fundo'}
                  </p>
                  <p className="text-xs text-[#5C554E]">
                    JPG, PNG ou WebP (otimizada automaticamente para sincronizar entre dispositivos)
                  </p>
                </div>

                {/* URL Input */}
                <div className="space-y-2">
                  <label className="text-xs font-bold text-[#181513] flex items-center gap-1.5">
                    <ImageIcon className="w-4 h-4 text-[#C24D2C]" />
                    <span>Ou informe a URL da imagem de fundo:</span>
                  </label>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      placeholder="/assets/aistudio/... ou https://exemplo.com/fundo.jpg"
                      value={activeBgPreviewUrl}
                      onChange={(e) => {
                        setBgUrlInput(e.target.value);
                        handleUpdateSiteInfoField('backgroundImageUrl', e.target.value);
                      }}
                      className="flex-1 px-4 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#E0D5C3] text-xs sm:text-sm text-[#181513] focus:outline-none focus:ring-2 focus:ring-[#C24D2C]/30 focus:border-[#C24D2C]"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          const text = await navigator.clipboard.readText();
                          if (text) {
                            setBgUrlInput(text);
                            handleUpdateSiteInfoField('backgroundImageUrl', text);
                          }
                        } catch {}
                      }}
                      className="px-3.5 py-2.5 rounded-xl bg-white hover:bg-neutral-100 border border-[#E0D5C3] text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <ClipboardPaste className="w-4 h-4 text-[#5C554E]" />
                      <span>Colar</span>
                    </button>
                  </div>
                </div>

                {/* Transparency / Opacity Slider */}
                <div className="p-5 rounded-2xl bg-[#FAF7F2] border border-[#E0D5C3] space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <label className="text-xs font-bold uppercase tracking-wider text-[#181513] flex items-center gap-2">
                        <SlidersHorizontal className="w-4 h-4 text-[#C24D2C]" />
                        <span>Grau da Transparência (Opacidade da Imagem de Fundo)</span>
                      </label>
                      <p className="text-[11px] text-[#5C554E] mt-0.5">
                        0% oculta a foto; 15% a 25% mantém leitura ideal; 100% exibe a foto totalmente nítida.
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={activeBgOpacity}
                        onChange={(e) => {
                          const v = Math.max(0, Math.min(100, Number(e.target.value) || 0));
                          handleUpdateSiteInfoField('backgroundOpacity', v);
                        }}
                        className="w-16 px-2.5 py-1.5 rounded-xl bg-white border border-[#E0D5C3] text-center text-sm font-extrabold text-[#C24D2C] tabular-nums"
                      />
                      <span className="text-xs font-bold text-[#5C554E]">%</span>
                    </div>
                  </div>

                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={1}
                    value={activeBgOpacity}
                    onChange={(e) => handleUpdateSiteInfoField('backgroundOpacity', Number(e.target.value))}
                    className="w-full accent-[#C24D2C] cursor-pointer"
                  />

                  <div className="flex items-center justify-between text-[11px] text-[#8C827A] font-medium">
                    <span>0% (Invisível)</span>
                    <span>15% (Sutil recomendado)</span>
                    <span>50% (Médio)</span>
                    <span>100% (Intenso)</span>
                  </div>
                </div>

                {/* Live Preview in Light & Dark Themes */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="relative rounded-2xl overflow-hidden border border-[#E0D5C3] bg-white p-6 min-h-[150px] flex flex-col items-center justify-center text-center shadow-xs">
                    {activeBgPreviewUrl && activeBgOpacity > 0 && (
                      <div
                        className="absolute inset-0 bg-cover bg-center pointer-events-none transition-opacity duration-200"
                        style={{
                          backgroundImage: `url("${activeBgPreviewUrl.replace(/["\\]/g, '\\$&')}")`,
                          opacity: activeBgOpacity / 100
                        }}
                      />
                    )}
                    <div className="relative z-10 space-y-1">
                      <span className="text-[10px] uppercase font-bold tracking-widest text-[#C24D2C] bg-white/85 px-2.5 py-0.5 rounded-full border border-[#E0D5C3]">
                        Prévia no Tema Claro ({activeBgOpacity}%)
                      </span>
                      <p className="font-serif-italian text-lg font-bold text-[#181513] pt-1">
                        Deolinda Pizzaria Napoletana
                      </p>
                      <p className="text-xs text-[#4A423B]">
                        Fermentação natural lenta de 72 horas
                      </p>
                    </div>
                  </div>

                  <div className="relative rounded-2xl overflow-hidden border border-[#C24D2C]/30 bg-[#12100E] p-6 min-h-[150px] flex flex-col items-center justify-center text-center shadow-xs">
                    {activeBgPreviewUrl && activeBgOpacity > 0 && (
                      <div
                        className="absolute inset-0 bg-cover bg-center pointer-events-none transition-opacity duration-200"
                        style={{
                          backgroundImage: `url("${activeBgPreviewUrl.replace(/["\\]/g, '\\$&')}")`,
                          opacity: activeBgOpacity / 100
                        }}
                      />
                    )}
                    <div className="relative z-10 space-y-1">
                      <span className="text-[10px] uppercase font-bold tracking-widest text-[#E5A93C] bg-black/55 px-2.5 py-0.5 rounded-full border border-white/10">
                        Prévia no Tema Escuro ({activeBgOpacity}%)
                      </span>
                      <p className="font-serif-italian text-lg font-bold text-[#FAF7F2] pt-1">
                        Deolinda Pizzaria Napoletana
                      </p>
                      <p className="text-xs text-[#D6CEC5]">
                        Fermentação natural lenta de 72 horas
                      </p>
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
                  <div>
                    {activeBgPreviewUrl && (
                      <button
                        type="button"
                        onClick={() => {
                          setBgUrlInput('');
                          handleUpdateSiteInfoField('backgroundImageUrl', '');
                        }}
                        className="px-4 py-2.5 rounded-xl bg-white hover:bg-rose-50 text-rose-700 border border-rose-300 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Remover Foto de Fundo</span>
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={handleSaveSiteInfo}
                    disabled={isSavingSiteInfo}
                    className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-gradient-to-r from-[#C24D2C] to-[#E5A93C] hover:from-[#A63A1E] hover:to-[#D4982B] text-white text-xs sm:text-sm font-bold shadow-lg shadow-[#C24D2C]/25 hover:scale-105 active:scale-95 disabled:opacity-50 transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {isSavingSiteInfo ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>Salvando no Firestore...</span>
                      </>
                    ) : (
                      <>
                        <Save className="w-4 h-4" />
                        <span>Salvar Fundo e Transparência</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

            </div>
          </div>
        )}

        {/* ========================================== */}
        {/* Tab 5: Segurança & Senha de Acesso ADM     */}
        {/* ========================================== */}
        {activeTab === 'security' && (
          <div className="flex-1 p-4 sm:p-6 overflow-y-auto bg-[#F4EFE6] space-y-6">
            
            {/* Feedback Alert */}
            {passwordNotice && (
              <div className={`p-4 rounded-2xl text-xs sm:text-sm font-semibold flex items-center gap-2.5 animate-in fade-in ${
                passwordNotice.type === 'success'
                  ? 'bg-emerald-100 border border-emerald-300 text-emerald-900'
                  : 'bg-rose-100 border border-rose-300 text-rose-900'
              }`}>
                {passwordNotice.type === 'success' ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                ) : (
                  <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
                )}
                <span>{passwordNotice.text}</span>
              </div>
            )}

            {/* Header Banner */}
            <div className="bg-white rounded-3xl p-5 sm:p-6 border border-[#E0D5C3] shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-2xl bg-[#C24D2C]/10 border border-[#C24D2C]/30 flex items-center justify-center text-[#C24D2C] shrink-0">
                  <ShieldCheck className="w-6 h-6 text-[#C24D2C]" />
                </div>
                <div>
                  <h4 className="font-serif-italian text-xl font-bold text-[#181513]">
                    Segurança & Senha de Acesso ADM
                  </h4>
                  <p className="text-xs text-[#5C554E] mt-1 max-w-2xl leading-relaxed">
                    Altere a senha ou PIN de acesso à área administrativa. A nova senha é salva no Cloud Firestore e sincronizada instantaneamente entre todos os dispositivos da gerência.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold border border-emerald-300">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span>Proteção Ativa</span>
                </span>
              </div>
            </div>

            {/* Grid Layout: Form and Info */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              
              {/* Left Column: Change Password Form (7 cols) */}
              <div className="lg:col-span-7 bg-white rounded-3xl p-6 sm:p-7 border border-[#E0D5C3] shadow-xs space-y-5">
                <div className="border-b border-[#E0D5C3] pb-4">
                  <h5 className="font-bold text-base text-[#181513] flex items-center gap-2">
                    <KeyRound className="w-4 h-4 text-[#C24D2C]" />
                    <span>Definir Nova Senha de Acesso</span>
                  </h5>
                  <p className="text-xs text-[#5C554E] mt-0.5">
                    Preencha os campos para atualizar as credenciais de entrada no painel.
                  </p>
                </div>

                <form onSubmit={handleSaveAdminPassword} className="space-y-4">
                  {/* Senha Atual */}
                  <div>
                    <label className="block text-xs font-bold text-[#181513] mb-1.5">
                      Senha Atual *
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-[#8C827A] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type={showCurrentPassword ? "text" : "password"}
                        required
                        value={currentPasswordInput}
                        onChange={(e) => setCurrentPasswordInput(e.target.value)}
                        placeholder="Digite a senha atual"
                        className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#E0D5C3] text-xs sm:text-sm text-[#181513] focus:outline-none focus:ring-2 focus:ring-[#C24D2C]/30 focus:border-[#C24D2C]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#8C827A] hover:text-[#181513] transition-colors cursor-pointer"
                        title={showCurrentPassword ? "Ocultar" : "Exibir"}
                      >
                        {showCurrentPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Nova Senha */}
                  <div>
                    <label className="block text-xs font-bold text-[#181513] mb-1.5">
                      Nova Senha de Acesso *
                    </label>
                    <div className="relative">
                      <KeyRound className="w-4 h-4 text-[#C24D2C] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type={showNewPassword ? "text" : "password"}
                        required
                        value={newPasswordInput}
                        onChange={(e) => setNewPasswordInput(e.target.value)}
                        placeholder="Mínimo 4 caracteres (letras, números ou símbolos)"
                        className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#E0D5C3] text-xs sm:text-sm text-[#181513] focus:outline-none focus:ring-2 focus:ring-[#C24D2C]/30 focus:border-[#C24D2C]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPassword(!showNewPassword)}
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#8C827A] hover:text-[#181513] transition-colors cursor-pointer"
                        title={showNewPassword ? "Ocultar" : "Exibir"}
                      >
                        {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    <p className="text-[11px] text-[#8C827A] mt-1">
                      Você pode usar um PIN numérico (ex: 2026) ou uma senha alfanumérica (ex: Deolinda@2026).
                    </p>
                  </div>

                  {/* Confirmar Nova Senha */}
                  <div>
                    <label className="block text-xs font-bold text-[#181513] mb-1.5">
                      Confirmar a Nova Senha *
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-[#8C827A] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type={showConfirmPassword ? "text" : "password"}
                        required
                        value={confirmPasswordInput}
                        onChange={(e) => setConfirmPasswordInput(e.target.value)}
                        placeholder="Digite novamente a nova senha para confirmação"
                        className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#E0D5C3] text-xs sm:text-sm text-[#181513] focus:outline-none focus:ring-2 focus:ring-[#C24D2C]/30 focus:border-[#C24D2C]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#8C827A] hover:text-[#181513] transition-colors cursor-pointer"
                        title={showConfirmPassword ? "Ocultar" : "Exibir"}
                      >
                        {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="pt-3 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-[#E0D5C3]">
                    <span className="text-[11px] text-[#5C554E]">
                      A alteração tem efeito imediato em todos os navegadores.
                    </span>

                    <button
                      type="submit"
                      disabled={isSavingPassword || !newPasswordInput.trim() || !confirmPasswordInput.trim()}
                      className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#C24D2C] to-[#E5A93C] hover:from-[#A63A1E] hover:to-[#D4982B] text-white text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 shadow-md shadow-[#C24D2C]/20 hover:scale-105 active:scale-95 disabled:opacity-50 transition-all cursor-pointer"
                    >
                      {isSavingPassword ? (
                        <>
                          <RefreshCw className="w-4 h-4 animate-spin" />
                          <span>Gravando Senha...</span>
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Salvar Nova Senha</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>

              {/* Right Column: Information, Security Guidelines & Reset (5 cols) */}
              <div className="lg:col-span-5 space-y-4">
                
                {/* Status Card */}
                <div className="bg-white rounded-3xl p-5 sm:p-6 border border-[#E0D5C3] shadow-xs space-y-3.5">
                  <h5 className="font-bold text-sm text-[#181513] flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    <span>Status da Autenticação</span>
                  </h5>

                  <div className="p-3.5 rounded-2xl bg-[#FAF7F2] border border-[#E0D5C3] space-y-2 text-xs">
                    <div className="flex justify-between items-center py-1 border-b border-[#E0D5C3]/60">
                      <span className="text-[#5C554E]">Configuração atual:</span>
                      <span className="font-bold text-[#181513]">
                        Senha Criptografada Ativa
                      </span>
                    </div>
                    <div className="flex justify-between items-center py-1 border-b border-[#E0D5C3]/60">
                      <span className="text-[#5C554E]">Armazenamento:</span>
                      <span className="font-semibold text-emerald-700 flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                        <span>Hash Scrypt no Servidor</span>
                      </span>
                    </div>
                    <div className="flex justify-between items-center py-1">
                      <span className="text-[#5C554E]">Sessão ao fechar:</span>
                      <span className="font-bold text-[#C24D2C]">Revogada automaticamente</span>
                    </div>
                  </div>

                  <div className="space-y-2 text-xs text-[#5C554E] leading-relaxed">
                    <p className="flex items-start gap-1.5">
                      <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                      <span>Quando você fecha a Área do ADM, o token da sessão é encerrado no servidor exigindo senha novamente.</span>
                    </p>
                    <p className="flex items-start gap-1.5">
                      <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                      <span>Tentativas consecutivas incorretas são limitadas automaticamente contra ataques de força bruta.</span>
                    </p>
                  </div>
                </div>

                {/* Security Policy Card */}
                <div className="bg-white rounded-3xl p-5 border border-[#E0D5C3] shadow-xs space-y-3">
                  <div className="flex items-center gap-2 text-[#8C827A]">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    <h5 className="font-bold text-xs text-[#181513] uppercase tracking-wider">
                      Segurança de Acesso
                    </h5>
                  </div>
                  <p className="text-xs text-[#5C554E] leading-relaxed">
                    Por segurança, não existe senha padrão de fábrica compartilhada. Caso deseje definir uma senha fixa de ambiente, configure a variável <code className="px-1.5 py-0.5 rounded bg-[#FAF7F2] border border-[#E0D5C3] font-mono text-[11px]">ADMIN_PASSCODE</code> no painel de Secrets.
                  </p>
                </div>

              </div>

            </div>

          </div>
        )}

      </div>

      {/* ========================================== */}
      {/* Category / Menu Buttons Management Modal   */}
      {/* ========================================== */}
      {isCategoryModalOpen && (
        <div className="fixed inset-0 z-[9000] bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200">
          <div className="bg-[#FAF7F2] rounded-3xl w-full max-w-2xl max-h-[92vh] shadow-2xl flex flex-col overflow-hidden border border-[#E0D5C3]">
            
            {/* Modal Header */}
            <div className="p-4 sm:p-5 bg-[#181513] text-white flex items-center justify-between border-b border-[#C24D2C]/40 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-[#C24D2C] flex items-center justify-center text-white shadow-md">
                  <Tag className="w-5 h-5 text-[#E5A93C]" />
                </div>
                <div>
                  <h4 className="font-serif-italian text-lg sm:text-xl font-bold text-white flex items-center gap-2">
                    <span>Editar Botões do Cardápio</span>
                    <span className="text-xs bg-[#E5A93C]/20 text-[#E5A93C] font-sans px-2 py-0.5 rounded-full border border-[#E5A93C]/40">
                      {currentCategories.length} categorias
                    </span>
                  </h4>
                  <p className="text-xs text-white/70">
                    Acrescente, exclua, reordene ou edite os botões de filtro do cardápio.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsCategoryModalOpen(false);
                  setEditingCategory(null);
                  setConfirmDeleteCatId(null);
                }}
                className="p-1.5 rounded-full text-white/60 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                aria-label="Fechar"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Scrollable Body */}
            <div className="p-4 sm:p-6 overflow-y-auto space-y-6 flex-grow">
              
              {/* Notice / Status */}
              {menuNotice && (
                <div className={`p-3.5 rounded-2xl flex items-center gap-2.5 text-xs font-semibold ${
                  menuNotice.type === 'success'
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                    : 'bg-red-50 text-red-800 border border-red-200'
                }`}>
                  {menuNotice.type === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                  )}
                  <span>{menuNotice.text}</span>
                </div>
              )}

              {/* Informative Explanation */}
              <div className="p-3.5 rounded-2xl bg-[#E5A93C]/10 border border-[#E5A93C]/30 text-xs text-[#5C554E] flex items-start gap-2.5">
                <Info className="w-4 h-4 text-[#8C5E14] shrink-0 mt-0.5" />
                <p>
                  Estes botões aparecem no topo da página de cardápio do site para os clientes escolherem os tipos de produtos (ex: Entradas, Pizzas Napoletanas, Sobremesas, Bebidas).
                </p>
              </div>

              {/* Form: Add or Edit Category */}
              <form onSubmit={handleSaveCategory} className="bg-white rounded-2xl p-4 sm:p-5 border border-[#E0D5C3] shadow-xs space-y-4">
                <div className="flex items-center justify-between border-b border-[#E0D5C3] pb-2.5">
                  <h5 className="font-bold text-sm text-[#181513] flex items-center gap-2">
                    {editingCategory ? (
                      <>
                        <Edit3 className="w-4 h-4 text-[#C24D2C]" />
                        <span>Editando Botão: <strong className="text-[#C24D2C]">{editingCategory.label}</strong></span>
                      </>
                    ) : (
                      <>
                        <Plus className="w-4 h-4 text-[#C24D2C]" />
                        <span>Acrescentar Novo Botão ao Cardápio</span>
                      </>
                    )}
                  </h5>
                  {editingCategory && (
                    <button
                      type="button"
                      onClick={handleOpenAddCategory}
                      className="text-xs text-[#5C554E] hover:text-[#181513] underline font-medium cursor-pointer"
                    >
                      Cancelar Edição
                    </button>
                  )}
                </div>

                {categoryFormError && (
                  <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 text-red-500" />
                    <span>{categoryFormError}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {/* Category Name */}
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-[#181513] mb-1">
                      Nome do Botão *
                    </label>
                    <input
                      type="text"
                      required
                      value={categoryFormData.label}
                      onChange={(e) => setCategoryFormData({ ...categoryFormData, label: e.target.value })}
                      placeholder="Ex: Entradas, Pizzas Napoletanas, Sobremesas"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#E0D5C3] text-xs sm:text-sm text-[#181513] focus:outline-none focus:ring-2 focus:ring-[#C24D2C]/30 focus:border-[#C24D2C]"
                    />
                  </div>

                  {/* Emoji / Icon */}
                  <div>
                    <label className="block text-xs font-bold text-[#181513] mb-1">
                      Ícone / Emoji
                    </label>
                    <input
                      type="text"
                      value={categoryFormData.icon}
                      onChange={(e) => setCategoryFormData({ ...categoryFormData, icon: e.target.value })}
                      placeholder="🍕"
                      maxLength={4}
                      className="w-full px-3.5 py-2.5 text-center text-lg rounded-xl bg-[#FAF7F2] border border-[#E0D5C3] text-[#181513] focus:outline-none focus:ring-2 focus:ring-[#C24D2C]/30 focus:border-[#C24D2C]"
                    />
                  </div>
                </div>

                {/* Quick Emoji Selector */}
                <div>
                  <span className="block text-[11px] font-semibold text-[#8C827A] mb-1.5">
                    Sugestões de Ícones rápidos:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {['🍕', '✨', '🫒', '🍰', '🍷', '🥗', '🥖', '🧀', '🍺', '🍹', '🍝', '🌿', '🔥', '🏆', '🥟', '☕'].map((emoji) => (
                      <button
                        key={emoji}
                        type="button"
                        onClick={() => setCategoryFormData({ ...categoryFormData, icon: emoji })}
                        className={`w-8 h-8 rounded-lg text-sm flex items-center justify-center transition-all cursor-pointer ${
                          categoryFormData.icon === emoji
                            ? 'bg-[#181513] text-white scale-110 shadow-sm'
                            : 'bg-[#FAF7F2] hover:bg-[#EAE4D9] border border-[#E0D5C3]'
                        }`}
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Optional Custom Slug */}
                <div>
                  <label className="block text-[11px] font-semibold text-[#8C827A] mb-1">
                    Identificador Técnico (Opcional - gerado automaticamente se vazio):
                  </label>
                  <input
                    type="text"
                    value={categoryFormData.id}
                    onChange={(e) => setCategoryFormData({ ...categoryFormData, id: e.target.value })}
                    placeholder="ex: especiais, entradas, calzones"
                    className="w-full px-3 py-2 rounded-xl bg-[#FAF7F2] border border-[#E0D5C3] text-xs text-[#5C554E] font-mono focus:outline-none focus:ring-2 focus:ring-[#C24D2C]/30"
                  />
                </div>

                {/* Submit Button */}
                <div className="flex items-center justify-end gap-2 pt-2">
                  {editingCategory && (
                    <button
                      type="button"
                      onClick={handleOpenAddCategory}
                      className="px-4 py-2 rounded-xl border border-[#E0D5C3] text-xs font-semibold text-[#5C554E] hover:bg-[#FAF7F2] transition-colors cursor-pointer"
                    >
                      Cancelar
                    </button>
                  )}
                  <button
                    type="submit"
                    disabled={isSavingCategory}
                    className="px-5 py-2.5 rounded-xl bg-[#C24D2C] hover:bg-[#A63A1E] text-white text-xs font-bold uppercase tracking-wider flex items-center gap-2 shadow-md shadow-[#C24D2C]/30 hover:scale-105 active:scale-95 transition-all cursor-pointer disabled:opacity-50"
                  >
                    {isSavingCategory ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        <span>Salvando...</span>
                      </>
                    ) : editingCategory ? (
                      <>
                        <Save className="w-3.5 h-3.5 text-[#E5A93C]" />
                        <span>Salvar Alterações</span>
                      </>
                    ) : (
                      <>
                        <Plus className="w-3.5 h-3.5 text-[#E5A93C]" />
                        <span>Acrescentar Botão</span>
                      </>
                    )}
                  </button>
                </div>
              </form>

              {/* List of Current Categories */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h5 className="font-bold text-sm text-[#181513] flex items-center gap-2">
                    <SlidersHorizontal className="w-4 h-4 text-[#C24D2C]" />
                    <span>Lista de Botões Cadastrados ({currentCategories.length})</span>
                  </h5>
                  <span className="text-[11px] text-[#8C827A]">
                    Use as setas ↑ ↓ para reordenar
                  </span>
                </div>

                <div className="space-y-2">
                  {currentCategories.map((cat, index) => {
                    const itemCount = currentMenuItems.filter(i => i.category === cat.id).length;
                    const isDeletingThis = confirmDeleteCatId === cat.id;

                    return (
                      <div
                        key={cat.id}
                        className={`p-3.5 rounded-2xl border transition-all ${
                          editingCategory?.id === cat.id
                            ? 'bg-[#E5A93C]/10 border-[#E5A93C] ring-2 ring-[#E5A93C]/30'
                            : 'bg-white border-[#E0D5C3] hover:border-[#C24D2C]/40'
                        }`}
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          
                          {/* Left: Drag / Order Controls & Info */}
                          <div className="flex items-center gap-3">
                            {/* Reorder Buttons */}
                            <div className="flex flex-col gap-1">
                              <button
                                type="button"
                                disabled={index === 0 || isSavingCategory}
                                onClick={() => handleMoveCategory(index, 'up')}
                                title="Mover para cima"
                                className="w-6 h-6 rounded-md bg-[#FAF7F2] hover:bg-[#EAE4D9] text-[#181513] disabled:opacity-20 flex items-center justify-center transition-colors cursor-pointer disabled:cursor-not-allowed border border-[#E0D5C3]"
                              >
                                <ArrowUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={index === currentCategories.length - 1 || isSavingCategory}
                                onClick={() => handleMoveCategory(index, 'down')}
                                title="Mover para baixo"
                                className="w-6 h-6 rounded-md bg-[#FAF7F2] hover:bg-[#EAE4D9] text-[#181513] disabled:opacity-20 flex items-center justify-center transition-colors cursor-pointer disabled:cursor-not-allowed border border-[#E0D5C3]"
                              >
                                <ArrowDown className="w-3.5 h-3.5" />
                              </button>
                            </div>

                            {/* Icon & Label */}
                            <div className="flex items-center gap-2.5">
                              <span className="w-10 h-10 rounded-xl bg-[#FAF7F2] border border-[#E0D5C3] flex items-center justify-center text-xl shrink-0 shadow-xs">
                                {cat.icon || '🍕'}
                              </span>
                              <div>
                                <h6 className="font-bold text-sm text-[#181513] leading-tight">
                                  {cat.label}
                                </h6>
                                <div className="flex items-center gap-2 text-[11px] text-[#8C827A] mt-0.5">
                                  <span className="font-mono bg-gray-100 px-1.5 py-0.5 rounded text-[10px]">
                                    id: {cat.id}
                                  </span>
                                  <span>•</span>
                                  <span className="font-medium text-[#C24D2C]">
                                    {itemCount} {itemCount === 1 ? 'prato vinculado' : 'pratos vinculados'}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* Right: Action Buttons */}
                          <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                            {isDeletingThis ? (
                              <div className="flex items-center gap-2 bg-red-50 p-1.5 rounded-xl border border-red-200 animate-in fade-in">
                                <span className="text-[11px] text-red-700 font-bold px-1">
                                  Excluir mesmo?
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteCategory(cat.id, cat.label)}
                                  disabled={isSavingCategory}
                                  className="px-2.5 py-1 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition-colors cursor-pointer flex items-center gap-1 shadow-xs"
                                >
                                  {isSavingCategory ? <RefreshCw className="w-3 h-3 animate-spin" /> : <Check className="w-3 h-3" />}
                                  <span>Sim</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteCatId(null)}
                                  className="px-2 py-1 rounded-lg bg-gray-200 hover:bg-gray-300 text-gray-700 text-xs font-semibold transition-colors cursor-pointer"
                                >
                                  Não
                                </button>
                              </div>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleOpenEditCategory(cat)}
                                  className="px-3 py-1.5 rounded-xl bg-[#FAF7F2] hover:bg-[#EAE4D9] text-[#181513] border border-[#E0D5C3] text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                                >
                                  <Edit3 className="w-3.5 h-3.5 text-[#C24D2C]" />
                                  <span>Editar</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteCatId(cat.id)}
                                  className="px-3 py-1.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  <span>Excluir</span>
                                </button>
                              </>
                            )}
                          </div>

                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

            </div>

            {/* Modal Footer */}
            <div className="p-4 sm:p-5 bg-white border-t border-[#E0D5C3] flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
              {/* Restore Defaults Button */}
              {isConfirmingRestoreDefaultCats ? (
                <div className="flex items-center gap-2 bg-amber-50 p-2 rounded-xl border border-amber-200">
                  <span className="text-xs text-amber-900 font-semibold">
                    Restaurar 5 categorias originais?
                  </span>
                  <button
                    type="button"
                    onClick={handleRestoreDefaultCategories}
                    disabled={isSavingCategory}
                    className="px-2.5 py-1 rounded-lg bg-[#C24D2C] text-white text-xs font-bold hover:bg-[#A63A1E] transition-colors cursor-pointer"
                  >
                    Confirmar
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsConfirmingRestoreDefaultCats(false)}
                    className="px-2 py-1 rounded-lg bg-gray-200 text-gray-700 text-xs font-semibold hover:bg-gray-300 transition-colors cursor-pointer"
                  >
                    Cancelar
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setIsConfirmingRestoreDefaultCats(true)}
                  className="text-xs text-[#8C827A] hover:text-[#C24D2C] flex items-center gap-1.5 transition-colors cursor-pointer font-medium"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Restaurar Categorias Originais</span>
                </button>
              )}

              {/* Close / Done Button */}
              <button
                type="button"
                onClick={() => {
                  setIsCategoryModalOpen(false);
                  setEditingCategory(null);
                  setConfirmDeleteCatId(null);
                }}
                className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-[#181513] hover:bg-[#2A2420] text-white text-xs font-bold uppercase tracking-wider transition-all cursor-pointer shadow-md"
              >
                Concluir & Fechar
              </button>
            </div>

          </div>
        </div>
      )}

      {/* ========================================== */}
      {/* Item Editor / Creator Modal                */}
      {/* ========================================== */}
      {isItemModalOpen && (
        <div className="fixed inset-0 z-[9000] bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200">
          <div className="bg-[#FAF7F2] rounded-3xl w-full max-w-2xl max-h-[90vh] shadow-2xl flex flex-col overflow-hidden border border-[#E0D5C3]">
            
            {/* Modal Header */}
            <div className="p-4 sm:p-5 bg-[#181513] text-white flex items-center justify-between border-b border-[#C24D2C]/40">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#C24D2C] flex items-center justify-center text-white">
                  {editingItem ? <Edit3 className="w-4 h-4" /> : <Plus className="w-4 h-4 text-[#E5A93C]" />}
                </div>
                <div>
                  <h4 className="font-serif-italian text-lg font-bold text-white">
                    {editingItem ? `Editar Item: ${editingItem.name}` : 'Adicionar Novo Item ao Cardápio'}
                  </h4>
                  <p className="text-[11px] text-white/70">
                    Preencha os campos abaixo para atualizar ou cadastrar o prato.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsItemModalOpen(false)}
                className="p-1.5 rounded-full text-white/60 hover:text-white hover:bg-white/10 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSaveItem} className="p-5 sm:p-6 overflow-y-auto space-y-4 text-xs sm:text-sm">
              {itemFormError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-300 text-rose-800 text-xs font-semibold flex items-center gap-2 animate-in fade-in">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{itemFormError}</span>
                </div>
              )}
              
              {/* Row 1: Name and Italian Name */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#181513] mb-1">
                    Nome do Prato *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={120}
                    value={itemFormData.name}
                    onChange={(e) => setItemFormData({ ...itemFormData, name: e.target.value })}
                    placeholder="Ex: Pizza Burrata & Trufas"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#E0D5C3] text-[#181513] focus:outline-none focus:ring-2 focus:ring-[#C24D2C]/30 focus:border-[#C24D2C]"
                  />
                </div>

                <div>
                  <label className="block font-bold text-[#181513] mb-1">
                    Nome em Italiano (Opcional)
                  </label>
                  <input
                    type="text"
                    value={itemFormData.italianName}
                    onChange={(e) => setItemFormData({ ...itemFormData, italianName: e.target.value })}
                    placeholder="Ex: Burrata al Tartufo"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#E0D5C3] text-[#181513] focus:outline-none focus:ring-2 focus:ring-[#C24D2C]/30 focus:border-[#C24D2C]"
                  />
                </div>
              </div>

              {/* Row 2: Category and Price */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#181513] mb-1">
                    Categoria no Cardápio *
                  </label>
                  <select
                    value={itemFormData.category}
                    onChange={(e) => setItemFormData({ ...itemFormData, category: e.target.value as CategoryType })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#E0D5C3] text-[#181513] font-semibold focus:outline-none focus:ring-2 focus:ring-[#C24D2C]/30 focus:border-[#C24D2C]"
                  >
                    {currentCategories.map(cat => (
                      <option key={cat.id} value={cat.id}>
                        {cat.icon ? `${cat.icon} ` : ''}{cat.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-[#181513] mb-1">
                    Preço (R$) *
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    required
                    value={itemFormData.price}
                    onChange={(e) => {
                      const formatted = formatPriceInput(e.target.value);
                      setItemFormData({ ...itemFormData, price: formatted });
                    }}
                    placeholder="R$ 00,00"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#E0D5C3] text-[#181513] font-mono font-bold text-sm focus:outline-none focus:ring-2 focus:ring-[#C24D2C]/30 focus:border-[#C24D2C]"
                  />
                  <p className="text-[10px] text-[#8C827A] mt-1">
                    Apenas números (ex: 7800 vira R$ 78,00)
                  </p>
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="block font-bold text-[#181513] mb-1">
                  Descrição do Prato
                </label>
                <textarea
                  rows={2}
                  value={itemFormData.description}
                  onChange={(e) => setItemFormData({ ...itemFormData, description: e.target.value })}
                  placeholder="Descreva a receita, textura da massa, sabor e tradição do prato..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#E0D5C3] text-[#181513] text-xs leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#C24D2C]/30 focus:border-[#C24D2C]"
                />
              </div>

              {/* Ingredients */}
              <div>
                <label className="block font-bold text-[#181513] mb-1">
                  Ingredientes (separados por vírgula)
                </label>
                <input
                  type="text"
                  value={itemFormData.ingredientsStr}
                  onChange={(e) => setItemFormData({ ...itemFormData, ingredientsStr: e.target.value })}
                  placeholder="Ex: Massa 72h, Mozzarella de Búfala, Pomodoro San Marzano, Manjericão fresco"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#E0D5C3] text-[#181513] focus:outline-none focus:ring-2 focus:ring-[#C24D2C]/30 focus:border-[#C24D2C]"
                />
              </div>

              {/* Image Input, File Upload & Presets */}
              <div className="space-y-2 pt-1 border-t border-[#E0D5C3]">
                <label className="block font-bold text-[#181513]">
                  Foto do Prato
                </label>

                <input
                  ref={itemImageInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    if (e.target.files && e.target.files[0]) {
                      const file = e.target.files[0];
                      setIsProcessingItemImage(true);
                      setItemFormError(null);
                      try {
                        // Compress cleanly for portable Cloud Firestore storage across ALL devices (< 420KB)
                        const compressed = await compressImageForFirestore(file, 420000);
                        setItemFormData(prev => ({ ...prev, image: compressed }));
                      } catch (err) {
                        console.warn('Erro ao processar foto do prato:', err);
                        setItemFormError('Não foi possível processar a imagem selecionada. Tente outra foto ou informe um link.');
                      } finally {
                        setIsProcessingItemImage(false);
                        e.target.value = '';
                      }
                    }
                  }}
                />

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={itemFormData.image}
                    onChange={(e) => setItemFormData({ ...itemFormData, image: e.target.value })}
                    placeholder="URL da imagem (https://...) ou clique em Upload Foto"
                    className="flex-1 px-3.5 py-2 rounded-xl bg-white border border-[#E0D5C3] text-xs focus:outline-none focus:ring-2 focus:ring-[#C24D2C]/30"
                  />
                  <button
                    type="button"
                    disabled={isProcessingItemImage}
                    onClick={() => itemImageInputRef.current?.click()}
                    className="px-3 py-2 rounded-xl bg-[#181513] hover:bg-black disabled:opacity-60 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
                  >
                    {isProcessingItemImage ? (
                      <RefreshCw className="w-3.5 h-3.5 text-[#E5A93C] animate-spin" />
                    ) : (
                      <Upload className="w-3.5 h-3.5 text-[#E5A93C]" />
                    )}
                    <span>{isProcessingItemImage ? 'Otimizando...' : 'Upload Foto'}</span>
                  </button>
                </div>

                {/* Preset Suggestions */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-[11px]">
                  <span className="text-[#8C827A] font-semibold">Sugestões:</span>
                  {quickPhotoPresets.map((preset, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setItemFormData({ ...itemFormData, image: preset.url })}
                      className="px-2.5 py-1 rounded-lg bg-white hover:bg-[#EAE4D9] border border-[#E0D5C3] text-[#5C554E] whitespace-nowrap transition-colors cursor-pointer"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>

                {/* Thumbnail Preview */}
                {itemFormData.image && (
                  <div className="flex items-center gap-3 p-2 rounded-xl bg-white border border-[#E0D5C3]">
                    <img
                      src={itemFormData.image}
                      alt="Prévia do prato"
                      className="w-14 h-14 rounded-lg object-cover"
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).src = 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=800&q=80';
                      }}
                    />
                    <div className="text-[11px] text-[#5C554E]">
                      <p className="font-bold text-[#181513]">Prévia da Imagem Selecionada</p>
                      <p className="truncate max-w-xs">{itemFormData.image}</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Availability Switch */}
              <div className="pt-2 border-t border-[#E0D5C3] flex items-center justify-between">
                <div>
                  <span className="font-bold text-[#181513] block">Disponibilidade no Cardápio</span>
                  <span className="text-[11px] text-[#5C554E]">Se desmarcado, o item aparecerá pausado para os clientes</span>
                </div>
                <button
                  type="button"
                  onClick={() => setItemFormData({ ...itemFormData, isAvailable: !itemFormData.isAvailable })}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    itemFormData.isAvailable
                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                      : 'bg-rose-100 text-rose-800 border border-rose-300'
                  }`}
                >
                  {itemFormData.isAvailable ? '✓ Item Ativo & Disponível' : '✕ Item Pausado'}
                </button>
              </div>

              {/* Action Buttons */}
              <div className="pt-4 border-t border-[#E0D5C3] flex items-center justify-between gap-3">
                {editingItem ? (
                  <button
                    type="button"
                    onClick={() => {
                      const toDelete = { id: editingItem.id, name: editingItem.name };
                      setIsItemModalOpen(false);
                      setItemToDelete(toDelete);
                    }}
                    className="px-3.5 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 hover:text-rose-900 border border-rose-200 font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 transition-colors cursor-pointer"
                    title="Excluir este prato do cardápio"
                  >
                    <Trash2 className="w-4 h-4 text-rose-600" />
                    <span>Excluir Prato</span>
                  </button>
                ) : (
                  <div />
                )}

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setIsItemModalOpen(false)}
                    className="px-4 py-2.5 rounded-xl border border-[#E0D5C3] bg-white text-[#5C554E] hover:bg-neutral-100 font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer"
                  >
                    Cancelar
                  </button>

                  <button
                    type="submit"
                    disabled={isSavingItem}
                    className="px-6 py-2.5 rounded-xl bg-[#C24D2C] hover:bg-[#A63A1E] text-white font-bold text-xs uppercase tracking-wider shadow-md hover:shadow-lg transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {isSavingItem ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin text-[#E5A93C]" />
                        <span>Salvando...</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-4 h-4 text-[#E5A93C]" />
                        <span>{editingItem ? 'Salvar Alterações' : 'Cadastrar no Cardápio'}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* ========================================== */}
      {/* Photo Post Editor / Creator Modal          */}
      {/* ========================================== */}


      {/* Item Delete Confirmation Dialog (Sem bloqueio de window.confirm) */}
      {itemToDelete && (
        <div className="fixed inset-0 z-[9999] bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl border border-[#E0D5C3] shadow-2xl max-w-md w-full p-6 text-center space-y-4 animate-in zoom-in-95 duration-200">
            <div className="w-14 h-14 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto shadow-inner">
              <Trash2 className="w-7 h-7" />
            </div>
            <div>
              <h4 className="font-serif-italian text-xl font-bold text-[#181513]">
                Excluir Item do Cardápio?
              </h4>
              <p className="text-sm text-[#5C554E] mt-2">
                Tem certeza que deseja remover <strong className="text-[#181513]">"{itemToDelete.name}"</strong>?
              </p>
              <p className="text-xs text-rose-600 font-medium mt-1">
                O prato será excluído imediatamente de todas as telas e do banco de dados em tempo real.
              </p>
            </div>

            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setItemToDelete(null)}
                disabled={isDeletingItem}
                className="px-5 py-2.5 rounded-xl border border-[#E0D5C3] bg-white text-[#5C554E] hover:bg-neutral-100 font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => executeDeleteItem(itemToDelete.id, itemToDelete.name)}
                disabled={isDeletingItem}
                className="px-6 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs uppercase tracking-wider shadow-md hover:shadow-lg transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {isDeletingItem ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Excluindo...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-4 h-4" />
                    <span>Sim, Excluir</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

        {/* ========================================== */}
        {/* MODAL: Adicionar / Editar Foto de Momentos */}
        {/* ========================================== */}
        {isPostModalOpen && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div 
              className="bg-white rounded-3xl max-w-xl w-full p-6 border border-[#E0D5C3] shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto animate-in zoom-in-95"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between pb-3 border-b border-[#F0EAE1]">
                <h4 className="font-serif-italian text-xl font-bold text-[#181513] flex items-center gap-2">
                  <Camera className="w-5 h-5 text-[#C24D2C]" />
                  <span>{editingPost ? 'Editar Foto dos Momentos' : 'Adicionar Nova Foto'}</span>
                </h4>
                <button
                  type="button"
                  onClick={() => setIsPostModalOpen(false)}
                  className="p-1.5 rounded-full hover:bg-[#FAF7F2] text-[#8C827A] hover:text-[#181513] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {postFormError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-800 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                  <span>{postFormError}</span>
                </div>
              )}

              <form onSubmit={handleSavePost} className="space-y-4">
                {/* Image URL & File Picker */}
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-[#181513] uppercase tracking-wider">
                    Imagem da Foto *
                  </label>
                  
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={postFormData.imageUrl}
                      onChange={(e) => setPostFormData(prev => ({ ...prev, imageUrl: e.target.value }))}
                      placeholder="https://... ou escolha um arquivo do computador"
                      className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#E0D5C3] text-xs text-[#181513] focus:outline-none focus:ring-2 focus:ring-[#C24D2C]/30 focus:border-[#C24D2C]"
                    />
                    <input
                      ref={postImageInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleUploadPostImage}
                      className="hidden"
                    />
                    <button
                      type="button"
                      disabled={isProcessingPostImage}
                      onClick={() => postImageInputRef.current?.click()}
                      className="px-3.5 py-2 rounded-xl bg-[#FAF7F2] hover:bg-[#F2ECE1] disabled:opacity-60 text-[#181513] border border-[#E0D5C3] text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0"
                    >
                      {isProcessingPostImage ? (
                        <>
                          <RefreshCw className="w-3.5 h-3.5 text-[#C24D2C] animate-spin" />
                          <span>Processando...</span>
                        </>
                      ) : (
                        <>
                          <Upload className="w-3.5 h-3.5 text-[#C24D2C]" />
                          <span>Arquivo</span>
                        </>
                      )}
                    </button>
                  </div>

                  {isProcessingPostImage && (
                    <div className="flex items-center gap-2 p-2 rounded-xl bg-amber-50 text-amber-800 text-xs">
                      <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#C24D2C]" />
                      <span>Comprimindo e otimizando foto automaticamente para alta velocidade...</span>
                    </div>
                  )}

                  {/* Live Image Preview */}
                  {postFormData.imageUrl && (
                    <div className="mt-2 relative h-48 rounded-xl overflow-hidden border border-[#E0D5C3] bg-black/5 group">
                      <img
                        src={postFormData.imageUrl}
                        alt="Pré-visualização"
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).src = 'https://images.unsplash.com/photo-1593560708920-61dd98c46a4e?auto=format&fit=crop&w=800&q=80';
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => setPostFormData(prev => ({ ...prev, imageUrl: '' }))}
                        title="Remover foto"
                        className="absolute top-2 right-2 p-1.5 rounded-full bg-black/60 hover:bg-rose-600 text-white transition-colors cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Caption */}
                <div>
                  <label className="block text-xs font-bold text-[#181513] uppercase tracking-wider mb-1">
                    Legenda / Descrição do Momento *
                  </label>
                  <textarea
                    rows={3}
                    value={postFormData.caption}
                    onChange={(e) => setPostFormData(prev => ({ ...prev, caption: e.target.value }))}
                    placeholder="Conte sobre este momento especial, a pizza, o forno ou a atmosfera..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#E0D5C3] text-xs text-[#181513] focus:outline-none focus:ring-2 focus:ring-[#C24D2C]/30 focus:border-[#C24D2C]"
                  />
                </div>

                {/* Author */}
                <div>
                  <label className="block text-xs font-bold text-[#181513] uppercase tracking-wider mb-1">
                    Autor (@perfil ou nome)
                  </label>
                  <input
                    type="text"
                    value={postFormData.author}
                    onChange={(e) => setPostFormData(prev => ({ ...prev, author: e.target.value }))}
                    placeholder="Ex: @deolindapizzaria"
                    className="w-full px-3.5 py-2 rounded-xl bg-[#FAF7F2] border border-[#E0D5C3] text-xs text-[#181513]"
                  />
                </div>

                {/* Tags */}
                <div>
                  <label className="block text-xs font-bold text-[#181513] uppercase tracking-wider mb-1">
                    Tags (separadas por vírgula)
                  </label>
                  <input
                    type="text"
                    value={postFormData.tagsStr}
                    onChange={(e) => setPostFormData(prev => ({ ...prev, tagsStr: e.target.value }))}
                    placeholder="#DeolindaNapoletana, #FornoALegna, #430Graus"
                    className="w-full px-3.5 py-2 rounded-xl bg-[#FAF7F2] border border-[#E0D5C3] text-xs text-[#181513]"
                  />
                </div>

                {/* Buttons */}
                <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#F0EAE1]">
                  <button
                    type="button"
                    onClick={() => setIsPostModalOpen(false)}
                    className="px-4 py-2 rounded-xl bg-[#FAF7F2] hover:bg-[#F2ECE1] text-[#5C554E] text-xs font-bold transition-colors cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={isSavingPost}
                    className="px-5 py-2 rounded-xl bg-[#C24D2C] hover:bg-[#A63A1E] text-white text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 shadow-md cursor-pointer disabled:opacity-50"
                  >
                    <Save className="w-4 h-4 text-[#E5A93C]" />
                    <span>{isSavingPost ? 'Salvando...' : 'Salvar Foto'}</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ========================================== */}
        {/* MODAL: Confirmação de Exclusão de Foto     */}
        {/* ========================================== */}
        {postToDelete && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div 
              className="bg-white rounded-3xl max-w-md w-full p-6 border border-[#E0D5C3] shadow-2xl space-y-4 animate-in zoom-in-95"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
                <Trash2 className="w-6 h-6" />
              </div>
              
              <div className="text-center space-y-1">
                <h4 className="font-serif-italian text-lg font-bold text-[#181513]">
                  Excluir Foto dos Momentos?
                </h4>
                <p className="text-xs text-[#5C554E]">
                  Tem certeza que deseja remover esta foto da galeria? Esta ação não pode ser desfeita.
                </p>
                <p className="text-xs italic text-[#181513] bg-[#FAF7F2] p-2.5 rounded-xl border border-[#E0D5C3] line-clamp-2 mt-2">
                  "{postToDelete.caption}"
                </p>
              </div>

              <div className="flex items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setPostToDelete(null)}
                  disabled={isDeletingPost}
                  className="px-4 py-2 rounded-xl bg-[#FAF7F2] hover:bg-[#F2ECE1] text-[#5C554E] text-xs font-bold transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => executeDeletePost(postToDelete.id)}
                  disabled={isDeletingPost}
                  className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 shadow-md cursor-pointer disabled:opacity-50"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>{isDeletingPost ? 'Excluindo...' : 'Sim, Excluir'}</span>
                </button>
              </div>
            </div>
          </div>
        )}

    </div>
  );
};
