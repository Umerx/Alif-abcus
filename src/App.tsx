import { useCallback, useEffect, useState } from 'react';
import { Lock } from 'lucide-react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import {
  AppSettings,
  ChildView,
  DisplayLanguageMode,
  ExportBundle,
  KidTemplateId,
  LearningItem,
  ThemeId,
  TracePath,
} from './types/curriculum';
import { curriculumRepository } from './services/curriculumRepository';
import { DEFAULT_SETTINGS } from './services/database';
import { audioService } from './services/audioService';
import { loadThemePreference, saveThemePreference } from './services/themeDb';
import { applyThemeAttribute } from './services/canvasThemeSync';
import { LanguageToolbar } from './components/LanguageToolbar';
import { HomeDesk } from './components/HomeDesk';
import { AlphabetWordStudio } from './components/AlphabetWordStudio';
import { GuidedTracingStudio } from './components/GuidedTracingStudio';
import { CountingStudio } from './components/CountingStudio';
import { ParentPinModal } from './components/ParentPinModal';
import { TemplateLauncherModal } from './components/TemplateLauncherModal';
import { AdminWorkspace } from './components/admin/AdminWorkspace';

const NAV_ITEMS: Array<{ view: ChildView; label: string }> = [
  { view: 'home', label: 'Home' },
  { view: 'learn', label: 'Letters' },
  { view: 'trace', label: 'Tracing' },
  { view: 'count', label: 'Counting' },
];

type PinModalPurpose = 'open-admin' | 'unlock-controls' | null;

export default function App() {
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<LearningItem[]>([]);
  const [traces, setTraces] = useState<TracePath[]>([]);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [themeId, setThemeId] = useState<ThemeId>('montessori-wood');

  const [childView, setChildView] = useState<ChildView>('home');
  const [isAdminOpen, setIsAdminOpen] = useState(false);
  const [pinModalPurpose, setPinModalPurpose] = useState<PinModalPurpose>(null);
  const [showLauncherModal, setShowLauncherModal] = useState(false);
  const [pendingTraceItemId, setPendingTraceItemId] = useState<string | null>(null);
  const [isTraceFocusMode, setIsTraceFocusMode] = useState(false);

  useEffect(() => {
    let mounted = true;
    applyThemeAttribute('montessori-wood');

    Promise.all([curriculumRepository.initialize(), loadThemePreference()])
      .then(([snapshot, storedTheme]) => {
        if (!mounted) return;
        setItems(snapshot.items);
        setTraces(snapshot.traces);
        setSettings(snapshot.settings);
        audioService.setSoundEnabled(snapshot.settings.soundEnabled);
        setThemeId(storedTheme);
        applyThemeAttribute(storedTheme);
        if (!snapshot.settings.hasCompletedLauncher) {
          setShowLauncherModal(true);
        }
        setLoading(false);
      })
      .catch(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const handleChangeTheme = useCallback(async (nextTheme: ThemeId) => {
    setThemeId(nextTheme);
    applyThemeAttribute(nextTheme);
    audioService.playWoodTap(2);
    await saveThemePreference(nextTheme);
  }, []);

  const handleUpdateSettings = useCallback(async (next: AppSettings) => {
    setSettings(next);
    audioService.setSoundEnabled(next.soundEnabled);
    await curriculumRepository.saveSettings(next);
  }, []);

  const handleChangeLanguage = (mode: DisplayLanguageMode) => {
    audioService.playWoodTap(1);
    handleUpdateSettings({ ...settings, preferredLanguage: mode });
  };

  const handleChangeTemplate = (nextTemplate: KidTemplateId) => {
    audioService.playWoodTap(3);
    handleUpdateSettings({
      ...settings,
      kidTemplate: nextTemplate,
      hasCompletedLauncher: true,
    });
  };

  const handleLockControls = () => {
    audioService.playWoodTap(2);
    handleUpdateSettings({ ...settings, controlsLocked: true });
  };

  const handleToggleSound = () => {
    const nextSound = !settings.soundEnabled;
    handleUpdateSettings({ ...settings, soundEnabled: nextSound });
    if (nextSound) {
      audioService.setSoundEnabled(true);
      audioService.playWoodTap(3);
    }
  };

  const handleApplyLauncher = async (selection: {
    kidTemplate: KidTemplateId;
    preferredLanguage: DisplayLanguageMode;
    themeId: ThemeId;
    controlsLocked: boolean;
  }) => {
    await handleChangeTheme(selection.themeId);
    await handleUpdateSettings({
      ...settings,
      kidTemplate: selection.kidTemplate,
      preferredLanguage: selection.preferredLanguage,
      controlsLocked: selection.controlsLocked,
      hasCompletedLauncher: true,
    });
    setShowLauncherModal(false);
    setIsAdminOpen(false);
  };

  const handleDismissLauncher = () => {
    setShowLauncherModal(false);
    if (!settings.hasCompletedLauncher) {
      handleUpdateSettings({ ...settings, hasCompletedLauncher: true });
    }
  };

  const handleOpenTraceForItem = (item: LearningItem) => {
    setPendingTraceItemId(item.id);
    setChildView('trace');
    setIsAdminOpen(false);
    audioService.playWoodTap(4);
  };

  const handleSaveItem = async (item: LearningItem) => {
    const updated = await curriculumRepository.saveItem(item);
    setItems(updated);
  };

  const handleBulkSaveItems = async (
    newItems: LearningItem[],
    mode: 'merge' | 'append'
  ) => {
    const result = await curriculumRepository.bulkSaveItems(newItems, mode);
    setItems(result.items);
    return {
      importedCount: result.importedCount,
      updatedCount: result.updatedCount,
    };
  };

  const handleDeleteItem = async (id: string) => {
    const result = await curriculumRepository.deleteItem(id);
    setItems(result.items);
    setTraces(result.traces);
  };

  const handleReorderItems = async (subset: LearningItem[]) => {
    const updated = await curriculumRepository.reorderItems(subset);
    setItems(updated);
  };

  const handleSaveTrace = async (trace: TracePath) => {
    const updated = await curriculumRepository.saveTracePath(trace);
    setTraces(updated);
  };

  const handleExportJson = async (): Promise<ExportBundle> => {
    return curriculumRepository.exportBundle();
  };

  const handleImportJson = async (bundle: ExportBundle, mode: 'replace' | 'merge') => {
    const res = await curriculumRepository.importBundle(bundle, mode);
    setItems(res.items);
    setTraces(res.traces);
  };

  const handleResetDefaults = async () => {
    const snapshot = await curriculumRepository.resetToSeedDefaults();
    setItems(snapshot.items);
    setTraces(snapshot.traces);
    setSettings(snapshot.settings);
  };

  const handleNavClick = (view: ChildView) => {
    setIsAdminOpen(false);
    setIsTraceFocusMode(false);
    setChildView(view);
    audioService.playWoodTap(0);
  };

  const handlePinUnlocked = () => {
    const purpose = pinModalPurpose;
    setPinModalPurpose(null);
    if (purpose === 'open-admin') {
      setIsAdminOpen(true);
    } else if (purpose === 'unlock-controls') {
      audioService.playWoodTap(3);
      handleUpdateSettings({ ...settings, controlsLocked: false });
    }
  };

  const activeKidTemplate: KidTemplateId = settings.kidTemplate ?? 'tiles';
  const controlsLocked = settings.controlsLocked ?? false;

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen flex flex-col bg-[var(--background)] text-[var(--text-primary)] transition-colors duration-200">
        {/* Strict 3-Zone Top Bar Contract */}
        <header className="sticky top-0 z-30 bg-[var(--background)]/95 backdrop-blur-sm border-b border-[var(--border-subtle)]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
            {/* Zone 1: Single-element wordmark */}
            <button
              type="button"
              onClick={() => handleNavClick('home')}
              className="font-display text-xl font-bold tracking-tight text-[var(--text-primary)] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent-guide)]"
            >
              Alif &amp; Abacus
            </button>

            {/* Zone 2: Clean single-line text nav links (4 Child Modes only) */}
            <nav
              aria-label="Primary navigation"
              className={`${
                childView === 'trace' && !isAdminOpen ? 'flex' : 'hidden sm:flex'
              } items-center gap-3.5 sm:gap-7 text-xs sm:text-sm font-medium text-[var(--text-secondary)] overflow-x-auto no-scrollbar`}
            >
              {NAV_ITEMS.map((nav) => {
                const active = !isAdminOpen && childView === nav.view;
                return (
                  <button
                    key={nav.view}
                    type="button"
                    onClick={() => handleNavClick(nav.view)}
                    className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                      active
                        ? 'text-[var(--text-primary)] border-[var(--accent-primary)] font-semibold'
                        : 'border-transparent hover:text-[var(--text-primary)] hover:border-[var(--border-subtle)]'
                    }`}
                  >
                    {nav.label}
                  </button>
                );
              })}
            </nav>

            {/* Zone 3: Single primary action (Parent Area PIN Gate / Child Mode) */}
            <div className="shrink-0">
              {isAdminOpen ? (
                <button
                  type="button"
                  onClick={() => setIsAdminOpen(false)}
                  className="min-h-[42px] px-4 py-2 rounded-xl bg-[var(--text-primary)] text-[var(--surface-paper)] text-xs font-semibold hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Child Mode
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setPinModalPurpose('open-admin')}
                  className="min-h-[42px] px-4 py-2 rounded-xl bg-[var(--surface-wood)] border border-[var(--border-subtle)] text-[var(--text-primary)] text-xs font-semibold hover:bg-[var(--surface-tray)] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Lock className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                  <span>Parent Area</span>
                </button>
              )}
            </div>
          </div>
        </header>

        {/* Main Content Workspace (expands cleanly for Tracing Studio & Parent Recorder) */}
        <main
          className={`flex-1 w-full mx-auto px-4 sm:px-6 py-5 sm:py-7 pb-24 sm:pb-12 transition-[max-width] duration-200 ${
            childView === 'trace' || isAdminOpen ? 'max-w-[1400px]' : 'max-w-6xl'
          }`}
        >
          {loading ? (
            <div className="bg-[var(--surface-paper)] border border-[var(--border-subtle)] rounded-3xl p-12 text-center space-y-2">
              <p className="font-display text-xl font-semibold text-[var(--text-primary)]">
                Preparing offline Montessori studio...
              </p>
              <p className="text-sm text-[var(--text-secondary)]">
                Loading English A–Z, Urdu Haroof, and trace paths from local storage.
              </p>
            </div>
          ) : isAdminOpen ? (
            <AdminWorkspace
              items={items}
              traces={traces}
              settings={settings}
              themeId={themeId}
              onChangeTheme={handleChangeTheme}
              onSaveItem={handleSaveItem}
              onBulkSaveItems={handleBulkSaveItems}
              onDeleteItem={handleDeleteItem}
              onReorderItems={handleReorderItems}
              onSaveTrace={handleSaveTrace}
              onExportJson={handleExportJson}
              onImportJson={handleImportJson}
              onResetDefaults={handleResetDefaults}
              onUpdateSettings={handleUpdateSettings}
              onOpenLauncher={() => setShowLauncherModal(true)}
              onExitAdmin={() => setIsAdminOpen(false)}
            />
          ) : (
            <div className="space-y-5">
              {/* Universal Switchable & Lockable Mode Dropdown — Present on EVERY Child Mode */}
              <LanguageToolbar
                kidTemplate={activeKidTemplate}
                onChangeTemplate={handleChangeTemplate}
                languageMode={settings.preferredLanguage}
                onChangeLanguage={handleChangeLanguage}
                soundEnabled={settings.soundEnabled}
                onToggleSound={handleToggleSound}
                themeId={themeId}
                onChangeTheme={handleChangeTheme}
                controlsLocked={controlsLocked}
                onLockControls={handleLockControls}
                onRequestUnlockControls={() => setPinModalPurpose('unlock-controls')}
                onOpenLauncher={() => setShowLauncherModal(true)}
              />

              <AnimatePresence mode="wait">
                <motion.div
                  key={`${childView}-${activeKidTemplate}`}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                >
                  {childView === 'home' && (
                    <HomeDesk
                      languageMode={settings.preferredLanguage}
                      kidTemplate={activeKidTemplate}
                      items={items}
                      traces={traces}
                      onNavigate={handleNavClick}
                    />
                  )}

                  {childView === 'learn' && (
                    <AlphabetWordStudio
                      languageMode={settings.preferredLanguage}
                      kidTemplate={activeKidTemplate}
                      items={items}
                      onOpenTraceForItem={handleOpenTraceForItem}
                    />
                  )}

                  {childView === 'trace' && (
                    <GuidedTracingStudio
                      languageMode={settings.preferredLanguage}
                      kidTemplate={activeKidTemplate}
                      items={items}
                      traces={traces}
                      guideOpacity={settings.guideOpacity}
                      initialItemId={pendingTraceItemId}
                      onClearInitialItem={() => setPendingTraceItemId(null)}
                      handedness={settings.handedness ?? 'right'}
                      onChangeHandedness={(nextHandedness) =>
                        handleUpdateSettings({ ...settings, handedness: nextHandedness })
                      }
                      tracingStage={settings.tracingStage ?? 'track'}
                      onChangeTracingStage={(nextStage) =>
                        handleUpdateSettings({ ...settings, tracingStage: nextStage })
                      }
                      strokeWidthPreset={settings.strokeWidthPreset ?? 'medium'}
                      onChangeStrokeWidthPreset={(nextPreset) =>
                        handleUpdateSettings({ ...settings, strokeWidthPreset: nextPreset })
                      }
                      isFocusMode={isTraceFocusMode}
                      onToggleFocusMode={setIsTraceFocusMode}
                    />
                  )}

                  {childView === 'count' && (
                    <CountingStudio
                      languageMode={settings.preferredLanguage}
                      kidTemplate={activeKidTemplate}
                      items={items}
                      onOpenTraceForItem={handleOpenTraceForItem}
                    />
                  )}
                </motion.div>
              </AnimatePresence>
            </div>
          )}
        </main>

        {/* Mobile Compact Bottom Tab Bar (4 Child Modes; hidden in Trace where thumb deck sits) */}
        {!isAdminOpen && childView !== 'trace' && (
          <nav
            aria-label="Mobile navigation"
            className="sm:hidden fixed bottom-0 left-0 right-0 z-30 bg-[var(--surface-overlay)] backdrop-blur-md border-t border-[var(--border-subtle)]"
          >
            <div className="grid grid-cols-4 h-14">
              {NAV_ITEMS.map((nav) => {
                const active = childView === nav.view;
                return (
                  <button
                    key={nav.view}
                    type="button"
                    onClick={() => handleNavClick(nav.view)}
                    className={`flex items-center justify-center text-xs font-semibold cursor-pointer whitespace-nowrap ${
                      active ? 'text-[var(--accent-primary)]' : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    {nav.label}
                  </button>
                );
              })}
            </div>
          </nav>
        )}

        {/* Quiet Footer */}
        <footer className="hidden sm:block border-t border-[var(--border-subtle)] bg-[var(--background)]">
          <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between text-xs text-[var(--text-secondary)]">
            <span>Alif &amp; Abacus · Offline-First Bilingual Montessori Studio</span>
            <span>Local IndexedDB · Drift JSON Ready</span>
          </div>
        </footer>

        {/* Parent Template & Theme Launcher Modal */}
        <TemplateLauncherModal
          key={showLauncherModal ? 'launcher-open' : 'launcher-closed'}
          isOpen={showLauncherModal}
          initialTemplate={activeKidTemplate}
          initialLanguage={settings.preferredLanguage}
          initialTheme={themeId}
          initialLocked={controlsLocked}
          canDismiss={Boolean(settings.hasCompletedLauncher)}
          onConfirm={handleApplyLauncher}
          onClose={handleDismissLauncher}
        />

        {/* Parent PIN Gate (used for Parent Area & Unlocking Child Controls) */}
        <ParentPinModal
          isOpen={pinModalPurpose !== null}
          expectedPin={settings.adminPin}
          title={
            pinModalPurpose === 'unlock-controls'
              ? 'Unlock Child Controls'
              : 'Parent & Admin Gate'
          }
          subtitle={
            pinModalPurpose === 'unlock-controls'
              ? 'Enter your 4-digit Parent PIN to unlock layout, language, and theme switching.'
              : 'Enter the 4-digit Parent PIN to edit curriculum, import Excel sheets, and record trace paths.'
          }
          onUnlock={handlePinUnlocked}
          onClose={() => setPinModalPurpose(null)}
        />
      </div>
    </MotionConfig>
  );
}
