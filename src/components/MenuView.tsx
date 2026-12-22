import React, { useMemo, useState } from 'react';
import { FolderPlus, Pencil, Search, Star, Trash2, UploadCloud, X } from 'lucide-react';
import { DietaryType, MenuCategory, MenuCategoryId, MenuItem, SpiceLevel } from '../types';
import { ASSETS, formatINR, slugifyDishId } from '../lib/constants';
import { DietaryIndicator } from './StatusText';
import { SafeImage } from './SafeImage';

interface MenuViewProps {
  categories: MenuCategory[];
  menuItems: MenuItem[];
  showAddModal: boolean;
  importingMenu: boolean;
  onCloseAddModal: () => void;
  onSaveItem: (item: MenuItem, isUpdate: boolean) => Promise<void>;
  onDeleteItem: (itemId: string) => Promise<void>;
  onSaveCategory: (category: MenuCategory, isUpdate: boolean) => Promise<void>;
  onDeleteCategory: (categoryId: string) => Promise<void>;
  onImportMenu: () => Promise<void>;
}

export const MenuView: React.FC<MenuViewProps> = ({
  categories,
  menuItems,
  showAddModal,
  importingMenu,
  onCloseAddModal,
  onSaveItem,
  onDeleteItem,
  onSaveCategory,
  onDeleteCategory,
  onImportMenu,
}) => {
  const [categoryFilter, setCategoryFilter] = useState<'all' | MenuCategoryId>('all');
  const [dietaryFilter, setDietaryFilter] = useState<'all' | DietaryType>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteItemId, setConfirmDeleteItemId] = useState<string | null>(null);

  // Category modal state
  const [showCatModal, setShowCatModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState<MenuCategory | null>(null);
  const [catName, setCatName] = useState('');
  const [catTagline, setCatTagline] = useState('');
  const [catSortOrder, setCatSortOrder] = useState(0);
  const [catError, setCatError] = useState('');
  const [savingCat, setSavingCat] = useState(false);

  // Dish modal form fields
  const defaultCategory = categories[0]?.id ?? '';
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState<MenuCategoryId>(defaultCategory);
  const [price, setPrice] = useState(290);
  const [dietary, setDietary] = useState<DietaryType>('veg');
  const [spice, setSpice] = useState<SpiceLevel>('Medium');
  const [signature, setSignature] = useState(false);
  const [inStock, setInStock] = useState(true);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const effectiveCategoryId =
    categories.some((c) => c.id === categoryId) ? categoryId : defaultCategory || 'starters';

  const openEditModal = (item: MenuItem) => {
    setEditingItem(item);
    setName(item.name);
    setDescription(item.description);
    setCategoryId(item.categoryId);
    setPrice(item.price);
    setDietary(item.dietary);
    setSpice(item.spice);
    setSignature(item.signature);
    setInStock(item.inStock);
    setFormError('');
  };

  const closeModal = () => {
    setEditingItem(null);
    setName('');
    setDescription('');
    setCategoryId(categories[0]?.id ?? 'starters');
    setPrice(290);
    setDietary('veg');
    setSpice('Medium');
    setSignature(false);
    setInStock(true);
    setFormError('');
    onCloseAddModal();
  };

  const openAddCategory = () => {
    setEditingCategory(null);
    setCatName('');
    setCatTagline('');
    setCatSortOrder(categories.length);
    setCatError('');
    setShowCatModal(true);
  };

  const openEditCategory = (cat: MenuCategory) => {
    setEditingCategory(cat);
    setCatName(cat.name);
    setCatTagline(cat.tagline);
    setCatSortOrder(cat.sortOrder ?? 0);
    setCatError('');
    setShowCatModal(true);
  };

  const closeCatModal = () => {
    setShowCatModal(false);
    setEditingCategory(null);
    setCatName('');
    setCatTagline('');
    setCatError('');
  };

  const modalVisible = showAddModal || editingItem !== null;

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return menuItems.filter((item) => {
      if (categoryFilter !== 'all' && item.categoryId !== categoryFilter) return false;
      if (dietaryFilter !== 'all' && item.dietary !== dietaryFilter) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q)
      );
    });
  }, [menuItems, categoryFilter, dietaryFilter, searchQuery]);

  const handleToggleStock = async (item: MenuItem) => {
    setBusyId(item.id);
    try {
      await onSaveItem({ ...item, inStock: !item.inStock }, true);
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleSignature = async (item: MenuItem) => {
    setBusyId(item.id);
    try {
      await onSaveItem({ ...item, signature: !item.signature }, true);
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (name.trim().length < 2) {
      setFormError('Dish name must be at least 2 characters.');
      return;
    }
    if (description.trim().length < 4) {
      setFormError('Enter a brief culinary description.');
      return;
    }
    if (!Number.isFinite(price) || price <= 0) {
      setFormError('Enter a valid price in INR.');
      return;
    }
    setSaving(true);
    try {
      const targetId = editingItem ? editingItem.id : slugifyDishId(name);
      const isUpdate = Boolean(editingItem?.persisted);
      await onSaveItem(
        {
          id: targetId,
          categoryId: effectiveCategoryId,
          name: name.trim(),
          description: description.trim(),
          price: Math.round(price),
          dietary,
          spice,
          signature,
          inStock,
          persisted: true,
        },
        isUpdate
      );
      closeModal();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save dish.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveCategoryForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setCatError('');
    if (catName.trim().length < 2) {
      setCatError('Category name must be at least 2 characters.');
      return;
    }
    setSavingCat(true);
    try {
      const id = editingCategory
        ? editingCategory.id
        : catName
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-+|-+$/g, '')
            .slice(0, 32) || `cat-${Date.now()}`;
      await onSaveCategory(
        {
          id,
          name: catName.trim(),
          tagline: catTagline.trim(),
          sortOrder: Math.max(0, Math.round(catSortOrder)),
          image: editingCategory?.image,
          persisted: true,
        },
        Boolean(editingCategory?.persisted)
      );
      closeCatModal();
    } catch (err) {
      setCatError(err instanceof Error ? err.message : 'Unable to save category.');
    } finally {
      setSavingCat(false);
    }
  };

  const catLabel = (id: MenuCategoryId) =>
    categories.find((c) => c.id === id)?.name ?? id;

  const isMenuEmpty = categories.length === 0 && menuItems.length === 0;

  return (
    <div className="space-y-6">
      {/* Editorial signature spotlight */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="relative overflow-hidden rounded-xl border border-[#E5D4B3] dark:border-[#322217] h-44 bg-[#26150B]">
          <SafeImage
            src={ASSETS.signatureBiryani}
            alt="Hyderabadi Chicken Dum Biryani in copper handi"
            className="w-full h-full object-cover"
            fallbackLabel="Royal Biryanis"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#1A0E07]/85 via-[#1A0E07]/35 to-transparent" />
          <div className="absolute bottom-4 left-5 right-5 flex items-end justify-between text-[#FFFDF8]">
            <div>
              <p className="text-xs text-[#E9C878]">House signature</p>
              <h2 className="font-display text-xl font-semibold">Royal Dum Biryanis</h2>
            </div>
            <span className="font-mono text-xs text-[#F6EEDF]/85 tabular-nums">
              {menuItems.filter((i) => i.categoryId === 'biryanis').length} dishes
            </span>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-xl border border-[#E5D4B3] dark:border-[#322217] h-44 bg-[#26150B]">
          <SafeImage
            src={ASSETS.signatureTandoori}
            alt="Sizzling charcoal-grilled tandoori platter"
            className="w-full h-full object-cover"
            fallbackLabel="Tandoori Classics"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#1A0E07]/85 via-[#1A0E07]/35 to-transparent" />
          <div className="absolute bottom-4 left-5 right-5 flex items-end justify-between text-[#FFFDF8]">
            <div>
              <p className="text-xs text-[#E9C878]">Clay oven grill</p>
              <h2 className="font-display text-xl font-semibold">Charcoal Tandoori</h2>
            </div>
            <span className="font-mono text-xs text-[#F6EEDF]/85 tabular-nums">
              {menuItems.filter((i) => i.categoryId === 'tandoori').length} dishes
            </span>
          </div>
        </div>
      </section>

      {isMenuEmpty ? (
        <section className="bg-[#FFFDF8] dark:bg-[#1E140E] border border-[#E5D4B3] dark:border-[#322217] rounded-xl p-10 text-center">
          <h2 className="font-display text-xl font-semibold text-[#26150B] dark:text-[#FFFDF8]">
            No menu documents in Firestore yet
          </h2>
          <p className="mt-2 text-sm text-[#6B5340] dark:text-[#C5B197] max-w-lg mx-auto leading-relaxed">
            This panel reads live from <span className="font-mono">menuCategories</span> and{' '}
            <span className="font-mono">menuItems</span> in Firestore with zero mock fallback. If
            your database has not been seeded with the 7 storefront categories and 77 dishes yet,
            you can import them now.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              disabled={importingMenu}
              onClick={() => void onImportMenu()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#26150B] hover:bg-[#3A2213] dark:bg-[#D9AC54] dark:hover:bg-[#E3BA68] text-[#FFFDF8] dark:text-[#26150B] text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60"
            >
              <UploadCloud className="w-4 h-4" />
              {importingMenu ? 'Importing to Firestore...' : 'Import 7 Categories & 77 Dishes'}
            </button>
            <button
              type="button"
              onClick={openAddCategory}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#D4BE98] dark:border-[#4A3323] text-xs font-semibold text-[#26150B] dark:text-[#F6EEDF] hover:bg-[#F6EEDF] dark:hover:bg-[#281B12] cursor-pointer"
            >
              <FolderPlus className="w-4 h-4" />
              Add Category
            </button>
          </div>
        </section>
      ) : (
        <>
          {/* Category management row */}
          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#EFE3CE] dark:bg-[#241810]">
              <button
                type="button"
                onClick={() => setCategoryFilter('all')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                  categoryFilter === 'all'
                    ? 'bg-[#FFFDF8] dark:bg-[#3A271B] text-[#26150B] dark:text-[#FFFDF8] shadow-xs'
                    : 'text-[#6B5340] dark:text-[#C5B197] hover:text-[#26150B] dark:hover:text-[#FFFDF8]'
                }`}
              >
                All <span className="font-mono opacity-70 ml-1 tabular-nums">{menuItems.length}</span>
              </button>
              {categories.map((cat) => {
                const active = categoryFilter === cat.id;
                const count = menuItems.filter((i) => i.categoryId === cat.id).length;
                return (
                  <div key={cat.id} className="inline-flex items-center">
                    <button
                      type="button"
                      onClick={() => setCategoryFilter(cat.id)}
                      className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-[#FFFDF8] dark:bg-[#3A271B] text-[#26150B] dark:text-[#FFFDF8] shadow-xs'
                          : 'text-[#6B5340] dark:text-[#C5B197] hover:text-[#26150B] dark:hover:text-[#FFFDF8]'
                      }`}
                    >
                      {cat.name}{' '}
                      <span className="font-mono opacity-70 ml-1 tabular-nums">{count}</span>
                    </button>
                    {active && (
                      <button
                        type="button"
                        onClick={() => openEditCategory(cat)}
                        title={`Edit ${cat.name} category`}
                        className="ml-0.5 p-1 rounded text-[#6B5340] dark:text-[#C5B197] hover:text-[#26150B] dark:hover:text-[#FFFDF8] cursor-pointer"
                      >
                        <Pencil className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                );
              })}
              <button
                type="button"
                onClick={openAddCategory}
                title="Add new category"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium text-[#9A6B16] dark:text-[#E9C878] hover:bg-[#FFFDF8]/70 dark:hover:bg-[#3A271B]/60 cursor-pointer whitespace-nowrap shrink-0"
              >
                <FolderPlus className="w-3.5 h-3.5" />
                Category
              </button>
            </div>

            <div className="flex items-center gap-2.5">
              <div className="flex items-center gap-1 p-1 rounded-lg bg-[#EFE3CE] dark:bg-[#241810] shrink-0">
                {(['all', 'veg', 'non-veg'] as const).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDietaryFilter(d)}
                    className={`px-2.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer ${
                      dietaryFilter === d
                        ? 'bg-[#FFFDF8] dark:bg-[#3A271B] text-[#26150B] dark:text-[#FFFDF8] shadow-xs'
                        : 'text-[#6B5340] dark:text-[#C5B197]'
                    }`}
                  >
                    {d === 'all' ? 'All' : d === 'veg' ? 'Veg' : 'Non-Veg'}
                  </button>
                ))}
              </div>
              <div className="relative flex-1 sm:w-56 sm:flex-none">
                <Search className="w-4 h-4 text-[#8C735B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search dishes..."
                  className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#FFFDF8] dark:bg-[#1E140E] border border-[#E5D4B3] dark:border-[#3A271B] text-xs text-[#26150B] dark:text-[#F6EEDF] placeholder:text-[#8C735B] focus:outline-none focus:ring-2 focus:ring-[#D9AC54]"
                />
              </div>
            </div>
          </div>

          {/* Menu table */}
          <div className="bg-[#FFFDF8] dark:bg-[#1E140E] border border-[#E5D4B3] dark:border-[#322217] rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E5D4B3] dark:border-[#322217] bg-[#FAF4E8] dark:bg-[#241810] text-xs font-medium text-[#6B5340] dark:text-[#B5A086]">
                    <th className="py-3 px-5">Dish</th>
                    <th className="py-3 px-4 whitespace-nowrap">Category</th>
                    <th className="py-3 px-4 whitespace-nowrap">Dietary</th>
                    <th className="py-3 px-4 whitespace-nowrap">Spice</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">Price</th>
                    <th className="py-3 px-4 whitespace-nowrap">Availability</th>
                    <th className="py-3 px-5 text-right whitespace-nowrap">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDE1CB] dark:divide-[#2D1F15] text-sm">
                  {filtered.length === 0 ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="py-12 px-5 text-center text-sm text-[#6B5340] dark:text-[#C5B197]"
                      >
                        No dishes match your search or category filter.
                      </td>
                    </tr>
                  ) : (
                    filtered.map((item) => (
                      <tr
                        key={item.id}
                        className={`hover:bg-[#FAF4E8] dark:hover:bg-[#251911] transition-colors ${
                          !item.inStock ? 'opacity-65' : ''
                        }`}
                      >
                        <td className="py-3.5 px-5 max-w-sm">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-[#26150B] dark:text-[#F6EEDF]">
                              {item.name}
                            </span>
                            {item.signature && (
                              <span className="text-[11px] font-medium text-[#9A6B16] dark:text-[#E9C878] whitespace-nowrap">
                                · Signature
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-[#6B5340] dark:text-[#B5A086] line-clamp-1 mt-0.5">
                            {item.description}
                          </p>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-[#4A3323] dark:text-[#D5C3AA] whitespace-nowrap">
                          {catLabel(item.categoryId)}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <DietaryIndicator dietary={item.dietary} />
                        </td>
                        <td className="py-3.5 px-4 text-xs text-[#4A3323] dark:text-[#D5C3AA] whitespace-nowrap">
                          {item.spice}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono text-sm font-semibold text-[#26150B] dark:text-[#FFFDF8] whitespace-nowrap tabular-nums">
                          {formatINR(item.price)}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <button
                            type="button"
                            disabled={busyId === item.id}
                            onClick={() => handleToggleStock(item)}
                            className={`text-xs font-semibold cursor-pointer hover:underline disabled:opacity-50 ${
                              item.inStock
                                ? 'text-[#15803D] dark:text-[#86EFAC]'
                                : 'text-[#9B3B2E] dark:text-[#FCA5A5]'
                            }`}
                          >
                            {item.inStock ? 'Available' : 'Sold Out'}
                          </button>
                        </td>
                        <td className="py-3.5 px-5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              disabled={busyId === item.id}
                              onClick={() => handleToggleSignature(item)}
                              title={item.signature ? 'Remove signature mark' : 'Mark as signature'}
                              className={`p-1.5 rounded-md cursor-pointer hover:bg-[#EFE3CE] dark:hover:bg-[#322217] ${
                                item.signature
                                  ? 'text-[#B5842D] dark:text-[#E9C878]'
                                  : 'text-[#8C735B] dark:text-[#8F7A62]'
                              }`}
                            >
                              <Star
                                className="w-3.5 h-3.5"
                                fill={item.signature ? 'currentColor' : 'none'}
                              />
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditModal(item)}
                              title="Edit dish"
                              className="p-1.5 rounded-md text-[#6B5340] dark:text-[#C5B197] hover:bg-[#EFE3CE] dark:hover:bg-[#322217] cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            {confirmDeleteItemId === item.id ? (
                              <button
                                type="button"
                                onClick={async () => {
                                  await onDeleteItem(item.id);
                                  setConfirmDeleteItemId(null);
                                }}
                                className="px-2 py-1 rounded bg-[#9B3B2E] text-white text-[11px] font-semibold cursor-pointer"
                              >
                                Delete
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteItemId(item.id)}
                                title="Delete dish"
                                className="p-1.5 rounded-md text-[#6B5340] dark:text-[#C5B197] hover:text-[#9B3B2E] hover:bg-[#9B3B2E]/10 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Add / Edit Dish Modal */}
      {modalVisible && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <button
            type="button"
            className="fixed inset-0 bg-[#1A0E07]/55"
            aria-label="Close dish modal"
            onClick={closeModal}
          />
          <form
            onSubmit={handleSaveForm}
            className="relative z-10 w-full max-w-lg bg-[#FFFDF8] dark:bg-[#1E140E] border border-[#E5D4B3] dark:border-[#322217] rounded-xl overflow-hidden shadow-2xl"
          >
            <div className="px-6 py-4 border-b border-[#E5D4B3] dark:border-[#322217] flex items-center justify-between">
              <h2 className="font-display text-xl font-semibold text-[#26150B] dark:text-[#FFFDF8]">
                {editingItem ? 'Edit Dish' : 'Add Menu Dish'}
              </h2>
              <button
                type="button"
                onClick={closeModal}
                className="p-1.5 rounded-lg text-[#6B5340] hover:bg-[#F6EEDF] dark:hover:bg-[#2A1C13] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#4A3323] dark:text-[#D5C3AA] mb-1">
                  Dish name
                </label>
                <input
                  required
                  maxLength={80}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Nattu Kodi Biryani"
                  className="w-full px-3 py-2 rounded-lg bg-[#FBF7F0] dark:bg-[#140D08] border border-[#D4BE98] dark:border-[#4A3323] text-sm text-[#26150B] dark:text-[#F6EEDF]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#4A3323] dark:text-[#D5C3AA] mb-1">
                  Description
                </label>
                <textarea
                  required
                  rows={2}
                  maxLength={240}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Short description shown on the menu..."
                  className="w-full px-3 py-2 rounded-lg bg-[#FBF7F0] dark:bg-[#140D08] border border-[#D4BE98] dark:border-[#4A3323] text-sm text-[#26150B] dark:text-[#F6EEDF]"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#4A3323] dark:text-[#D5C3AA] mb-1">
                    Category
                  </label>
                  <select
                    value={effectiveCategoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#FBF7F0] dark:bg-[#140D08] border border-[#D4BE98] dark:border-[#4A3323] text-sm text-[#26150B] dark:text-[#F6EEDF]"
                  >
                    {categories.length === 0 ? (
                      <option value="starters">starters</option>
                    ) : (
                      categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))
                    )}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4A3323] dark:text-[#D5C3AA] mb-1">
                    Price (INR)
                  </label>
                  <input
                    required
                    type="number"
                    min={1}
                    max={25000}
                    value={price}
                    onChange={(e) => setPrice(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg bg-[#FBF7F0] dark:bg-[#140D08] border border-[#D4BE98] dark:border-[#4A3323] text-sm text-[#26150B] dark:text-[#F6EEDF] font-mono tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4A3323] dark:text-[#D5C3AA] mb-1">
                    Dietary
                  </label>
                  <select
                    value={dietary}
                    onChange={(e) => setDietary(e.target.value as DietaryType)}
                    className="w-full px-3 py-2 rounded-lg bg-[#FBF7F0] dark:bg-[#140D08] border border-[#D4BE98] dark:border-[#4A3323] text-sm text-[#26150B] dark:text-[#F6EEDF]"
                  >
                    <option value="veg">Veg</option>
                    <option value="non-veg">Non-Veg</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4A3323] dark:text-[#D5C3AA] mb-1">
                    Spice level
                  </label>
                  <select
                    value={spice}
                    onChange={(e) => setSpice(e.target.value as SpiceLevel)}
                    className="w-full px-3 py-2 rounded-lg bg-[#FBF7F0] dark:bg-[#140D08] border border-[#D4BE98] dark:border-[#4A3323] text-sm text-[#26150B] dark:text-[#F6EEDF]"
                  >
                    <option value="Mild">Mild</option>
                    <option value="Medium">Medium</option>
                    <option value="Spicy">Spicy</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center gap-6 pt-1">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-[#26150B] dark:text-[#F6EEDF] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={inStock}
                    onChange={(e) => setInStock(e.target.checked)}
                    className="accent-[#D9AC54] w-4 h-4"
                  />
                  Available for orders
                </label>
                <label className="inline-flex items-center gap-2 text-xs font-medium text-[#26150B] dark:text-[#F6EEDF] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={signature}
                    onChange={(e) => setSignature(e.target.checked)}
                    className="accent-[#D9AC54] w-4 h-4"
                  />
                  House signature dish
                </label>
              </div>

              {formError && (
                <p role="alert" className="text-xs font-medium text-[#9B3B2E] dark:text-[#FCA5A5]">
                  {formError}
                </p>
              )}
            </div>

            <div className="px-6 py-4 border-t border-[#E5D4B3] dark:border-[#322217] flex justify-end gap-3">
              <button
                type="button"
                onClick={closeModal}
                className="px-4 py-2 rounded-lg text-xs font-medium text-[#6B5340] dark:text-[#C5B197] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 rounded-lg bg-[#26150B] hover:bg-[#3A2213] dark:bg-[#D9AC54] dark:hover:bg-[#E3BA68] text-[#FFFDF8] dark:text-[#26150B] text-xs font-semibold cursor-pointer disabled:opacity-60"
              >
                {saving ? 'Saving...' : editingItem ? 'Save Changes' : 'Add Dish'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add / Edit Category Modal */}
      {showCatModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <button
            type="button"
            className="fixed inset-0 bg-[#1A0E07]/55"
            aria-label="Close category modal"
            onClick={closeCatModal}
          />
          <form
            onSubmit={handleSaveCategoryForm}
            className="relative z-10 w-full max-w-md bg-[#FFFDF8] dark:bg-[#1E140E] border border-[#E5D4B3] dark:border-[#322217] rounded-xl overflow-hidden shadow-2xl"
          >
            <div className="px-6 py-4 border-b border-[#E5D4B3] dark:border-[#322217] flex items-center justify-between">
              <h2 className="font-display text-xl font-semibold text-[#26150B] dark:text-[#FFFDF8]">
                {editingCategory ? 'Edit Category' : 'Add Category'}
              </h2>
              <button
                type="button"
                onClick={closeCatModal}
                className="p-1.5 rounded-lg text-[#6B5340] hover:bg-[#F6EEDF] dark:hover:bg-[#2A1C13] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#4A3323] dark:text-[#D5C3AA] mb-1">
                  Category name
                </label>
                <input
                  required
                  maxLength={60}
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                  placeholder="e.g. Desserts"
                  className="w-full px-3 py-2 rounded-lg bg-[#FBF7F0] dark:bg-[#140D08] border border-[#D4BE98] dark:border-[#4A3323] text-sm text-[#26150B] dark:text-[#F6EEDF]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4A3323] dark:text-[#D5C3AA] mb-1">
                  Tagline
                </label>
                <input
                  maxLength={200}
                  value={catTagline}
                  onChange={(e) => setCatTagline(e.target.value)}
                  placeholder="Short description shown under the category"
                  className="w-full px-3 py-2 rounded-lg bg-[#FBF7F0] dark:bg-[#140D08] border border-[#D4BE98] dark:border-[#4A3323] text-sm text-[#26150B] dark:text-[#F6EEDF]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4A3323] dark:text-[#D5C3AA] mb-1">
                  Display order
                </label>
                <input
                  type="number"
                  min={0}
                  value={catSortOrder}
                  onChange={(e) => setCatSortOrder(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg bg-[#FBF7F0] dark:bg-[#140D08] border border-[#D4BE98] dark:border-[#4A3323] text-sm font-mono tabular-nums text-[#26150B] dark:text-[#F6EEDF]"
                />
              </div>
              {catError && (
                <p role="alert" className="text-xs font-medium text-[#9B3B2E] dark:text-[#FCA5A5]">
                  {catError}
                </p>
              )}
            </div>
            <div className="px-6 py-4 border-t border-[#E5D4B3] dark:border-[#322217] flex items-center justify-between gap-3">
              {editingCategory &&
              menuItems.filter((m) => m.categoryId === editingCategory.id).length === 0 ? (
                <button
                  type="button"
                  onClick={async () => {
                    await onDeleteCategory(editingCategory.id);
                    setCategoryFilter('all');
                    closeCatModal();
                  }}
                  className="text-xs font-medium text-[#9B3B2E] dark:text-[#FCA5A5] hover:underline cursor-pointer"
                >
                  Delete category
                </button>
              ) : (
                <span />
              )}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={closeCatModal}
                  className="px-4 py-2 rounded-lg text-xs font-medium text-[#6B5340] dark:text-[#C5B197] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCat}
                  className="px-5 py-2 rounded-lg bg-[#26150B] hover:bg-[#3A2213] dark:bg-[#D9AC54] dark:hover:bg-[#E3BA68] text-[#FFFDF8] dark:text-[#26150B] text-xs font-semibold cursor-pointer disabled:opacity-60"
                >
                  {savingCat ? 'Saving...' : editingCategory ? 'Save Category' : 'Add Category'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
