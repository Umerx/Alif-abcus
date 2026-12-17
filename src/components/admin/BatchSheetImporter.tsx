import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  ClipboardCopy,
  ClipboardPaste,
  Copy,
  Database,
  Download,
  FileSpreadsheet,
  Keyboard,
  Plus,
  Save,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { LanguageCode, LearningItem, ModuleType } from '../../types/curriculum';
import { VISUAL_KEY_OPTIONS } from '../MontessoriIllustration';
import {
  ALL_FIELD_KEYS,
  BatchDraftRow,
  buildPresetColumns,
  columnIndexToExcelLetter,
  createBlankRow,
  createCustomColumn,
  createSampleRows,
  CURRICULUM_FIELD_META,
  CurriculumFieldKey,
  deleteHeaderTemplate,
  exportSheetToCsv,
  exportSheetToXlsx,
  formatHeadersForClipboard,
  inferFieldKeyFromHeader,
  learningItemsToRows,
  loadSavedHeaderTemplates,
  looksLikeHeaderRow,
  parseClipboardMatrix,
  parseSpreadsheetFile,
  SavedHeaderTemplate,
  saveHeaderTemplate,
  SHEET_PRESETS,
  SheetColumnDef,
  SheetPresetId,
  validateBatchRows,
} from '../../services/batchSheetService';

interface Props {
  existingItems: LearningItem[];
  onCommitBatch: (
    items: LearningItem[],
    mode: 'merge' | 'append'
  ) => Promise<{ importedCount: number; updatedCount: number }>;
  onJumpToCurriculum: () => void;
  jumpLabel?: string;
}

const URDU_RTL_FIELDS = new Set<CurriculumFieldKey>([
  'symbol',
  'secondarySymbol',
  'label',
  'phonicsPrompt',
  'linkedLetter',
  'letterBreakdown',
]);

export const BatchSheetImporter: React.FC<Props> = ({
  existingItems,
  onCommitBatch,
  onJumpToCurriculum,
  jumpLabel = 'View in Curriculum Items',
}) => {
  const [activePreset, setActivePreset] = useState<SheetPresetId>('alphabet');
  const [columns, setColumns] = useState<SheetColumnDef[]>(() =>
    buildPresetColumns('alphabet')
  );
  const [rows, setRows] = useState<BatchDraftRow[]>(() => {
    const initCols = buildPresetColumns('alphabet');
    return Array.from({ length: 5 }, () => createBlankRow(initCols));
  });

  const [defaultLanguage, setDefaultLanguage] = useState<LanguageCode>('en');
  const [defaultModuleType, setDefaultModuleType] = useState<ModuleType>('alphabet');
  const [importMode, setImportMode] = useState<'merge' | 'append'>('merge');
  const [rowFilter, setRowFilter] = useState<'all' | 'issues'>('all');

  // Header Builder quick tools & Saved Header Templates
  const [showHeaderDesigner, setShowHeaderDesigner] = useState(true);
  const [newColHeader, setNewColHeader] = useState('');
  const [newColField, setNewColField] = useState<CurriculumFieldKey>('unmapped');
  const [quickHeadersInput, setQuickHeadersInput] = useState('');
  const [savedTemplates, setSavedTemplates] = useState<SavedHeaderTemplate[]>(() =>
    loadSavedHeaderTemplates()
  );
  const [templateNameInput, setTemplateNameInput] = useState('');

  // Quick Type-a-Row keyboard entry bar (synced live with custom Excel headers)
  const [showQuickTypeBar, setShowQuickTypeBar] = useState(true);
  const [quickDraft, setQuickDraft] = useState<Record<string, string>>({});
  const firstQuickInputRef = useRef<HTMLInputElement | HTMLSelectElement | null>(null);

  // Paste drawer
  const [showPastePanel, setShowPastePanel] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [pasteHasHeaders, setPasteHasHeaders] = useState(true);

  // Feedback / loading states
  const [isCommitting, setIsCommitting] = useState(false);
  const [banner, setBanner] = useState<{
    type: 'ok' | 'err' | 'info';
    text: string;
    showJump?: boolean;
  } | null>(null);

  const cellInputRefs = useRef<Map<string, HTMLInputElement | HTMLSelectElement>>(new Map());
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const registerCellRef = (
    rowIndex: number,
    colIndex: number,
    el: HTMLInputElement | HTMLSelectElement | null
  ) => {
    const key = `${rowIndex}:${colIndex}`;
    if (el) {
      cellInputRefs.current.set(key, el);
    } else {
      cellInputRefs.current.delete(key);
    }
  };

  const focusCell = (rowIndex: number, colIndex: number) => {
    window.requestAnimationFrame(() => {
      const target = cellInputRefs.current.get(`${rowIndex}:${colIndex}`);
      if (target) {
        target.focus();
        if (target instanceof HTMLInputElement && target.type === 'text') {
          target.select();
        }
      }
    });
  };

  // Validate rows live
  const validations = useMemo(
    () =>
      validateBatchRows(rows, columns, existingItems, {
        defaultLanguage,
        defaultModuleType,
      }),
    [rows, columns, existingItems, defaultLanguage, defaultModuleType]
  );

  const validationByRowId = useMemo(() => {
    const map = new Map(validations.map((v) => [v.rowId, v]));
    return map;
  }, [validations]);

  const stats = useMemo(() => {
    let valid = 0;
    let invalid = 0;
    let blank = 0;
    for (const v of validations) {
      if (v.status === 'valid') valid += 1;
      else if (v.status === 'invalid') invalid += 1;
      else blank += 1;
    }
    return { valid, invalid, blank, total: rows.length };
  }, [validations, rows.length]);

  const mappedFields = useMemo(
    () => new Set(columns.map((c) => c.fieldKey)),
    [columns]
  );

  const missingRequiredColumns = useMemo(() => {
    const missing: string[] = [];
    if (!mappedFields.has('symbol')) missing.push('symbol');
    if (!mappedFields.has('label')) missing.push('label');
    return missing;
  }, [mappedFields]);

  const displayedRowIndices = useMemo(() => {
    const indices: number[] = [];
    rows.forEach((row, idx) => {
      if (rowFilter === 'all') {
        indices.push(idx);
      } else {
        const v = validationByRowId.get(row.rowId);
        if (v && v.status === 'invalid') {
          indices.push(idx);
        }
      }
    });
    return indices;
  }, [rows, rowFilter, validationByRowId]);

  // Preset switch — preserves typed data for matching field keys
  const handleSelectPreset = (presetId: SheetPresetId) => {
    const preset = SHEET_PRESETS.find((p) => p.id === presetId) ?? SHEET_PRESETS[0];
    const nextCols = buildPresetColumns(presetId);

    const oldColByField = new Map<CurriculumFieldKey, string>();
    for (const oldCol of columns) {
      if (oldCol.fieldKey !== 'unmapped' && !oldColByField.has(oldCol.fieldKey)) {
        oldColByField.set(oldCol.fieldKey, oldCol.id);
      }
    }

    const remappedRows = rows.map((row) => {
      const nextCells: Record<string, string> = {};
      for (const nextCol of nextCols) {
        const oldColId = oldColByField.get(nextCol.fieldKey);
        nextCells[nextCol.id] = oldColId ? row.cells[oldColId] ?? '' : '';
      }
      return { ...row, cells: nextCells };
    });

    setActivePreset(presetId);
    setDefaultModuleType(preset.defaultModuleType);
    setColumns(nextCols);
    setRows(remappedRows);
    setBanner({
      type: 'info',
      text: `Switched Excel header layout to "${preset.label}" (${nextCols.length} columns).`,
    });
  };

  // Add a single custom column header
  const handleAddColumn = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const label = newColHeader.trim();
    const fieldKey =
      newColField !== 'unmapped'
        ? newColField
        : label
        ? inferFieldKeyFromHeader(label)
        : 'unmapped';

    const col = createCustomColumn(
      label || CURRICULUM_FIELD_META[fieldKey].defaultHeader,
      fieldKey
    );

    setColumns((prev) => [...prev, col]);
    setRows((prev) =>
      prev.map((row) => ({
        ...row,
        cells: { ...row.cells, [col.id]: '' },
      }))
    );
    setNewColHeader('');
    setNewColField('unmapped');
    setBanner({
      type: 'info',
      text: `Added column "${col.headerLabel}" mapped to ${CURRICULUM_FIELD_META[col.fieldKey].label}.`,
    });
  };

  // Create headers from typed comma/tab-separated header string
  const handleApplyTypedHeaders = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = quickHeadersInput.trim();
    if (!raw) return;

    const headerTokens = raw
      .split(/[\t,|]+/)
      .map((h) => h.trim())
      .filter(Boolean);

    if (headerTokens.length === 0) return;

    const used = new Set<CurriculumFieldKey>();
    const nextCols: SheetColumnDef[] = headerTokens.map((headerLabel) => {
      let fieldKey = inferFieldKeyFromHeader(headerLabel);
      if (fieldKey !== 'unmapped' && used.has(fieldKey)) {
        fieldKey = 'unmapped';
      }
      if (fieldKey !== 'unmapped') used.add(fieldKey);
      return createCustomColumn(headerLabel, fieldKey);
    });

    const oldColByField = new Map<CurriculumFieldKey, string>();
    for (const oldCol of columns) {
      if (oldCol.fieldKey !== 'unmapped' && !oldColByField.has(oldCol.fieldKey)) {
        oldColByField.set(oldCol.fieldKey, oldCol.id);
      }
    }

    const nextRows =
      rows.length > 0
        ? rows.map((row) => {
            const cells: Record<string, string> = {};
            for (const c of nextCols) {
              const oldId = oldColByField.get(c.fieldKey);
              cells[c.id] = oldId ? row.cells[oldId] ?? '' : '';
            }
            return { ...row, cells };
          })
        : Array.from({ length: 5 }, () => createBlankRow(nextCols));

    setColumns(nextCols);
    setRows(nextRows);
    setQuickHeadersInput('');
    setBanner({
      type: 'ok',
      text: `Created ${nextCols.length} custom Excel input headers with automatic field mapping.`,
    });
  };

  const handleRenameColumn = (colId: string, nextLabel: string) => {
    setColumns((prev) =>
      prev.map((c) => (c.id === colId ? { ...c, headerLabel: nextLabel } : c))
    );
  };

  const handleChangeColumnMapping = (colId: string, fieldKey: CurriculumFieldKey) => {
    setColumns((prev) =>
      prev.map((c) =>
        c.id === colId
          ? { ...c, fieldKey, widthPx: CURRICULUM_FIELD_META[fieldKey].widthPx }
          : c
      )
    );
  };

  const handleMoveColumn = (colIndex: number, delta: -1 | 1) => {
    const target = colIndex + delta;
    if (target < 0 || target >= columns.length) return;
    setColumns((prev) => {
      const next = [...prev];
      const [moved] = next.splice(colIndex, 1);
      next.splice(target, 0, moved);
      return next;
    });
  };

  const handleRemoveColumn = (colId: string) => {
    if (columns.length <= 1) return;
    setColumns((prev) => prev.filter((c) => c.id !== colId));
    setRows((prev) =>
      prev.map((r) => {
        const nextCells = { ...r.cells };
        delete nextCells[colId];
        return { ...r, cells: nextCells };
      })
    );
  };

  // Save / Load / Delete reusable Excel header templates
  const handleSaveCurrentTemplate = (e: React.FormEvent) => {
    e.preventDefault();
    const nextList = saveHeaderTemplate(templateNameInput, columns, {
      defaultLanguage,
      defaultModuleType,
    });
    setSavedTemplates(nextList);
    const savedName = templateNameInput.trim() || `Custom Headers (${columns.length} cols)`;
    setTemplateNameInput('');
    setBanner({
      type: 'ok',
      text: `Saved Excel header template "${savedName}" (${columns.length} columns) for quick reuse.`,
    });
  };

  const handleLoadSavedTemplate = (tpl: SavedHeaderTemplate) => {
    const clonedCols = tpl.columns.map((c) => ({ ...c }));
    const oldColByField = new Map<CurriculumFieldKey, string>();
    for (const oldCol of columns) {
      if (oldCol.fieldKey !== 'unmapped' && !oldColByField.has(oldCol.fieldKey)) {
        oldColByField.set(oldCol.fieldKey, oldCol.id);
      }
    }

    const remappedRows = rows.map((row) => {
      const nextCells: Record<string, string> = {};
      for (const nextCol of clonedCols) {
        const oldColId = oldColByField.get(nextCol.fieldKey);
        nextCells[nextCol.id] = oldColId ? row.cells[oldColId] ?? '' : '';
      }
      return { ...row, cells: nextCells };
    });

    setColumns(clonedCols);
    setDefaultLanguage(tpl.defaultLanguage);
    setDefaultModuleType(tpl.defaultModuleType);
    setRows(remappedRows.length > 0 ? remappedRows : [createBlankRow(clonedCols)]);
    setBanner({
      type: 'info',
      text: `Loaded saved Excel header template "${tpl.name}" (${clonedCols.length} columns).`,
    });
  };

  const handleDeleteSavedTemplate = (templateId: string, name: string) => {
    setSavedTemplates(deleteHeaderTemplate(templateId));
    setBanner({ type: 'info', text: `Removed saved header template "${name}".` });
  };

  const handleCopyHeadersToClipboard = async () => {
    const tsv = formatHeadersForClipboard(columns);
    try {
      await navigator.clipboard.writeText(tsv);
      setBanner({
        type: 'ok',
        text: `Copied ${columns.length} tab-separated Excel headers to clipboard — paste directly into cell A1 in Excel or Google Sheets.`,
      });
    } catch {
      setBanner({
        type: 'info',
        text: `Headers: ${columns.map((c) => c.headerLabel).join(', ')}`,
      });
    }
  };

  // Append a row typed via the Quick Type Row form into the spreadsheet grid
  const handleQuickAddTypedRow = (e: React.FormEvent) => {
    e.preventDefault();
    const hasInput = columns.some((c) => (quickDraft[c.id] ?? '').trim().length > 0);
    if (!hasInput) {
      setBanner({
        type: 'err',
        text: 'Type values in at least one header field before adding the row.',
      });
      return;
    }

    const nextRow = createBlankRow(columns);
    for (const col of columns) {
      nextRow.cells[col.id] = (quickDraft[col.id] ?? '').trim();
    }

    setRows((prev) => {
      const firstBlankIdx = prev.findIndex((r) =>
        columns.every((c) => (r.cells[c.id] ?? '').trim().length === 0)
      );
      if (firstBlankIdx !== -1) {
        const updated = [...prev];
        updated[firstBlankIdx] = nextRow;
        if (firstBlankIdx === updated.length - 1) {
          updated.push(createBlankRow(columns));
        }
        return updated;
      }
      return [...prev, nextRow, createBlankRow(columns)];
    });

    // Preserve language/moduleType sticky values in Quick Type bar for rapid repeated entry
    const stickyDraft: Record<string, string> = {};
    for (const col of columns) {
      if (col.fieldKey === 'language' || col.fieldKey === 'moduleType') {
        stickyDraft[col.id] = quickDraft[col.id] ?? '';
      }
    }
    setQuickDraft(stickyDraft);
    setRowFilter('all');
    window.requestAnimationFrame(() => {
      firstQuickInputRef.current?.focus();
    });
  };

  // Row mutations
  const handleCellChange = (rowId: string, colId: string, value: string) => {
    setRows((prev) =>
      prev.map((r) =>
        r.rowId === rowId ? { ...r, cells: { ...r.cells, [colId]: value } } : r
      )
    );
  };

  const handleAddRows = (count: number) => {
    setRows((prev) => [
      ...prev,
      ...Array.from({ length: count }, () => createBlankRow(columns)),
    ]);
  };

  const handleDuplicateRow = (rowIndex: number) => {
    const source = rows[rowIndex];
    if (!source) return;
    const copy = createBlankRow(columns);
    copy.cells = { ...source.cells };
    // Clear explicit ID on duplicate so it imports as a new row
    const idCol = columns.find((c) => c.fieldKey === 'id');
    if (idCol) copy.cells[idCol.id] = '';

    setRows((prev) => {
      const next = [...prev];
      next.splice(rowIndex + 1, 0, copy);
      return next;
    });
  };

  const handleDeleteRow = (rowId: string) => {
    setRows((prev) => {
      const next = prev.filter((r) => r.rowId !== rowId);
      return next.length > 0 ? next : [createBlankRow(columns)];
    });
  };

  const handleClearSheet = () => {
    setRows(Array.from({ length: 5 }, () => createBlankRow(columns)));
    setRowFilter('all');
    setBanner({ type: 'info', text: 'Cleared all rows. Your Excel headers were kept intact.' });
  };

  const handleLoadSamples = () => {
    const samples = createSampleRows(columns, activePreset);
    setRows([...samples, createBlankRow(columns), createBlankRow(columns)]);
    setRowFilter('all');
    setBanner({
      type: 'info',
      text: `Loaded ${samples.length} bilingual sample rows ready to edit or import.`,
    });
  };

  const handleLoadExistingDb = () => {
    // Ensure id column exists so bulk edits cleanly merge back
    let nextCols = columns;
    if (!columns.some((c) => c.fieldKey === 'id')) {
      nextCols = [createCustomColumn('id', 'id'), ...columns];
      setColumns(nextCols);
    }
    const dbRows = learningItemsToRows(existingItems, nextCols);
    setRows([...dbRows, createBlankRow(nextCols)]);
    setRowFilter('all');
    setBanner({
      type: 'info',
      text: `Loaded ${existingItems.length} existing curriculum items into the grid for bulk editing or Excel export.`,
    });
  };

  // Spreadsheet keyboard navigation (Enter moves down & auto-appends row)
  const handleCellKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement | HTMLSelectElement>,
    rowIndex: number,
    colIndex: number
  ) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (rowIndex === rows.length - 1) {
        setRows((prev) => [...prev, createBlankRow(columns)]);
      }
      focusCell(rowIndex + 1, colIndex);
    } else if (e.key === 'ArrowDown' && e.currentTarget.tagName === 'INPUT') {
      e.preventDefault();
      if (rowIndex < rows.length - 1) {
        focusCell(rowIndex + 1, colIndex);
      }
    } else if (e.key === 'ArrowUp' && e.currentTarget.tagName === 'INPUT') {
      e.preventDefault();
      if (rowIndex > 0) {
        focusCell(rowIndex - 1, colIndex);
      }
    }
  };

  // Multi-cell Excel clipboard paste directly into any cell
  const handleCellPaste = (
    e: React.ClipboardEvent<HTMLInputElement | HTMLSelectElement>,
    startRowIdx: number,
    startColIdx: number
  ) => {
    const raw = e.clipboardData.getData('text/plain');
    if (!raw || (!raw.includes('\t') && !raw.includes('\n'))) {
      return; // Normal single-cell paste
    }

    e.preventDefault();
    const matrix = parseClipboardMatrix(raw);
    if (matrix.length === 0) return;

    const sheetIsBlank = stats.valid === 0 && stats.invalid === 0;
    if (
      sheetIsBlank &&
      startRowIdx === 0 &&
      startColIdx === 0 &&
      matrix.length >= 2 &&
      looksLikeHeaderRow(matrix[0])
    ) {
      applyMatrixWithHeaders(matrix, true);
      return;
    }

    // Expand columns if pasted block is wider than current columns
    let workingCols = [...columns];
    const maxColsNeeded = startColIdx + Math.max(...matrix.map((r) => r.length));
    if (maxColsNeeded > workingCols.length) {
      for (let i = workingCols.length; i < maxColsNeeded; i += 1) {
        workingCols.push(
          createCustomColumn(`Column ${columnIndexToExcelLetter(i)}`, 'unmapped')
        );
      }
      setColumns(workingCols);
    }

    setRows((prev) => {
      const next = [...prev];
      while (next.length < startRowIdx + matrix.length) {
        next.push(createBlankRow(workingCols));
      }
      for (let rOffset = 0; rOffset < matrix.length; rOffset += 1) {
        const targetRow = next[startRowIdx + rOffset];
        const updatedCells = { ...targetRow.cells };
        const pastedLine = matrix[rOffset];
        for (let cOffset = 0; cOffset < pastedLine.length; cOffset += 1) {
          const col = workingCols[startColIdx + cOffset];
          if (col) {
            updatedCells[col.id] = pastedLine[cOffset];
          }
        }
        next[startRowIdx + rOffset] = { ...targetRow, cells: updatedCells };
      }
      return next;
    });

    setBanner({
      type: 'ok',
      text: `Pasted ${matrix.length} row${matrix.length === 1 ? '' : 's'} into the sheet starting at ${columnIndexToExcelLetter(startColIdx)}${startRowIdx + 1}.`,
    });
  };

  const applyMatrixWithHeaders = (matrix: string[][], useFirstRowAsHeaders: boolean) => {
    if (matrix.length === 0) return;

    if (useFirstRowAsHeaders) {
      const headerRow = matrix[0];
      const used = new Set<CurriculumFieldKey>();
      const nextCols = headerRow.map((h, idx) => {
        const label = h.trim() || `Column ${columnIndexToExcelLetter(idx)}`;
        let fieldKey = inferFieldKeyFromHeader(label);
        if (fieldKey !== 'unmapped' && used.has(fieldKey)) fieldKey = 'unmapped';
        if (fieldKey !== 'unmapped') used.add(fieldKey);
        return createCustomColumn(label, fieldKey);
      });

      const bodyLines = matrix.slice(1);
      const nextRows =
        bodyLines.length > 0
          ? bodyLines.map((line) => {
              const row = createBlankRow(nextCols);
              nextCols.forEach((col, i) => {
                row.cells[col.id] = line[i] ?? '';
              });
              return row;
            })
          : [createBlankRow(nextCols), createBlankRow(nextCols)];

      setColumns(nextCols);
      setRows(nextRows);
      setBanner({
        type: 'ok',
        text: `Imported ${nextCols.length} headers and ${bodyLines.length} data row${bodyLines.length === 1 ? '' : 's'} from clipboard.`,
      });
    } else {
      let nextCols = [...columns];
      const width = Math.max(...matrix.map((r) => r.length));
      if (width > nextCols.length) {
        for (let i = nextCols.length; i < width; i += 1) {
          nextCols.push(
            createCustomColumn(`Column ${columnIndexToExcelLetter(i)}`, 'unmapped')
          );
        }
        setColumns(nextCols);
      }

      const appended = matrix.map((line) => {
        const row = createBlankRow(nextCols);
        nextCols.forEach((col, i) => {
          row.cells[col.id] = line[i] ?? '';
        });
        return row;
      });

      const existingNonBlank = rows.filter((r) =>
        columns.some((c) => (r.cells[c.id] ?? '').trim().length > 0)
      );
      setRows([...existingNonBlank, ...appended, createBlankRow(nextCols)]);
      setBanner({
        type: 'ok',
        text: `Appended ${appended.length} pasted row${appended.length === 1 ? '' : 's'} to the sheet.`,
      });
    }
  };

  const handleApplyPastePanel = () => {
    const matrix = parseClipboardMatrix(pasteText);
    if (matrix.length === 0) {
      setBanner({ type: 'err', text: 'Paste tab-separated or comma-separated rows first.' });
      return;
    }
    applyMatrixWithHeaders(matrix, pasteHasHeaders);
    setPasteText('');
    setShowPastePanel(false);
  };

  // Upload .xlsx / .csv file
  const handleUploadSpreadsheet = async (file: File | undefined) => {
    if (!file) return;
    try {
      const parsed = await parseSpreadsheetFile(file);
      setColumns(parsed.columns);
      setRows(parsed.rows);
      setRowFilter('all');
      setBanner({
        type: 'ok',
        text: `Loaded "${file.name}" (sheet: ${parsed.sheetName}) with ${parsed.columns.length} headers and ${parsed.rows.length} rows. Review and click Import.`,
      });
    } catch (err) {
      setBanner({
        type: 'err',
        text:
          err instanceof Error
            ? err.message
            : 'Could not read spreadsheet file. Please upload a valid .xlsx or .csv file.',
      });
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  // Commit valid rows to offline IndexedDB
  const handleCommitBatch = async () => {
    const validItems = validations
      .filter((v) => v.status === 'valid' && v.normalizedItem)
      .map((v) => v.normalizedItem as LearningItem);

    if (validItems.length === 0) {
      setBanner({
        type: 'err',
        text: 'There are no valid rows ready to import. Fix highlighted cells or add data rows first.',
      });
      return;
    }

    setIsCommitting(true);
    try {
      const result = await onCommitBatch(validItems, importMode);
      const parts: string[] = [];
      if (result.importedCount > 0) {
        parts.push(`added ${result.importedCount} new`);
      }
      if (result.updatedCount > 0) {
        parts.push(`updated ${result.updatedCount} existing`);
      }
      setBanner({
        type: 'ok',
        text: `Batch import saved offline: ${parts.join(' and ')} curriculum item${validItems.length === 1 ? '' : 's'}.`,
        showJump: true,
      });
    } catch (err) {
      setBanner({
        type: 'err',
        text:
          err instanceof Error ? err.message : 'Failed to save batch items to local database.',
      });
    } finally {
      setIsCommitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Feedback Banner */}
      {banner && (
        <div
          role="status"
          className={`rounded-2xl px-4 py-3 text-sm font-medium flex flex-wrap items-center justify-between gap-3 border ${
            banner.type === 'ok'
              ? 'bg-[var(--accent-success)]/10 border-[var(--accent-success)]/30 text-[var(--accent-success)]'
              : banner.type === 'err'
              ? 'bg-[var(--accent-primary)]/10 border-[var(--accent-primary)]/30 text-[var(--accent-primary)]'
              : 'bg-[var(--accent-guide)]/10 border-[var(--accent-guide)]/30 text-[var(--accent-guide)]'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {banner.type === 'err' ? (
              <AlertCircle className="w-4 h-4 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            )}
            <span>{banner.text}</span>
          </div>
          <div className="flex items-center gap-2">
            {banner.showJump && (
              <button
                type="button"
                onClick={onJumpToCurriculum}
                className="min-h-[34px] px-3 rounded-lg bg-[var(--surface-paper)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--surface-wood)] whitespace-nowrap cursor-pointer"
              >
                {jumpLabel}
              </button>
            )}
            <button
              type="button"
              onClick={() => setBanner(null)}
              aria-label="Dismiss message"
              className="p-1 rounded-lg hover:bg-black/5 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Top Workbench Header & Workbook I/O Controls */}
      <div className="bg-[var(--surface-paper)] border border-[var(--border-subtle)] rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1 max-w-2xl">
            <div className="flex items-center gap-2">
              <FileSpreadsheet className="w-5 h-5 text-[var(--accent-guide)]" />
              <h2 className="font-display text-lg sm:text-xl font-bold text-[var(--text-primary)]">
                Excel-Format Batch Data Import
              </h2>
            </div>
            <p className="text-sm text-[var(--text-secondary)]">
              Create custom Excel input headers, type or paste bilingual rows directly in the grid, or export and upload <span className="font-mono text-xs">.xlsx</span> / <span className="font-mono text-xs">.csv</span> templates offline.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopyHeadersToClipboard}
              className="wood-block min-h-[42px] px-3.5 rounded-xl text-[var(--text-primary)] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ClipboardCopy className="w-3.5 h-3.5 text-[var(--accent-guide)]" />
              <span>Copy Headers</span>
            </button>

            <button
              type="button"
              onClick={() =>
                exportSheetToXlsx(
                  columns,
                  [],
                  `alif-abacus-${activePreset}-headers-template.xlsx`,
                  activePreset,
                  false
                )
              }
              className="wood-block min-h-[42px] px-3.5 rounded-xl text-[var(--text-primary)] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-[var(--accent-guide)]" />
              <span>Headers-Only .xlsx</span>
            </button>

            <button
              type="button"
              onClick={() =>
                exportSheetToXlsx(
                  columns,
                  rows,
                  `alif-abacus-${activePreset}-sheet.xlsx`,
                  activePreset
                )
              }
              className="wood-block wood-block-guide min-h-[42px] px-3.5 rounded-xl text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download .xlsx</span>
            </button>

            <button
              type="button"
              onClick={() =>
                exportSheetToCsv(
                  columns,
                  rows,
                  `alif-abacus-${activePreset}-sheet.csv`,
                  activePreset
                )
              }
              className="wood-block min-h-[42px] px-3.5 rounded-xl text-[var(--text-primary)] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
              <span>Download .csv</span>
            </button>

            <label className="wood-block min-h-[42px] px-3.5 rounded-xl text-[var(--text-primary)] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer">
              <Upload className="w-3.5 h-3.5 text-[var(--accent-success)]" />
              <span>Upload .xlsx / .csv</span>
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls,.csv,.tsv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv"
                className="hidden"
                onChange={(e) => handleUploadSpreadsheet(e.target.files?.[0])}
              />
            </label>
          </div>
        </div>

        {/* Preset Header Templates & Utility Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[var(--border-subtle)]">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-[var(--text-secondary)] mr-1">
              Header Preset:
            </span>
            <div className="inline-flex flex-wrap items-center p-1 bg-[var(--surface-wood)] border border-[var(--border-subtle)] rounded-xl gap-1">
              {SHEET_PRESETS.map((preset) => {
                const active = activePreset === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleSelectPreset(preset.id)}
                    className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      active
                        ? 'bg-[var(--surface-paper)] text-[var(--text-primary)] border border-[var(--border-subtle)] shadow-xs'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowHeaderDesigner((v) => !v)}
              className={`min-h-[38px] px-3 rounded-xl border text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                showHeaderDesigner
                  ? 'bg-[var(--surface-wood)] border-[var(--border-strong)] text-[var(--text-primary)]'
                  : 'bg-[var(--surface-input)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {showHeaderDesigner ? 'Hide Header Builder' : 'Header Builder'}
            </button>

            <button
              type="button"
              onClick={() => setShowQuickTypeBar((v) => !v)}
              className={`min-h-[38px] px-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                showQuickTypeBar
                  ? 'bg-[var(--surface-wood)] border-[var(--border-strong)] text-[var(--text-primary)]'
                  : 'bg-[var(--surface-input)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Keyboard className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
              <span>{showQuickTypeBar ? 'Hide Quick Type' : 'Quick Type Row'}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowPastePanel((v) => !v)}
              className="min-h-[38px] px-3 rounded-xl bg-[var(--surface-input)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--surface-wood)] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ClipboardPaste className="w-3.5 h-3.5 text-[var(--accent-guide)]" />
              <span>Paste from Excel</span>
            </button>

            <button
              type="button"
              onClick={handleLoadSamples}
              className="min-h-[38px] px-3 rounded-xl bg-[var(--surface-input)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--surface-wood)] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
              <span>Load Samples</span>
            </button>

            <button
              type="button"
              onClick={handleLoadExistingDb}
              className="min-h-[38px] px-3 rounded-xl bg-[var(--surface-input)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--surface-wood)] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Database className="w-3.5 h-3.5 text-[var(--accent-success)]" />
              <span>Load Current DB ({existingItems.length})</span>
            </button>
          </div>
        </div>

        {/* Excel Input Header Builder Panel */}
        {showHeaderDesigner && (
          <div className="pt-4 border-t border-[var(--border-subtle)] space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Add Single Column */}
              <form
                onSubmit={handleAddColumn}
                className="flex flex-wrap items-end gap-2 bg-[var(--surface-wood)]/60 border border-[var(--border-subtle)] rounded-xl p-3.5"
              >
                <label className="flex-1 min-w-[150px] space-y-1 text-xs font-semibold text-[var(--text-secondary)]">
                  <span>Add Excel Column Header</span>
                  <input
                    type="text"
                    value={newColHeader}
                    onChange={(e) => {
                      const val = e.target.value;
                      setNewColHeader(val);
                      const inferred = inferFieldKeyFromHeader(val);
                      if (inferred !== 'unmapped') setNewColField(inferred);
                    }}
                    placeholder="e.g. Urdu Meaning, Phonics, Notes"
                    className="w-full min-h-[38px] px-3 rounded-lg bg-[var(--surface-input)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)]"
                  />
                </label>

                <label className="w-44 space-y-1 text-xs font-semibold text-[var(--text-secondary)]">
                  <span>Maps to Field</span>
                  <select
                    value={newColField}
                    onChange={(e) => setNewColField(e.target.value as CurriculumFieldKey)}
                    className="w-full min-h-[38px] px-2.5 rounded-lg bg-[var(--surface-input)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)]"
                  >
                    {ALL_FIELD_KEYS.map((key) => (
                      <option key={key} value={key}>
                        {CURRICULUM_FIELD_META[key].label}
                      </option>
                    ))}
                  </select>
                </label>

                <button
                  type="submit"
                  className="min-h-[38px] px-3.5 rounded-lg bg-[var(--text-primary)] text-[var(--surface-paper)] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer hover:opacity-90"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Column</span>
                </button>
              </form>

              {/* Quick Typed Header List Generator */}
              <form
                onSubmit={handleApplyTypedHeaders}
                className="flex flex-wrap items-end gap-2 bg-[var(--surface-wood)]/60 border border-[var(--border-subtle)] rounded-xl p-3.5"
              >
                <label className="flex-1 min-w-[200px] space-y-1 text-xs font-semibold text-[var(--text-secondary)]">
                  <span>Type Comma-Separated Excel Headers (Auto-Maps Fields)</span>
                  <input
                    type="text"
                    value={quickHeadersInput}
                    onChange={(e) => setQuickHeadersInput(e.target.value)}
                    placeholder="language, moduleType, symbol, label, bilingualGloss, visualKey"
                    className="w-full min-h-[38px] px-3 rounded-lg bg-[var(--surface-input)] border border-[var(--border-subtle)] font-mono text-xs text-[var(--text-primary)]"
                  />
                </label>
                <button
                  type="submit"
                  className="min-h-[38px] px-3.5 rounded-lg bg-[var(--surface-paper)] border border-[var(--border-strong)] text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--surface-tray)] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Create Headers
                </button>
              </form>
            </div>

            {/* Defaults for Omitted Columns */}
            {(!mappedFields.has('language') || !mappedFields.has('moduleType')) && (
              <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--text-secondary)] bg-[var(--surface-wood)]/40 border border-[var(--border-subtle)] rounded-xl px-3.5 py-2.5">
                <span className="font-semibold text-[var(--text-primary)]">
                  Defaults for hidden columns:
                </span>
                {!mappedFields.has('language') && (
                  <label className="inline-flex items-center gap-2">
                    <span>Language</span>
                    <select
                      value={defaultLanguage}
                      onChange={(e) => setDefaultLanguage(e.target.value as LanguageCode)}
                      className="min-h-[32px] px-2 rounded-lg bg-[var(--surface-input)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)]"
                    >
                      <option value="en">en (English)</option>
                      <option value="ur">ur (Urdu)</option>
                    </select>
                  </label>
                )}
                {!mappedFields.has('moduleType') && (
                  <label className="inline-flex items-center gap-2">
                    <span>Module</span>
                    <select
                      value={defaultModuleType}
                      onChange={(e) => setDefaultModuleType(e.target.value as ModuleType)}
                      className="min-h-[32px] px-2 rounded-lg bg-[var(--surface-input)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)]"
                    >
                      <option value="alphabet">alphabet</option>
                      <option value="word">word</option>
                      <option value="counting">counting</option>
                    </select>
                  </label>
                )}
              </div>
            )}

            {/* Save & Reload Custom Excel Header Templates */}
            <div className="flex flex-wrap items-center justify-between gap-3 bg-[var(--surface-wood)]/40 border border-[var(--border-subtle)] rounded-xl p-3">
              <form
                onSubmit={handleSaveCurrentTemplate}
                className="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]"
              >
                <Bookmark className="w-4 h-4 text-[var(--accent-guide)] shrink-0" />
                <input
                  type="text"
                  value={templateNameInput}
                  onChange={(e) => setTemplateNameInput(e.target.value)}
                  placeholder="Name this Excel header layout (e.g. Urdu Nursery Words)"
                  className="flex-1 min-w-[180px] min-h-[36px] px-3 rounded-lg bg-[var(--surface-input)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)]"
                />
                <button
                  type="submit"
                  className="min-h-[36px] px-3 rounded-lg bg-[var(--surface-paper)] border border-[var(--border-strong)] text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--surface-tray)] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                  <span>Save Header Layout</span>
                </button>
              </form>

              {savedTemplates.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-semibold text-[var(--text-secondary)] mr-1">
                    Saved:
                  </span>
                  {savedTemplates.map((tpl) => (
                    <div
                      key={tpl.id}
                      className="inline-flex items-center bg-[var(--surface-paper)] border border-[var(--border-subtle)] rounded-lg overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() => handleLoadSavedTemplate(tpl)}
                        className="min-h-[32px] px-2.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--surface-wood)] whitespace-nowrap cursor-pointer"
                      >
                        {tpl.name} ({tpl.columns.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteSavedTemplate(tpl.id, tpl.name)}
                        aria-label={`Delete saved layout ${tpl.name}`}
                        className="min-h-[32px] px-1.5 text-[var(--text-secondary)] hover:text-[var(--accent-primary)] hover:bg-[var(--surface-wood)] border-l border-[var(--border-subtle)] cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Quick Type-a-Row Entry Bar (Keyboard-First Batch Typing Matching Custom Headers) */}
        {showQuickTypeBar && (
          <form
            onSubmit={handleQuickAddTypedRow}
            className="pt-4 border-t border-[var(--border-subtle)] space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Keyboard className="w-4 h-4 text-[var(--accent-primary)]" />
                <span className="text-xs font-semibold text-[var(--text-primary)]">
                  Quick Type Row — Type across your custom Excel headers and press Enter to add
                </span>
              </div>
              <button
                type="submit"
                className="min-h-[36px] px-3.5 rounded-lg bg-[var(--accent-primary-btn)] hover:bg-[var(--accent-primary-btn-hover)] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Typed Row to Sheet</span>
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 bg-[var(--surface-wood)]/50 border border-[var(--border-subtle)] rounded-xl p-3">
              {columns.map((col, idx) => {
                const meta = CURRICULUM_FIELD_META[col.fieldKey];
                const val = quickDraft[col.id] ?? '';
                const langCol = columns.find((c) => c.fieldKey === 'language');
                const draftLang = (
                  (langCol ? quickDraft[langCol.id] : '') || defaultLanguage
                ).toLowerCase();
                const useRtl =
                  (draftLang === 'ur' && URDU_RTL_FIELDS.has(col.fieldKey)) ||
                  (draftLang === 'en' && col.fieldKey === 'bilingualGloss');

                return (
                  <label
                    key={`quick-${col.id}`}
                    className="space-y-1 text-[11px] font-semibold text-[var(--text-secondary)] min-w-0"
                  >
                    <span className="flex items-center justify-between gap-1 truncate">
                      <span className="truncate text-[var(--text-primary)]">
                        {columnIndexToExcelLetter(idx)} · {col.headerLabel}
                      </span>
                      {meta.required && (
                        <span className="text-[var(--accent-primary)] shrink-0">*</span>
                      )}
                    </span>

                    {meta.inputType === 'select' && meta.options ? (
                      <select
                        ref={(el) => {
                          if (idx === 0) firstQuickInputRef.current = el;
                        }}
                        value={val}
                        onChange={(e) =>
                          setQuickDraft((prev) => ({ ...prev, [col.id]: e.target.value }))
                        }
                        className="w-full min-h-[38px] px-2.5 rounded-lg bg-[var(--surface-input)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)] cursor-pointer focus:outline-none focus:border-[var(--accent-guide)]"
                      >
                        <option value="">Select...</option>
                        {meta.options
                          .filter((o) => o !== '')
                          .map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                      </select>
                    ) : meta.inputType === 'visual' ? (
                      <input
                        ref={(el) => {
                          if (idx === 0) firstQuickInputRef.current = el;
                        }}
                        type="text"
                        list="batch-visual-keys-list"
                        value={val}
                        onChange={(e) =>
                          setQuickDraft((prev) => ({ ...prev, [col.id]: e.target.value }))
                        }
                        placeholder={meta.example}
                        className="w-full min-h-[38px] px-2.5 rounded-lg bg-[var(--surface-input)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-guide)]"
                      />
                    ) : (
                      <input
                        ref={(el) => {
                          if (idx === 0) firstQuickInputRef.current = el;
                        }}
                        type="text"
                        inputMode={meta.inputType === 'number' ? 'numeric' : 'text'}
                        dir={useRtl ? 'rtl' : 'ltr'}
                        value={val}
                        onChange={(e) =>
                          setQuickDraft((prev) => ({ ...prev, [col.id]: e.target.value }))
                        }
                        placeholder={meta.example || col.headerLabel}
                        className={`w-full min-h-[38px] px-2.5 rounded-lg bg-[var(--surface-input)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-guide)] ${
                          useRtl ? 'font-urdu-tight text-sm' : ''
                        }`}
                      />
                    )}
                  </label>
                );
              })}
            </div>
          </form>
        )}

        {/* Paste from Excel Drawer */}
        {showPastePanel && (
          <div className="pt-4 border-t border-[var(--border-subtle)] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[var(--text-primary)]">
                Paste copied cells from Microsoft Excel, Google Sheets, or CSV text
              </span>
              <label className="inline-flex items-center gap-2 text-xs text-[var(--text-secondary)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={pasteHasHeaders}
                  onChange={(e) => setPasteHasHeaders(e.target.checked)}
                  className="accent-[var(--accent-guide)]"
                />
                <span>First row contains column headers</span>
              </label>
            </div>
            <textarea
              rows={5}
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              placeholder={`language\tmoduleType\tsymbol\tlabel\tbilingualGloss\tvisualKey\nen\tword\tSun\tSun\tسورج\tsun\nur\tword\tچاند\tچاند\tMoon\tmoon`}
              className="w-full p-3 rounded-xl bg-[var(--surface-input)] border border-[var(--border-subtle)] font-mono text-xs text-[var(--text-primary)] leading-relaxed"
            />
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowPastePanel(false)}
                className="min-h-[36px] px-3 rounded-lg border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-secondary)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleApplyPastePanel}
                className="min-h-[36px] px-4 rounded-lg bg-[var(--accent-guide-btn)] text-white text-xs font-semibold cursor-pointer"
              >
                Populate Grid
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Missing Required Mapping Warning */}
      {missingRequiredColumns.length > 0 && (
        <div className="rounded-xl px-4 py-3 bg-[var(--accent-primary)]/10 border border-[var(--accent-primary)]/30 text-xs font-medium text-[var(--accent-primary)] flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>
            Map at least one column to{' '}
            <strong className="font-mono">{missingRequiredColumns.join(', ')}</strong> before importing rows into the curriculum database.
          </span>
        </div>
      )}

      {/* Interactive Excel-Format Grid */}
      <div className="bg-[var(--surface-paper)] border border-[var(--border-subtle)] rounded-2xl overflow-hidden">
        {/* Grid Status & Row Action Strip */}
        <div className="px-4 py-3 bg-[var(--surface-wood)]/50 border-b border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)] tabular-nums">
            <span className="font-semibold text-[var(--text-primary)]">
              {columns.length} columns
            </span>
            <span aria-hidden="true">·</span>
            <span className="text-[var(--accent-success)] font-semibold">
              {stats.valid} ready
            </span>
            <span aria-hidden="true">·</span>
            <span
              className={
                stats.invalid > 0
                  ? 'text-[var(--accent-primary)] font-semibold'
                  : 'text-[var(--text-secondary)]'
              }
            >
              {stats.invalid} need fix
            </span>
            <span aria-hidden="true">·</span>
            <span>{stats.blank} blank</span>
            <span aria-hidden="true" className="hidden sm:inline">
              ·
            </span>
            <span className="hidden sm:inline">
              Tip: Press Enter to move down, or paste directly from Excel
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {stats.invalid > 0 && (
              <div className="inline-flex items-center p-0.5 bg-[var(--surface-wood)] border border-[var(--border-subtle)] rounded-lg">
                <button
                  type="button"
                  onClick={() => setRowFilter('all')}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                    rowFilter === 'all'
                      ? 'bg-[var(--surface-paper)] text-[var(--text-primary)]'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  All
                </button>
                <button
                  type="button"
                  onClick={() => setRowFilter('issues')}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                    rowFilter === 'issues'
                      ? 'bg-[var(--surface-paper)] text-[var(--accent-primary)]'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  Issues ({stats.invalid})
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => handleAddRows(1)}
              className="min-h-[34px] px-2.5 rounded-lg bg-[var(--surface-paper)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--surface-tray)] inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Row</span>
            </button>

            <button
              type="button"
              onClick={() => handleAddRows(5)}
              className="min-h-[34px] px-2.5 rounded-lg bg-[var(--surface-paper)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--surface-tray)] whitespace-nowrap cursor-pointer"
            >
              +5 Rows
            </button>

            <button
              type="button"
              onClick={handleClearSheet}
              className="min-h-[34px] px-2.5 rounded-lg border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--accent-primary)] whitespace-nowrap cursor-pointer"
            >
              Clear Rows
            </button>
          </div>
        </div>

        {/* Scrollable Spreadsheet Table */}
        <div className="overflow-x-auto max-h-[540px] overflow-y-auto">
          <table className="w-full border-collapse text-left">
            <thead className="sticky top-0 z-20 bg-[var(--surface-wood)]">
              {/* Row 1: Excel Column Letters (A, B, C...) & Column Order Controls */}
              <tr className="border-b border-[var(--border-subtle)]">
                <th className="sticky left-0 z-30 w-12 min-w-[48px] bg-[var(--surface-tray)] border-r border-[var(--border-subtle)] px-2 py-1.5 text-center font-mono text-[11px] font-semibold text-[var(--text-secondary)]">
                  #
                </th>
                {columns.map((col, colIdx) => (
                  <th
                    key={`${col.id}-letter`}
                    style={{ minWidth: `${col.widthPx}px` }}
                    className="border-r border-[var(--border-subtle)] px-2 py-1 bg-[var(--surface-tray)]/80"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-mono text-[11px] font-bold text-[var(--text-secondary)] tabular-nums">
                        {columnIndexToExcelLetter(colIdx)}
                      </span>
                      <div className="flex items-center gap-0.5">
                        <button
                          type="button"
                          onClick={() => handleMoveColumn(colIdx, -1)}
                          disabled={colIdx === 0}
                          aria-label={`Move column ${col.headerLabel} left`}
                          className="p-0.5 rounded text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                        >
                          <ArrowLeft className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMoveColumn(colIdx, 1)}
                          disabled={colIdx === columns.length - 1}
                          aria-label={`Move column ${col.headerLabel} right`}
                          className="p-0.5 rounded text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                        >
                          <ArrowRight className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveColumn(col.id)}
                          disabled={columns.length <= 1}
                          aria-label={`Remove column ${col.headerLabel}`}
                          className="p-0.5 rounded text-[var(--text-secondary)] hover:text-[var(--accent-primary)] disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </th>
                ))}
                <th className="sticky right-0 z-30 min-w-[132px] bg-[var(--surface-tray)] border-l border-[var(--border-subtle)] px-3 py-1.5 text-right font-mono text-[11px] font-semibold text-[var(--text-secondary)]">
                  Status / Row
                </th>
              </tr>

              {/* Row 2: Editable Excel Header Names & Field Mapping */}
              <tr className="border-b border-[var(--border-strong)]">
                <th className="sticky left-0 z-30 bg-[var(--surface-wood)] border-r border-[var(--border-subtle)] px-2 py-2 text-center text-[10px] font-semibold text-[var(--text-secondary)]">
                  HDR
                </th>
                {columns.map((col) => {
                  const meta = CURRICULUM_FIELD_META[col.fieldKey];
                  return (
                    <th
                      key={`${col.id}-header`}
                      style={{ minWidth: `${col.widthPx}px` }}
                      className="border-r border-[var(--border-subtle)] px-2 py-2 align-top bg-[var(--surface-wood)]"
                    >
                      <div className="space-y-1.5">
                        <input
                          type="text"
                          value={col.headerLabel}
                          onChange={(e) => handleRenameColumn(col.id, e.target.value)}
                          aria-label={`Excel header name for ${col.headerLabel}`}
                          className="w-full px-2 py-1 rounded-md bg-[var(--surface-input)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-guide)]"
                        />
                        <select
                          value={col.fieldKey}
                          onChange={(e) =>
                            handleChangeColumnMapping(
                              col.id,
                              e.target.value as CurriculumFieldKey
                            )
                          }
                          aria-label={`Schema field mapping for ${col.headerLabel}`}
                          className={`w-full px-1.5 py-1 rounded-md text-[11px] font-mono border focus:outline-none focus:border-[var(--accent-guide)] ${
                            col.fieldKey === 'unmapped'
                              ? 'bg-[var(--surface-tray)]/70 border-[var(--border-subtle)] text-[var(--text-secondary)]'
                              : 'bg-[var(--surface-paper)] border-[var(--border-subtle)] text-[var(--accent-guide)] font-medium'
                          }`}
                        >
                          {ALL_FIELD_KEYS.map((key) => (
                            <option key={key} value={key}>
                              {key === 'unmapped'
                                ? 'Ignored (Export Only)'
                                : `→ ${key}${CURRICULUM_FIELD_META[key].required ? ' *' : ''}`}
                            </option>
                          ))}
                        </select>
                        <div className="text-[10px] font-normal text-[var(--text-secondary)] truncate">
                          {meta.example ? `Ex: ${meta.example}` : 'Custom text'}
                        </div>
                      </div>
                    </th>
                  );
                })}
                <th className="sticky right-0 z-30 bg-[var(--surface-wood)] border-l border-[var(--border-subtle)] px-3 py-2 text-right text-[11px] font-semibold text-[var(--text-secondary)] align-middle">
                  Validation
                </th>
              </tr>
            </thead>

            <tbody>
              {displayedRowIndices.map((rowIndex) => {
                const row = rows[rowIndex];
                const validation = validationByRowId.get(row.rowId);
                const rowLang = validation?.resolvedLanguage ?? defaultLanguage;
                const isInvalid = validation?.status === 'invalid';
                const isValid = validation?.status === 'valid';

                return (
                  <tr
                    key={row.rowId}
                    className={`border-b border-[var(--border-subtle)] transition-colors ${
                      isInvalid
                        ? 'bg-[var(--accent-primary)]/[0.04]'
                        : 'hover:bg-[var(--surface-wood)]/35'
                    }`}
                  >
                    {/* Sticky Row Number */}
                    <td className="sticky left-0 z-10 bg-[var(--surface-wood)]/90 border-r border-[var(--border-subtle)] px-2 py-1 text-center font-mono text-xs text-[var(--text-secondary)] tabular-nums">
                      {rowIndex + 1}
                    </td>

                    {/* Data Cells */}
                    {columns.map((col, colIndex) => {
                      const val = row.cells[col.id] ?? '';
                      const cellErr = validation?.errors[col.id];
                      const meta = CURRICULUM_FIELD_META[col.fieldKey];

                      const useRtl =
                        (rowLang === 'ur' && URDU_RTL_FIELDS.has(col.fieldKey)) ||
                        (rowLang === 'en' && col.fieldKey === 'bilingualGloss');

                      const commonClass = `w-full h-10 px-2.5 bg-transparent text-sm text-[var(--text-primary)] focus:bg-[var(--surface-input)] focus:outline-none focus:ring-2 focus:ring-inset ${
                        cellErr
                          ? 'ring-2 ring-inset ring-[var(--accent-primary)]/70 bg-[var(--accent-primary)]/[0.06]'
                          : 'focus:ring-[var(--accent-guide)]'
                      } ${useRtl ? 'font-urdu-tight text-base' : ''} ${
                        meta.inputType === 'number' ? 'font-mono tabular-nums text-right' : ''
                      }`;

                      return (
                        <td
                          key={col.id}
                          title={cellErr ?? undefined}
                          className="border-r border-[var(--border-subtle)] p-0 align-top"
                        >
                          {meta.inputType === 'select' && meta.options ? (
                            <select
                              ref={(el) => registerCellRef(rowIndex, colIndex, el)}
                              value={val}
                              onChange={(e) =>
                                handleCellChange(row.rowId, col.id, e.target.value)
                              }
                              onKeyDown={(e) => handleCellKeyDown(e, rowIndex, colIndex)}
                              onPaste={(e) => handleCellPaste(e, rowIndex, colIndex)}
                              className={`${commonClass} cursor-pointer`}
                            >
                              <option value="">—</option>
                              {meta.options
                                .filter((o) => o !== '')
                                .map((opt) => (
                                  <option key={opt} value={opt}>
                                    {opt}
                                  </option>
                                ))}
                            </select>
                          ) : meta.inputType === 'visual' ? (
                            <input
                              ref={(el) => registerCellRef(rowIndex, colIndex, el)}
                              type="text"
                              list="batch-visual-keys-list"
                              value={val}
                              onChange={(e) =>
                                handleCellChange(row.rowId, col.id, e.target.value)
                              }
                              onKeyDown={(e) => handleCellKeyDown(e, rowIndex, colIndex)}
                              onPaste={(e) => handleCellPaste(e, rowIndex, colIndex)}
                              placeholder={meta.example}
                              className={commonClass}
                            />
                          ) : (
                            <input
                              ref={(el) => registerCellRef(rowIndex, colIndex, el)}
                              type={meta.inputType === 'number' ? 'text' : 'text'}
                              inputMode={meta.inputType === 'number' ? 'numeric' : 'text'}
                              dir={useRtl ? 'rtl' : 'ltr'}
                              value={val}
                              onChange={(e) =>
                                handleCellChange(row.rowId, col.id, e.target.value)
                              }
                              onKeyDown={(e) => handleCellKeyDown(e, rowIndex, colIndex)}
                              onPaste={(e) => handleCellPaste(e, rowIndex, colIndex)}
                              placeholder={rowIndex === 0 ? meta.example : ''}
                              className={commonClass}
                            />
                          )}
                          {cellErr && (
                            <div className="px-2 py-0.5 text-[10px] font-medium text-[var(--accent-primary)] bg-[var(--accent-primary)]/10 leading-tight">
                              {cellErr}
                            </div>
                          )}
                        </td>
                      );
                    })}

                    {/* Sticky Right Validation & Row Controls */}
                    <td className="sticky right-0 z-10 bg-[var(--surface-paper)] border-l border-[var(--border-subtle)] px-2.5 py-1.5">
                      <div className="flex items-center justify-end gap-2">
                        {isValid && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--accent-success)] whitespace-nowrap">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Ready</span>
                          </span>
                        )}
                        {isInvalid && (
                          <span
                            title={
                              validation?.generalErrors.join(' ') ||
                              Object.values(validation?.errors ?? {}).join(' ')
                            }
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--accent-primary)] whitespace-nowrap"
                          >
                            <AlertCircle className="w-3.5 h-3.5" />
                            <span>Fix</span>
                          </span>
                        )}
                        {!isValid && !isInvalid && (
                          <span className="text-[11px] text-[var(--text-secondary)]">
                            Blank
                          </span>
                        )}

                        <button
                          type="button"
                          onClick={() => handleDuplicateRow(rowIndex)}
                          title="Duplicate row"
                          aria-label={`Duplicate row ${rowIndex + 1}`}
                          className="p-1 rounded-md text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-wood)] cursor-pointer"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteRow(row.rowId)}
                          title="Delete row"
                          aria-label={`Delete row ${rowIndex + 1}`}
                          className="p-1 rounded-md text-[var(--text-secondary)] hover:text-[var(--accent-primary)] hover:bg-[var(--surface-wood)] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Visual Key Datalist for Fast Typing + Autocomplete */}
        <datalist id="batch-visual-keys-list">
          {VISUAL_KEY_OPTIONS.map((opt) => (
            <option key={opt.key} value={opt.key}>
              {opt.label}
            </option>
          ))}
        </datalist>

        {/* Bottom Commit & Import Strategy Bar */}
        <div className="px-5 py-4 bg-[var(--surface-wood)]/50 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--text-secondary)]">
            <span className="font-semibold text-[var(--text-primary)]">Import mode:</span>
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="radio"
                name="batchImportMode"
                checked={importMode === 'merge'}
                onChange={() => setImportMode('merge')}
                className="accent-[var(--accent-guide)]"
              />
              <span>Merge / Upsert matching IDs</span>
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="radio"
                name="batchImportMode"
                checked={importMode === 'append'}
                onChange={() => setImportMode('append')}
                className="accent-[var(--accent-guide)]"
              />
              <span>Always append as new items</span>
            </label>
          </div>

          <button
            type="button"
            disabled={stats.valid === 0 || isCommitting}
            onClick={handleCommitBatch}
            className="wood-block wood-block-primary min-h-[44px] px-5 rounded-xl text-white text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
          >
            <Upload className="w-4 h-4" />
            <span className="tabular-nums">
              {isCommitting
                ? 'Importing to Local DB...'
                : `Import ${stats.valid} Valid Row${stats.valid === 1 ? '' : 's'}`}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
