import React, { useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileCode2,
  KeyRound,
  LayoutGrid,
  Lock,
  Palette,
  RotateCcw,
  Sparkles,
  Unlock,
  Upload,
} from 'lucide-react';
import {
  AppSettings,
  ExportBundle,
  KidTemplateId,
  LearningItem,
  ThemeId,
  TracePath,
} from '../../types/curriculum';
import {
  getFlutterDriftReferenceFiles,
  triggerTextDownload,
} from '../../services/driftExportService';
import { THEME_OPTIONS } from '../../services/canvasThemeSync';
import { KID_TEMPLATE_OPTIONS } from '../TemplateLauncherModal';

interface Props {
  items: LearningItem[];
  traces: TracePath[];
  settings: AppSettings;
  themeId: ThemeId;
  onChangeTheme: (theme: ThemeId) => Promise<void>;
  onExportJson: () => Promise<ExportBundle>;
  onImportJson: (bundle: ExportBundle, mode: 'replace' | 'merge') => Promise<void>;
  onResetDefaults: () => Promise<void>;
  onUpdateSettings: (next: AppSettings) => Promise<void>;
  onOpenLauncher: () => void;
}

export const DataAndDriftExport: React.FC<Props> = ({
  items,
  traces,
  settings,
  themeId,
  onChangeTheme,
  onExportJson,
  onImportJson,
  onResetDefaults,
  onUpdateSettings,
  onOpenLauncher,
}) => {
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [statusMessage, setStatusMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );
  const [confirmReset, setConfirmReset] = useState(false);
  const [newPin, setNewPin] = useState(settings.adminPin);
  const [selectedDartFile, setSelectedDartFile] = useState('tables.dart');
  const [copiedFile, setCopiedFile] = useState<string | null>(null);

  const liveBundle: ExportBundle = useMemo(
    () => ({
      schemaVersion: '1.1.0',
      exportedAt: new Date().toISOString(),
      appName: 'Alif & Abacus',
      driftCompatible: true,
      learningItems: items,
      tracePaths: traces,
    }),
    [items, traces]
  );

  const dartFiles = useMemo(
    () => getFlutterDriftReferenceFiles(liveBundle),
    [liveBundle]
  );

  const activeReference =
    dartFiles.find((f) => f.filename === selectedDartFile) ?? dartFiles[0];

  const handleDownloadSnapshot = async () => {
    const bundle = await onExportJson();
    triggerTextDownload(
      'alif-abacus-curriculum.json',
      JSON.stringify(bundle, null, 2),
      'application/json'
    );
    setStatusMessage({
      type: 'ok',
      text: `Exported ${bundle.learningItems.length} items and ${bundle.tracePaths.length} trace paths.`,
    });
  };

  const handleImportFile = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as ExportBundle;
        await onImportJson(parsed, importMode);
        setStatusMessage({
          type: 'ok',
          text: `Imported ${parsed.learningItems.length} items and ${parsed.tracePaths.length} trace paths (${importMode}).`,
        });
      } catch (err) {
        setStatusMessage({
          type: 'err',
          text: err instanceof Error ? err.message : 'Failed to parse JSON bundle.',
        });
      }
    };
    reader.readAsText(file);
  };

  const handlePinSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{4}$/.test(newPin)) {
      setStatusMessage({ type: 'err', text: 'Admin PIN must be exactly 4 numeric digits.' });
      return;
    }
    await onUpdateSettings({ ...settings, adminPin: newPin });
    setStatusMessage({ type: 'ok', text: 'Parent/Admin PIN updated in local database.' });
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(activeReference.content);
      setCopiedFile(activeReference.filename);
      window.setTimeout(() => setCopiedFile(null), 1800);
    } catch {
      // Clipboard fallback ignored cleanly
    }
  };

  return (
    <div className="space-y-8">
      {statusMessage && (
        <div
          className={`rounded-2xl px-4 py-3 text-sm font-medium flex items-center gap-2.5 border ${
            statusMessage.type === 'ok'
              ? 'bg-[var(--accent-success)]/10 border-[var(--accent-success)]/30 text-[var(--accent-success)]'
              : 'bg-[var(--accent-primary)]/10 border-[var(--accent-primary)]/30 text-[var(--accent-primary)]'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusMessage.text}</span>
        </div>
      )}

      {/* Kid Layout Template & Child Controls Lock Card */}
      <div className="bg-[var(--surface-paper)] border border-[var(--border-subtle)] rounded-2xl p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <LayoutGrid className="w-5 h-5 text-[var(--accent-primary)]" />
              <h3 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                Kid Layout Template &amp; Child Lock
              </h3>
            </div>
            <p className="text-sm text-[var(--text-secondary)]">
              Choose the simplified child interface style and control whether children can switch modes without the Parent PIN.
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenLauncher}
            className="wood-block wood-block-primary min-h-[44px] px-4 rounded-xl text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            <span>Open Template Launcher</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {KID_TEMPLATE_OPTIONS.map((opt) => {
            const active = (settings.kidTemplate ?? 'tiles') === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={async () => {
                  await onUpdateSettings({
                    ...settings,
                    kidTemplate: opt.id as KidTemplateId,
                    hasCompletedLauncher: true,
                  });
                  setStatusMessage({
                    type: 'ok',
                    text: `Switched child layout template to ${opt.label}.`,
                  });
                }}
                aria-pressed={active}
                className={`text-left rounded-2xl p-4 border transition-all cursor-pointer space-y-1.5 ${
                  active
                    ? 'bg-[var(--surface-wood)] border-[var(--accent-primary)] ring-2 ring-[var(--accent-primary)]/30'
                    : 'bg-[var(--surface-input)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-sm font-bold text-[var(--text-primary)]">
                    {opt.label}
                  </span>
                  {active && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-success)]">
                      <Check className="w-3.5 h-3.5" />
                      Active
                    </span>
                  )}
                </div>
                <p className="text-xs font-semibold text-[var(--accent-guide)]">{opt.ageRange}</p>
                <p className="text-xs text-[var(--text-secondary)] leading-snug">
                  {opt.description}
                </p>
              </button>
            );
          })}
        </div>

        <div className="pt-4 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-0.5">
            <p className="text-sm font-semibold text-[var(--text-primary)]">
              Lock Child Mode Switcher Dropdown
            </p>
            <p className="text-xs text-[var(--text-secondary)]">
              When locked, switching Kid Layout, Language, Theme, or Sound in Child Mode requires your 4-digit Parent PIN.
            </p>
          </div>
          <button
            type="button"
            onClick={async () => {
              const nextLocked = !(settings.controlsLocked ?? false);
              await onUpdateSettings({ ...settings, controlsLocked: nextLocked });
              setStatusMessage({
                type: 'ok',
                text: nextLocked
                  ? 'Child Mode controls are now locked behind the Parent PIN.'
                  : 'Child Mode controls are now unlocked for quick switching.',
              });
            }}
            className={`min-h-[44px] px-4 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
              settings.controlsLocked
                ? 'bg-[var(--accent-primary-btn)] text-white border-[var(--accent-primary-shadow)]'
                : 'bg-[var(--surface-wood)] text-[var(--text-primary)] border-[var(--border-subtle)] hover:bg-[var(--surface-tray)]'
            }`}
          >
            {settings.controlsLocked ? (
              <>
                <Lock className="w-4 h-4" />
                <span>Locked (PIN Required)</span>
              </>
            ) : (
              <>
                <Unlock className="w-4 h-4 text-[var(--accent-success)]" />
                <span>Unlocked (Switchable)</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Workspace & Canvas Theme Selector Card */}
      <div className="bg-[var(--surface-paper)] border border-[var(--border-subtle)] rounded-2xl p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Palette className="w-5 h-5 text-[var(--accent-primary)]" />
              <h3 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                Workspace &amp; Canvas Theme
              </h3>
            </div>
            <p className="text-sm text-[var(--text-secondary)]">
              Choose a Montessori-friendly palette for both app surfaces and the interactive tracing canvas. Stored offline in Dexie IndexedDB.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {THEME_OPTIONS.map((option) => {
            const active = option.id === themeId;
            return (
              <button
                key={option.id}
                type="button"
                onClick={() => {
                  onChangeTheme(option.id);
                  setStatusMessage({
                    type: 'ok',
                    text: `Switched workspace and canvas theme to ${option.label}.`,
                  });
                }}
                aria-pressed={active}
                className={`text-left rounded-2xl p-4 border transition-all cursor-pointer space-y-3 ${
                  active
                    ? 'bg-[var(--surface-wood)] border-[var(--accent-primary)] ring-2 ring-[var(--accent-primary)]/30'
                    : 'bg-[var(--surface-input)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                }`}
              >
                {/* Mini Surface + Canvas Swatch Preview */}
                <div
                  className="h-14 rounded-xl border border-[var(--border-subtle)] p-2.5 flex items-center justify-between"
                  style={{ backgroundColor: option.swatches.paper }}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="w-6 h-6 rounded-lg border border-black/10"
                      style={{ backgroundColor: option.swatches.wood }}
                    />
                    <span
                      className="font-display text-base font-bold"
                      style={{ color: option.swatches.ink }}
                    >
                      A · ب
                    </span>
                  </div>
                  <span
                    className="w-5 h-5 rounded-full border border-white/40"
                    style={{ backgroundColor: option.swatches.accent }}
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-sm font-bold text-[var(--text-primary)]">
                      {option.label}
                    </span>
                    {active && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-success)]">
                        <Check className="w-3.5 h-3.5" />
                        Active
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[var(--text-secondary)] leading-snug">
                    {option.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Top Grid: JSON Backup & App Settings */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Local Backup & Import */}
        <div className="bg-[var(--surface-paper)] border border-[var(--border-subtle)] rounded-2xl p-6 space-y-5">
          <div className="space-y-1">
            <h3 className="font-display text-lg font-semibold text-[var(--text-primary)]">
              Offline Database Backup &amp; Restore
            </h3>
            <p className="text-sm text-[var(--text-secondary)] tabular-nums">
              {items.length} learning items · {traces.length} trace paths stored offline in IndexedDB.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleDownloadSnapshot}
              className="wood-block wood-block-guide min-h-[46px] px-4 rounded-xl text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Export JSON Bundle</span>
            </button>

            <label className="wood-block min-h-[46px] px-4 rounded-xl text-[var(--text-primary)] text-sm font-semibold inline-flex items-center gap-2 cursor-pointer">
              <Upload className="w-4 h-4 text-[var(--accent-primary)]" />
              <span>Import JSON</span>
              <input
                type="file"
                accept="application/json"
                className="hidden"
                onChange={(e) => handleImportFile(e.target.files?.[0])}
              />
            </label>
          </div>

          <div className="flex items-center gap-4 text-xs text-[var(--text-secondary)]">
            <span>Import strategy:</span>
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="radio"
                name="importMode"
                checked={importMode === 'merge'}
                onChange={() => setImportMode('merge')}
                className="accent-[var(--accent-guide)]"
              />
              <span>Merge with existing</span>
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="radio"
                name="importMode"
                checked={importMode === 'replace'}
                onChange={() => setImportMode('replace')}
                className="accent-[var(--accent-guide)]"
              />
              <span>Replace all data</span>
            </label>
          </div>

          <div className="pt-4 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-[var(--text-secondary)]">
              Restore built-in English A–Z, Urdu Haroof &amp; 1–10 seed curriculum.
            </span>
            {confirmReset ? (
              <div className="inline-flex items-center gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    await onResetDefaults();
                    setConfirmReset(false);
                    setStatusMessage({
                      type: 'ok',
                      text: 'Restored default bilingual seed items and trace paths.',
                    });
                  }}
                  className="min-h-[40px] px-3.5 rounded-lg bg-[var(--accent-primary-btn)] text-white text-xs font-semibold cursor-pointer"
                >
                  Confirm Reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="min-h-[40px] px-3 rounded-lg border border-[var(--border-subtle)] text-xs text-[var(--text-secondary)] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="min-h-[40px] px-3.5 rounded-xl border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--accent-primary)] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Seed Data</span>
              </button>
            )}
          </div>
        </div>

        {/* Security & Canvas Preferences */}
        <div className="bg-[var(--surface-paper)] border border-[var(--border-subtle)] rounded-2xl p-6 space-y-5">
          <div className="space-y-1">
            <h3 className="font-display text-lg font-semibold text-[var(--text-primary)]">
              Parent Gate &amp; Tracing Defaults
            </h3>
            <p className="text-sm text-[var(--text-secondary)]">
              Customize your 4-digit parent lock PIN and background guide visibility.
            </p>
          </div>

          <form onSubmit={handlePinSave} className="flex flex-wrap items-end gap-3">
            <label className="space-y-1.5 text-xs font-semibold text-[var(--text-secondary)]">
              <span>4-Digit Parent PIN</span>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-[var(--text-secondary)] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  maxLength={4}
                  inputMode="numeric"
                  value={newPin}
                  onChange={(e) => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  className="w-36 min-h-[44px] pl-9 pr-3 rounded-xl bg-[var(--surface-input)] border border-[var(--border-subtle)] font-mono text-sm text-[var(--text-primary)] tracking-widest"
                />
              </div>
            </label>
            <button
              type="submit"
              className="wood-block min-h-[44px] px-4 rounded-xl text-sm font-semibold text-[var(--text-primary)] cursor-pointer"
            >
              Update PIN
            </button>
          </form>

          <div className="pt-4 border-t border-[var(--border-subtle)] space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-secondary)] tabular-nums">
              <span>Child Canvas Background Guide Opacity</span>
              <span>{Math.round(settings.guideOpacity * 100)}%</span>
            </div>
            <input
              type="range"
              min={0.15}
              max={0.55}
              step={0.02}
              value={settings.guideOpacity}
              onChange={(e) =>
                onUpdateSettings({ ...settings, guideOpacity: Number(e.target.value) })
              }
              className="w-full accent-[var(--accent-primary)]"
            />
          </div>

          <div className="pt-4 border-t border-[var(--border-subtle)] space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[var(--text-secondary)]">
                Default Tracing Path Width (Thin / Medium / Bold)
              </span>
            </div>
            <div className="inline-flex items-center p-1 bg-[var(--surface-wood)] border border-[var(--border-subtle)] rounded-xl">
              {(
                [
                  { id: 'thin', label: 'Thin' },
                  { id: 'medium', label: 'Medium (Default)' },
                  { id: 'bold', label: 'Bold' },
                ] as const
              ).map((opt) => {
                const active = (settings.strokeWidthPreset ?? 'medium') === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      onUpdateSettings({ ...settings, strokeWidthPreset: opt.id });
                      setStatusMessage({
                        type: 'ok',
                        text: `Updated default tracing path width to ${opt.label}.`,
                      });
                    }}
                    className={`min-h-[40px] px-3.5 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                      active
                        ? 'bg-[var(--surface-paper)] text-[var(--text-primary)] shadow-xs border border-[var(--border-subtle)]'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-4 border-t border-[var(--border-subtle)] space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[var(--text-secondary)]">
                Tablet Tracing Handedness (Retractable Drawer Edge)
              </span>
            </div>
            <div className="inline-flex items-center p-1 bg-[var(--surface-wood)] border border-[var(--border-subtle)] rounded-xl">
              {(
                [
                  { id: 'right', label: 'Right-Handed' },
                  { id: 'left', label: 'Left-Handed' },
                ] as const
              ).map((opt) => {
                const active = (settings.handedness ?? 'right') === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onUpdateSettings({ ...settings, handedness: opt.id })}
                    className={`min-h-[40px] px-4 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                      active
                        ? 'bg-[var(--surface-paper)] text-[var(--text-primary)] shadow-xs border border-[var(--border-subtle)]'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Flutter / Drift Schema & Reference Files Studio */}
      <div className="bg-[var(--surface-paper)] border border-[var(--border-subtle)] rounded-2xl p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <FileCode2 className="w-5 h-5 text-[var(--accent-guide)]" />
              <h3 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                Flutter &amp; Drift SQLite Reference Pack
              </h3>
            </div>
            <p className="text-sm text-[var(--text-secondary)]">
              Download matching Dart table definitions, Drift database importer, Flutter CustomPainter, and your live authored trace JSON.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyCode}
              className="min-h-[42px] px-3.5 rounded-xl border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--surface-wood)] inline-flex items-center gap-1.5 cursor-pointer"
            >
              {copiedFile === activeReference.filename ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[var(--accent-success)]" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy File</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() =>
                triggerTextDownload(
                  activeReference.filename,
                  activeReference.content,
                  activeReference.language === 'json' ? 'application/json' : 'text/plain'
                )
              }
              className="wood-block wood-block-primary min-h-[42px] px-4 rounded-xl text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download {activeReference.filename}</span>
            </button>
          </div>
        </div>

        {/* File Selector Tabs */}
        <div className="flex flex-wrap items-center gap-2 border-b border-[var(--border-subtle)] pb-3">
          {dartFiles.map((file) => {
            const active = file.filename === activeReference.filename;
            return (
              <button
                key={file.filename}
                type="button"
                onClick={() => setSelectedDartFile(file.filename)}
                className={`min-h-[40px] px-3.5 rounded-lg font-mono text-xs font-medium cursor-pointer transition-colors ${
                  active
                    ? 'bg-[var(--text-primary)] text-[var(--surface-paper)]'
                    : 'bg-[var(--surface-wood)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {file.filename}
              </button>
            );
          })}
        </div>

        <div className="space-y-2">
          <p className="text-xs text-[var(--text-secondary)]">
            <strong className="text-[var(--text-primary)]">{activeReference.title}</strong> — {activeReference.summary}
          </p>
          <pre className="p-4 rounded-2xl bg-[#16191D] text-[#EFE9DC] border border-[var(--border-subtle)] text-xs font-mono overflow-x-auto max-h-[420px] leading-relaxed">
            {activeReference.content}
          </pre>
        </div>
      </div>
    </div>
  );
};
