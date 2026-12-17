import React, { useState } from 'react';
import { Database, FileSpreadsheet, Layers, LogOut, PenTool } from 'lucide-react';
import { AppSettings, ExportBundle, LearningItem, ThemeId, TracePath } from '../../types/curriculum';
import { CurriculumManager } from './CurriculumManager';
import { TracePathAuthoring } from './TracePathAuthoring';
import { BatchSheetImporter } from './BatchSheetImporter';
import { DataAndDriftExport } from './DataAndDriftExport';

interface Props {
  items: LearningItem[];
  traces: TracePath[];
  settings: AppSettings;
  themeId: ThemeId;
  onChangeTheme: (theme: ThemeId) => Promise<void>;
  onSaveItem: (item: LearningItem) => Promise<void>;
  onBulkSaveItems: (
    newItems: LearningItem[],
    mode: 'merge' | 'append'
  ) => Promise<{ importedCount: number; updatedCount: number }>;
  onDeleteItem: (id: string) => Promise<void>;
  onReorderItems: (reorderedSubset: LearningItem[]) => Promise<void>;
  onSaveTrace: (trace: TracePath) => Promise<void>;
  onExportJson: () => Promise<ExportBundle>;
  onImportJson: (bundle: ExportBundle, mode: 'replace' | 'merge') => Promise<void>;
  onResetDefaults: () => Promise<void>;
  onUpdateSettings: (next: AppSettings) => Promise<void>;
  onOpenLauncher: () => void;
  onExitAdmin: () => void;
}

type AdminTab = 'curriculum' | 'trace-author' | 'batch-sheet' | 'data-drift';

export const AdminWorkspace: React.FC<Props> = ({
  items,
  traces,
  settings,
  themeId,
  onChangeTheme,
  onSaveItem,
  onBulkSaveItems,
  onDeleteItem,
  onReorderItems,
  onSaveTrace,
  onExportJson,
  onImportJson,
  onResetDefaults,
  onUpdateSettings,
  onOpenLauncher,
  onExitAdmin,
}) => {
  const [activeTab, setActiveTab] = useState<AdminTab>('curriculum');
  const [traceAuthorItemId, setTraceAuthorItemId] = useState<string | null>(null);

  const handleOpenTraceAuthoring = (itemId: string) => {
    setTraceAuthorItemId(itemId);
    setActiveTab('trace-author');
  };

  return (
    <div className="space-y-6">
      {/* Admin Header & Tab Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[var(--border-subtle)]">
        <div className="space-y-1">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
            Parent &amp; Admin Studio
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Manage offline bilingual curriculum items, record multi-stroke trace paths, and export Flutter/Drift schemas.
          </p>
        </div>

        <button
          type="button"
          onClick={onExitAdmin}
          className="wood-block min-h-[44px] px-4 rounded-xl text-sm font-semibold text-[var(--text-primary)] inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <LogOut className="w-4 h-4 text-[var(--accent-primary)]" />
          <span>Return to Child Mode</span>
        </button>
      </div>

      {/* Tab Switcher */}
      <div className="inline-flex flex-wrap items-center p-1 bg-[var(--surface-wood)] border border-[var(--border-subtle)] rounded-xl gap-1">
        <button
          type="button"
          onClick={() => setActiveTab('curriculum')}
          className={`min-h-[44px] px-4 rounded-lg text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer ${
            activeTab === 'curriculum'
              ? 'bg-[var(--surface-paper)] text-[var(--text-primary)] shadow-xs border border-[var(--border-subtle)]'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>Curriculum Items</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('trace-author')}
          className={`min-h-[44px] px-4 rounded-lg text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer ${
            activeTab === 'trace-author'
              ? 'bg-[var(--surface-paper)] text-[var(--text-primary)] shadow-xs border border-[var(--border-subtle)]'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          <PenTool className="w-4 h-4" />
          <span>Trace Path Recorder</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('batch-sheet')}
          className={`min-h-[44px] px-4 rounded-lg text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer ${
            activeTab === 'batch-sheet'
              ? 'bg-[var(--surface-paper)] text-[var(--text-primary)] shadow-xs border border-[var(--border-subtle)]'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          <FileSpreadsheet className="w-4 h-4" />
          <span>Batch Sheet Import</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('data-drift')}
          className={`min-h-[44px] px-4 rounded-lg text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer ${
            activeTab === 'data-drift'
              ? 'bg-[var(--surface-paper)] text-[var(--text-primary)] shadow-xs border border-[var(--border-subtle)]'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          <Database className="w-4 h-4" />
          <span>Themes, Data &amp; Export</span>
        </button>
      </div>

      {/* Active Admin Panel */}
      {activeTab === 'curriculum' && (
        <CurriculumManager
          items={items}
          traces={traces}
          onSaveItem={onSaveItem}
          onDeleteItem={onDeleteItem}
          onReorderItems={onReorderItems}
          onOpenTraceAuthoring={handleOpenTraceAuthoring}
        />
      )}

      {activeTab === 'trace-author' && (
        <TracePathAuthoring
          items={items}
          traces={traces}
          initialItemId={traceAuthorItemId}
          onSaveTrace={onSaveTrace}
        />
      )}

      {activeTab === 'batch-sheet' && (
        <BatchSheetImporter
          existingItems={items}
          onCommitBatch={onBulkSaveItems}
          onJumpToCurriculum={() => setActiveTab('curriculum')}
        />
      )}

      {activeTab === 'data-drift' && (
        <DataAndDriftExport
          items={items}
          traces={traces}
          settings={settings}
          themeId={themeId}
          onChangeTheme={onChangeTheme}
          onExportJson={onExportJson}
          onImportJson={onImportJson}
          onResetDefaults={onResetDefaults}
          onUpdateSettings={onUpdateSettings}
          onOpenLauncher={onOpenLauncher}
        />
      )}
    </div>
  );
};
