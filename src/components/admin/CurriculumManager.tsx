import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Edit3,
  Eye,
  EyeOff,
  PenTool,
  Plus,
  Search,
  Trash2,
  Upload,
  Volume2,
  X,
} from 'lucide-react';
import {
  LanguageCode,
  LearningItem,
  ModuleType,
  TracePath,
  WordThemeCategory,
} from '../../types/curriculum';
import { audioService } from '../../services/audioService';
import { MontessoriIllustration, VISUAL_KEY_OPTIONS } from '../MontessoriIllustration';

interface Props {
  items: LearningItem[];
  traces: TracePath[];
  onSaveItem: (item: LearningItem) => Promise<void>;
  onDeleteItem: (id: string) => Promise<void>;
  onReorderItems: (reorderedSubset: LearningItem[]) => Promise<void>;
  onOpenTraceAuthoring: (itemId: string) => void;
}

const EMPTY_DRAFT: Omit<LearningItem, 'id' | 'updatedAt'> = {
  language: 'en',
  moduleType: 'alphabet',
  symbol: '',
  secondarySymbol: '',
  label: '',
  bilingualGloss: '',
  transliteration: '',
  phonicsPrompt: '',
  numericValue: undefined,
  visualKey: 'star',
  audioAssetPath: '',
  customAudioDataUrl: undefined,
  customImageDataUrl: undefined,
  fontFamilyOverride: undefined,
  accentTone: 'cedar',
  sortOrder: 99,
  isActive: true,
};

export const CurriculumManager: React.FC<Props> = ({
  items,
  traces,
  onSaveItem,
  onDeleteItem,
  onReorderItems,
  onOpenTraceAuthoring,
}) => {
  const [langFilter, setLangFilter] = useState<'all' | LanguageCode>('all');
  const [moduleFilter, setModuleFilter] = useState<'all' | ModuleType>('all');
  const [search, setSearch] = useState('');
  const [editingItem, setEditingItem] = useState<LearningItem | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const traceCountByItem = useMemo(() => {
    const map = new Map<string, number>();
    traces.forEach((t) => map.set(t.learningItemId, t.strokes.length));
    return map;
  }, [traces]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (langFilter !== 'all' && item.language !== langFilter) return false;
      if (moduleFilter !== 'all' && item.moduleType !== moduleFilter) return false;
      if (q) {
        const hay = `${item.symbol} ${item.label} ${item.transliteration ?? ''} ${item.bilingualGloss ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, langFilter, moduleFilter, search]);

  const openCreateModal = () => {
    const defaultLang: LanguageCode = langFilter === 'ur' ? 'ur' : 'en';
    const defaultMod: ModuleType = moduleFilter === 'all' ? 'alphabet' : moduleFilter;
    const sameGroup = items.filter((i) => i.language === defaultLang && i.moduleType === defaultMod);
    const maxSort = sameGroup.reduce((m, i) => Math.max(m, i.sortOrder), 0);

    setIsCreating(true);
    setFormError(null);
    setEditingItem({
      ...EMPTY_DRAFT,
      id: `${defaultLang}-${defaultMod}-${Date.now()}`,
      language: defaultLang,
      moduleType: defaultMod,
      sortOrder: maxSort + 1,
      numericValue: defaultMod === 'counting' ? Math.min(10, sameGroup.length + 1) : undefined,
      fontFamilyOverride:
        defaultLang === 'ur' ? "'Jameel Noori Nastaliq', 'Noto Nastaliq Urdu', serif" : undefined,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleToggleActive = async (item: LearningItem) => {
    await onSaveItem({ ...item, isActive: !item.isActive });
  };

  const handleMove = async (item: LearningItem, direction: -1 | 1) => {
    const group = items
      .filter((i) => i.language === item.language && i.moduleType === item.moduleType)
      .sort((a, b) => a.sortOrder - b.sortOrder);
    const idx = group.findIndex((g) => g.id === item.id);
    const swapIdx = idx + direction;
    if (idx < 0 || swapIdx < 0 || swapIdx >= group.length) return;
    const nextGroup = [...group];
    [nextGroup[idx], nextGroup[swapIdx]] = [nextGroup[swapIdx], nextGroup[idx]];
    await onReorderItems(nextGroup);
  };

  const handleFileUpload = (
    file: File | undefined,
    field: 'customAudioDataUrl' | 'customImageDataUrl'
  ) => {
    if (!file || !editingItem) return;
    if (file.size > 4 * 1024 * 1024) {
      setFormError('File is too large for offline browser storage (max 4 MB).');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setEditingItem((prev) => (prev ? { ...prev, [field]: reader.result as string } : null));
        setFormError(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;
    if (!editingItem.symbol.trim() || !editingItem.label.trim()) {
      setFormError('Both symbol and label are required.');
      return;
    }
    setSaving(true);
    try {
      const cleaned: LearningItem = {
        ...editingItem,
        symbol: editingItem.symbol.trim(),
        label: editingItem.label.trim(),
        phonicsPrompt: editingItem.phonicsPrompt.trim() || editingItem.label.trim(),
        fontFamilyOverride:
          editingItem.language === 'ur'
            ? editingItem.fontFamilyOverride ||
              "'Jameel Noori Nastaliq', 'Noto Nastaliq Urdu', serif"
            : editingItem.fontFamilyOverride || undefined,
      };
      await onSaveItem(cleaned);
      setEditingItem(null);
      setIsCreating(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Filter & Action Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center p-1 bg-[var(--surface-wood)] border border-[var(--border-subtle)] rounded-xl">
            {(
              [
                { id: 'all', label: 'All Languages' },
                { id: 'en', label: 'English' },
                { id: 'ur', label: 'Urdu' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setLangFilter(opt.id)}
                className={`min-h-[40px] px-3.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                  langFilter === opt.id
                    ? 'bg-[var(--surface-paper)] text-[var(--text-primary)] shadow-xs border border-[var(--border-subtle)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="inline-flex items-center p-1 bg-[var(--surface-wood)] border border-[var(--border-subtle)] rounded-xl">
            {(
              [
                { id: 'all', label: 'All Modules' },
                { id: 'alphabet', label: 'Alphabet' },
                { id: 'word', label: 'Word' },
                { id: 'counting', label: 'Counting' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setModuleFilter(opt.id)}
                className={`min-h-[40px] px-3.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                  moduleFilter === opt.id
                    ? 'bg-[var(--surface-paper)] text-[var(--text-primary)] shadow-xs border border-[var(--border-subtle)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-56">
            <Search className="w-4 h-4 text-[var(--text-secondary)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search items..."
              className="w-full min-h-[44px] pl-9 pr-3 rounded-xl bg-[var(--surface-input)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-guide)]"
            />
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="wood-block wood-block-primary min-h-[44px] px-4 rounded-xl text-white text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Item</span>
          </button>
        </div>
      </div>

      {/* Item List Table */}
      <div className="bg-[var(--surface-paper)] border border-[var(--border-subtle)] rounded-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[var(--border-subtle)] flex items-center justify-between text-xs text-[var(--text-secondary)] tabular-nums">
          <span>Showing {filtered.length} of {items.length} local items</span>
          <span>Changes persist immediately to IndexedDB</span>
        </div>

        {filtered.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <p className="font-display text-lg font-semibold text-[var(--text-primary)]">
              No matching curriculum items
            </p>
            <p className="text-sm text-[var(--text-secondary)]">
              Adjust filters or click Add Item to create a new English or Urdu card.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[var(--border-subtle)]">
            {filtered.map((item) => {
              const strokeCount = traceCountByItem.get(item.id) ?? 0;
              const isUrdu = item.language === 'ur';
              return (
                <div
                  key={item.id}
                  className={`px-4 sm:px-5 py-3.5 flex flex-wrap items-center justify-between gap-4 transition-colors ${
                    item.isActive ? 'bg-[var(--surface-paper)]' : 'bg-[var(--surface-wood)]/45 opacity-70'
                  }`}
                >
                  <div className="flex items-center gap-4 min-w-0">
                    {/* Symbol & Visual Preview */}
                    <div className="w-12 h-12 rounded-xl bg-[var(--surface-wood)] border border-[var(--border-subtle)] flex items-center justify-center shrink-0">
                      <span
                        className={
                          isUrdu
                            ? 'font-urdu-tight text-2xl font-bold text-[var(--text-primary)]'
                            : 'font-display text-xl font-bold text-[var(--text-primary)]'
                        }
                      >
                        {item.symbol}
                      </span>
                    </div>

                    <div className="w-10 h-10 shrink-0 hidden sm:flex items-center justify-center">
                      <MontessoriIllustration
                        visualKey={item.visualKey}
                        customImageDataUrl={item.customImageDataUrl}
                        label={item.label}
                        className="w-10 h-10"
                      />
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-baseline gap-2">
                        <span
                          className={`font-semibold text-[var(--text-primary)] truncate ${
                            isUrdu ? 'font-urdu-tight text-xl' : 'text-base'
                          }`}
                        >
                          {item.label}
                        </span>
                        {item.bilingualGloss && (
                          <span className="text-xs text-[var(--text-secondary)] truncate">
                            ({item.bilingualGloss})
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[var(--text-secondary)] tabular-nums">
                        {isUrdu ? 'Urdu (RTL)' : 'English (LTR)'} · {item.moduleType}
                        {item.linkedLetter ? ` · Letter ${item.linkedLetter}` : ''}
                        {item.themeCategory ? ` · ${item.themeCategory}` : ''} · Order #{item.sortOrder} · {strokeCount} {strokeCount === 1 ? 'stroke' : 'strokes'}
                        {item.customAudioDataUrl ? ' · Custom Audio' : ''}
                      </p>
                    </div>
                  </div>

                  {/* Row Actions */}
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <button
                      type="button"
                      onClick={() => audioService.playLearningItem(item)}
                      title="Test audio"
                      aria-label={`Play audio for ${item.label}`}
                      className="min-h-[40px] min-w-[40px] rounded-lg border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-wood)] flex items-center justify-center cursor-pointer"
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleMove(item, -1)}
                      title="Move earlier"
                      aria-label={`Move ${item.label} up`}
                      className="min-h-[40px] min-w-[40px] rounded-lg border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-wood)] flex items-center justify-center cursor-pointer"
                    >
                      <ArrowUp className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleMove(item, 1)}
                      title="Move later"
                      aria-label={`Move ${item.label} down`}
                      className="min-h-[40px] min-w-[40px] rounded-lg border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-wood)] flex items-center justify-center cursor-pointer"
                    >
                      <ArrowDown className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleToggleActive(item)}
                      title={item.isActive ? 'Hide from child mode' : 'Show in child mode'}
                      className="min-h-[40px] px-3 rounded-lg border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--surface-wood)] inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      {item.isActive ? (
                        <>
                          <Eye className="w-3.5 h-3.5 text-[var(--accent-success)]" />
                          <span>Active</span>
                        </>
                      ) : (
                        <>
                          <EyeOff className="w-3.5 h-3.5 text-[var(--text-secondary)]" />
                          <span>Hidden</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => onOpenTraceAuthoring(item.id)}
                      className="min-h-[40px] px-3 rounded-lg bg-[var(--surface-wood)] hover:bg-[var(--surface-tray)] text-xs font-semibold text-[var(--accent-guide)] inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <PenTool className="w-3.5 h-3.5" />
                      <span>Trace</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setIsCreating(false);
                        setFormError(null);
                        setEditingItem({ ...item });
                      }}
                      className="min-h-[40px] px-3 rounded-lg border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--surface-wood)] inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>

                    {confirmDeleteId === item.id ? (
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={async () => {
                            await onDeleteItem(item.id);
                            setConfirmDeleteId(null);
                          }}
                          className="min-h-[40px] px-3 rounded-lg bg-[var(--accent-primary-btn)] text-white text-xs font-semibold cursor-pointer"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="min-h-[40px] px-2.5 rounded-lg border border-[var(--border-subtle)] text-xs text-[var(--text-secondary)] cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(item.id)}
                        aria-label={`Delete ${item.label}`}
                        className="min-h-[40px] min-w-[40px] rounded-lg border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--accent-primary)] hover:border-[var(--accent-primary)] flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add / Edit Item Modal */}
      {editingItem && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-[var(--surface-scrim)] backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
        >
          <form
            onSubmit={handleSubmit}
            className="bg-[var(--surface-paper)] border border-[var(--border-subtle)] rounded-3xl w-full max-w-2xl p-6 sm:p-7 shadow-xl space-y-5 my-8"
          >
            <div className="flex items-center justify-between gap-4 pb-3 border-b border-[var(--border-subtle)]">
              <h3 className="font-display text-xl font-bold text-[var(--text-primary)]">
                {isCreating ? 'Add Learning Item' : `Edit "${editingItem.label}"`}
              </h3>
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--surface-wood)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <p className="text-sm font-medium text-[var(--accent-primary)] bg-[var(--accent-primary)]/10 rounded-xl px-4 py-2.5">
                {formError}
              </p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="space-y-1.5 text-xs font-semibold text-[var(--text-secondary)]">
                <span>Language</span>
                <select
                  value={editingItem.language}
                  onChange={(e) => {
                    const lang = e.target.value as LanguageCode;
                    setEditingItem({
                      ...editingItem,
                      language: lang,
                      fontFamilyOverride:
                        lang === 'ur'
                          ? "'Jameel Noori Nastaliq', 'Noto Nastaliq Urdu', serif"
                          : undefined,
                    });
                  }}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[var(--surface-input)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)]"
                >
                  <option value="en">English (LTR)</option>
                  <option value="ur">Urdu (RTL)</option>
                </select>
              </label>

              <label className="space-y-1.5 text-xs font-semibold text-[var(--text-secondary)]">
                <span>Module</span>
                <select
                  value={editingItem.moduleType}
                  onChange={(e) =>
                    setEditingItem({
                      ...editingItem,
                      moduleType: e.target.value as ModuleType,
                    })
                  }
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[var(--surface-input)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)]"
                >
                  <option value="alphabet">Alphabet</option>
                  <option value="word">Early Word</option>
                  <option value="counting">Counting</option>
                </select>
              </label>

              <label className="space-y-1.5 text-xs font-semibold text-[var(--text-secondary)]">
                <span>Primary Symbol (Letter / Word / Numeral)</span>
                <input
                  type="text"
                  required
                  dir={editingItem.language === 'ur' ? 'rtl' : 'ltr'}
                  value={editingItem.symbol}
                  onChange={(e) => setEditingItem({ ...editingItem, symbol: e.target.value })}
                  placeholder={editingItem.language === 'ur' ? 'مثال: ب' : 'e.g. A'}
                  className={`w-full min-h-[44px] px-3 rounded-xl bg-[var(--surface-input)] border border-[var(--border-subtle)] text-base text-[var(--text-primary)] ${
                    editingItem.language === 'ur' ? 'font-urdu-tight text-xl' : ''
                  }`}
                />
              </label>

              <label className="space-y-1.5 text-xs font-semibold text-[var(--text-secondary)]">
                <span>Secondary Symbol (optional lowercase / alt numeral)</span>
                <input
                  type="text"
                  value={editingItem.secondarySymbol ?? ''}
                  onChange={(e) =>
                    setEditingItem({ ...editingItem, secondarySymbol: e.target.value || undefined })
                  }
                  placeholder="e.g. a or ۵"
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[var(--surface-input)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)]"
                />
              </label>

              <label className="space-y-1.5 text-xs font-semibold text-[var(--text-secondary)]">
                <span>Display Label</span>
                <input
                  type="text"
                  required
                  dir={editingItem.language === 'ur' ? 'rtl' : 'ltr'}
                  value={editingItem.label}
                  onChange={(e) => setEditingItem({ ...editingItem, label: e.target.value })}
                  placeholder={editingItem.language === 'ur' ? 'مثال: بلی' : 'e.g. Apple'}
                  className={`w-full min-h-[44px] px-3 rounded-xl bg-[var(--surface-input)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] ${
                    editingItem.language === 'ur' ? 'font-urdu-tight text-lg' : ''
                  }`}
                />
              </label>

              <label className="space-y-1.5 text-xs font-semibold text-[var(--text-secondary)]">
                <span>Bilingual Translation Gloss</span>
                <input
                  type="text"
                  value={editingItem.bilingualGloss ?? ''}
                  onChange={(e) =>
                    setEditingItem({ ...editingItem, bilingualGloss: e.target.value || undefined })
                  }
                  placeholder="e.g. سیب or Cat"
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[var(--surface-input)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)]"
                />
              </label>

              <label className="space-y-1.5 text-xs font-semibold text-[var(--text-secondary)]">
                <span>Spoken Phonics Prompt (Web Speech fallback)</span>
                <input
                  type="text"
                  value={editingItem.phonicsPrompt}
                  onChange={(e) =>
                    setEditingItem({ ...editingItem, phonicsPrompt: e.target.value })
                  }
                  placeholder="Text read aloud if no custom audio clip"
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[var(--surface-input)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)]"
                />
              </label>

              <label className="space-y-1.5 text-xs font-semibold text-[var(--text-secondary)]">
                <span>Built-in Illustration</span>
                <select
                  value={editingItem.visualKey}
                  onChange={(e) => setEditingItem({ ...editingItem, visualKey: e.target.value })}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[var(--surface-input)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)]"
                >
                  {VISUAL_KEY_OPTIONS.map((v) => (
                    <option key={v.key} value={v.key}>
                      {v.label}
                    </option>
                  ))}
                </select>
              </label>

              {editingItem.moduleType === 'word' && (
                <>
                  <label className="space-y-1.5 text-xs font-semibold text-[var(--text-secondary)]">
                    <span>Everyday Word Theme</span>
                    <select
                      value={editingItem.themeCategory ?? 'animals'}
                      onChange={(e) =>
                        setEditingItem({
                          ...editingItem,
                          themeCategory: e.target.value as WordThemeCategory,
                        })
                      }
                      className="w-full min-h-[44px] px-3 rounded-xl bg-[var(--surface-input)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)]"
                    >
                      <option value="animals">Animals</option>
                      <option value="fruits">Fruits &amp; Food</option>
                      <option value="nature">Nature &amp; Sky</option>
                      <option value="home">Home &amp; Play</option>
                    </select>
                  </label>

                  <label className="space-y-1.5 text-xs font-semibold text-[var(--text-secondary)]">
                    <span>Linked Letter (Alphabet Filter)</span>
                    <input
                      type="text"
                      maxLength={4}
                      dir={editingItem.language === 'ur' ? 'rtl' : 'ltr'}
                      value={editingItem.linkedLetter ?? ''}
                      onChange={(e) =>
                        setEditingItem({
                          ...editingItem,
                          linkedLetter: e.target.value.trim() || undefined,
                        })
                      }
                      placeholder={editingItem.language === 'ur' ? 'مثال: ب' : 'e.g. B'}
                      className={`w-full min-h-[44px] px-3 rounded-xl bg-[var(--surface-input)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] ${
                        editingItem.language === 'ur' ? 'font-urdu-tight text-lg' : ''
                      }`}
                    />
                  </label>

                  <label className="space-y-1.5 text-xs font-semibold text-[var(--text-secondary)]">
                    <span>Letter-by-Letter Breakdown (comma separated)</span>
                    <input
                      type="text"
                      dir={editingItem.language === 'ur' ? 'rtl' : 'ltr'}
                      value={(editingItem.letterBreakdown ?? []).join(', ')}
                      onChange={(e) => {
                        const parts = e.target.value
                          .split(/[,،]+/)
                          .map((p) => p.trim())
                          .filter(Boolean);
                        setEditingItem({
                          ...editingItem,
                          letterBreakdown: parts.length > 0 ? parts : undefined,
                        });
                      }}
                      placeholder={editingItem.language === 'ur' ? 'مثال: آ، م' : 'e.g. C, A, T'}
                      className={`w-full min-h-[44px] px-3 rounded-xl bg-[var(--surface-input)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] ${
                        editingItem.language === 'ur' ? 'font-urdu-tight text-lg' : ''
                      }`}
                    />
                  </label>
                </>
              )}

              {editingItem.moduleType === 'counting' && (
                <label className="space-y-1.5 text-xs font-semibold text-[var(--text-secondary)]">
                  <span>Numeric Count Value (1–12)</span>
                  <input
                    type="number"
                    min={1}
                    max={12}
                    value={editingItem.numericValue ?? 1}
                    onChange={(e) =>
                      setEditingItem({
                        ...editingItem,
                        numericValue: Math.max(1, Math.min(12, Number(e.target.value) || 1)),
                      })
                    }
                    className="w-full min-h-[44px] px-3 rounded-xl bg-[var(--surface-input)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] tabular-nums"
                  />
                </label>
              )}

              <label className="space-y-1.5 text-xs font-semibold text-[var(--text-secondary)]">
                <span>Flutter / Local Audio Asset Path</span>
                <input
                  type="text"
                  value={editingItem.audioAssetPath ?? ''}
                  onChange={(e) =>
                    setEditingItem({ ...editingItem, audioAssetPath: e.target.value || undefined })
                  }
                  placeholder="assets/audio/en/alpha_a.mp3"
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[var(--surface-input)] border border-[var(--border-subtle)] font-mono text-xs text-[var(--text-primary)]"
                />
              </label>
            </div>

            {/* Offline Custom Audio & Image Upload Hooks */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[var(--border-subtle)]">
              <div className="space-y-2">
                <span className="text-xs font-semibold text-[var(--text-secondary)] block">
                  Offline Custom Audio Clip (.mp3, .wav, .m4a)
                </span>
                <div className="flex items-center gap-2">
                  <label className="min-h-[40px] px-3 rounded-xl bg-[var(--surface-wood)] hover:bg-[var(--surface-tray)] text-xs font-semibold text-[var(--text-primary)] inline-flex items-center gap-1.5 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{editingItem.customAudioDataUrl ? 'Replace Clip' : 'Upload Audio'}</span>
                    <input
                      type="file"
                      accept="audio/*"
                      className="hidden"
                      onChange={(e) => handleFileUpload(e.target.files?.[0], 'customAudioDataUrl')}
                    />
                  </label>
                  {editingItem.customAudioDataUrl && (
                    <>
                      <button
                        type="button"
                        onClick={() => audioService.playLearningItem(editingItem)}
                        className="min-h-[40px] px-3 rounded-xl border border-[var(--border-subtle)] text-xs font-semibold text-[var(--accent-success)] cursor-pointer"
                      >
                        Play
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setEditingItem({ ...editingItem, customAudioDataUrl: undefined })
                        }
                        className="text-xs text-[var(--text-secondary)] hover:text-[var(--accent-primary)] cursor-pointer"
                      >
                        Remove
                      </button>
                    </>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <span className="text-xs font-semibold text-[var(--text-secondary)] block">
                  Custom Card Image (optional override)
                </span>
                <div className="flex items-center gap-2">
                  <label className="min-h-[40px] px-3 rounded-xl bg-[var(--surface-wood)] hover:bg-[var(--surface-tray)] text-xs font-semibold text-[var(--text-primary)] inline-flex items-center gap-1.5 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{editingItem.customImageDataUrl ? 'Replace Image' : 'Upload Image'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleFileUpload(e.target.files?.[0], 'customImageDataUrl')}
                    />
                  </label>
                  {editingItem.customImageDataUrl && (
                    <button
                      type="button"
                      onClick={() =>
                        setEditingItem({ ...editingItem, customImageDataUrl: undefined })
                      }
                      className="text-xs text-[var(--text-secondary)] hover:text-[var(--accent-primary)] cursor-pointer"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-[var(--border-subtle)] flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="min-h-[44px] px-4 rounded-xl border border-[var(--border-subtle)] text-sm font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="wood-block wood-block-success min-h-[44px] px-5 rounded-xl text-white text-sm font-semibold cursor-pointer"
              >
                {saving ? 'Saving...' : 'Save Item'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
