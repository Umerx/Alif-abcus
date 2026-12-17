import { ExportBundle } from '../types/curriculum';

export interface DriftReferenceFile {
  filename: string;
  title: string;
  summary: string;
  language: 'dart' | 'json';
  content: string;
}

export function getFlutterDriftReferenceFiles(bundle?: ExportBundle): DriftReferenceFile[] {
  const tablesDart = `// lib/data/local/tables.dart
// Drift SQLite table definitions for Alif & Abacus (Android, iOS, Web)
import 'package:drift/drift.dart';

class LearningItems extends Table {
  TextColumn get id => text()();
  TextColumn get language => text()(); // 'en' | 'ur'
  TextColumn get moduleType => text()(); // 'alphabet' | 'word' | 'counting'
  TextColumn get symbol => text()();
  TextColumn get secondarySymbol => text().nullable()();
  TextColumn get label => text()();
  TextColumn get bilingualGloss => text().nullable()();
  TextColumn get transliteration => text().nullable()();
  TextColumn get phonicsPrompt => text()();
  TextColumn get themeCategory => text().nullable()(); // 'animals' | 'fruits' | 'nature' | 'home'
  TextColumn get linkedLetter => text().nullable()(); // Linked alphabet symbol (start, middle, or end)
  TextColumn get letterBreakdownJson => text().nullable()(); // JSON list of constituent letters
  IntColumn get numericValue => integer().nullable()();
  TextColumn get visualKey => text()();
  TextColumn get audioAssetPath => text().nullable()();
  TextColumn get fontFamilyOverride => text().nullable()();
  IntColumn get sortOrder => integer().withDefault(const Constant(0))();
  BoolColumn get isActive => boolean().withDefault(const Constant(true))();
  DateTimeColumn get updatedAt => dateTime().withDefault(currentDateAndTime)();

  @override
  Set<Column> get primaryKey => {id};
}

class TracePaths extends Table {
  TextColumn get id => text()();
  TextColumn get learningItemId =>
      text().references(LearningItems, #id, onDelete: KeyAction.cascade)();
  TextColumn get language => text()(); // 'en' | 'ur'
  TextColumn get guideText => text()();
  TextColumn get fontFamily => text()(); // e.g. 'JameelNooriNastaliq' or 'Outfit'
  RealColumn get guideScale => real().withDefault(const Constant(1.0))();
  TextColumn get canvasAspect => text().withDefault(const Constant('square'))(); // 'square' | 'wide'
  TextColumn get curveMode => text().withDefault(const Constant('catmull-rom'))(); // 'catmull-rom' | 'linear'
  DateTimeColumn get updatedAt => dateTime().withDefault(currentDateAndTime)();

  @override
  Set<Column> get primaryKey => {id};
}

class TraceStrokes extends Table {
  TextColumn get id => text()();
  TextColumn get tracePathId =>
      text().references(TracePaths, #id, onDelete: KeyAction.cascade)();
  IntColumn get strokeIndex => integer()(); // 0-based writing order
  TextColumn get pointsJson => text()(); // JSON list of dense normalized {x, y} in [0..1]
  TextColumn get directionHint => text().nullable()();
  BoolColumn get isDot => boolean().withDefault(const Constant(false))();

  @override
  Set<Column> get primaryKey => {id};
}

class AppSettingsTable extends Table {
  TextColumn get id => text().withDefault(const Constant('singleton'))();
  TextColumn get adminPin => text().withDefault(const Constant('1234'))();
  TextColumn get preferredLanguage => text().withDefault(const Constant('en'))();
  BoolColumn get soundEnabled => boolean().withDefault(const Constant(true))();
  RealColumn get guideOpacity => real().withDefault(const Constant(0.28))();
  TextColumn get handedness => text().withDefault(const Constant('right'))(); // 'right' | 'left'
  TextColumn get strokeWidthPreset => text().withDefault(const Constant('medium'))(); // 'thin' | 'medium' | 'bold'

  @override
  Set<Column> get primaryKey => {id};
}
`;

  const appDatabaseDart = `// lib/data/local/app_database.dart
// Standalone Offline-First Drift Database for Android, iOS & Web
import 'dart:convert';
import 'package:drift/drift.dart';
import 'tables.dart';

part 'app_database.g.dart';

@DriftDatabase(
  tables: [LearningItems, TracePaths, TraceStrokes, AppSettingsTable],
)
class AppDatabase extends _$AppDatabase {
  AppDatabase(super.executor);

  @override
  int get schemaVersion => 1;

  Future<List<LearningItem>> getActiveItems({
    required String language,
    required String moduleType,
  }) {
    return (select(learningItems)
          ..where((t) =>
              t.language.equals(language) &
              t.moduleType.equals(moduleType) &
              t.isActive.equals(true))
          ..orderBy([(t) => OrderingTerm.asc(t.sortOrder)]))
        .get();
  }

  Future<List<TraceStroke>> getOrderedStrokesForItem(String itemId) async {
    final path = await (select(tracePaths)
          ..where((t) => t.learningItemId.equals(itemId)))
        .getSingleOrNull();
    if (path == null) return [];
    return (select(traceStrokes)
          ..where((t) => t.tracePathId.equals(path.id))
          ..orderBy([(t) => OrderingTerm.asc(t.strokeIndex)]))
        .get();
  }

  Future<void> importJsonBundle(Map<String, dynamic> bundle) async {
    await transaction(() async {
      final items = (bundle['learningItems'] as List<dynamic>? ?? []);
      for (final raw in items) {
        final map = raw as Map<String, dynamic>;
        await into(learningItems).insertOnConflictUpdate(
          LearningItemsCompanion.insert(
            id: map['id'] as String,
            language: map['language'] as String,
            moduleType: map['moduleType'] as String,
            symbol: map['symbol'] as String,
            secondarySymbol: Value(map['secondarySymbol'] as String?),
            label: map['label'] as String,
            bilingualGloss: Value(map['bilingualGloss'] as String?),
            transliteration: Value(map['transliteration'] as String?),
            phonicsPrompt: map['phonicsPrompt'] as String? ?? map['label'] as String,
            themeCategory: Value(map['themeCategory'] as String?),
            linkedLetter: Value(map['linkedLetter'] as String?),
            letterBreakdownJson: Value(
              map['letterBreakdown'] != null ? jsonEncode(map['letterBreakdown']) : null,
            ),
            numericValue: Value(map['numericValue'] as int?),
            visualKey: map['visualKey'] as String? ?? 'star',
            audioAssetPath: Value(map['audioAssetPath'] as String?),
            fontFamilyOverride: Value(map['fontFamilyOverride'] as String?),
            sortOrder: Value(map['sortOrder'] as int? ?? 0),
            isActive: Value(map['isActive'] as bool? ?? true),
          ),
        );
      }

      final paths = (bundle['tracePaths'] as List<dynamic>? ?? []);
      for (final rawPath in paths) {
        final p = rawPath as Map<String, dynamic>;
        final pathId = p['id'] as String;
        await into(tracePaths).insertOnConflictUpdate(
          TracePathsCompanion.insert(
            id: pathId,
            learningItemId: p['learningItemId'] as String,
            language: p['language'] as String,
            guideText: p['guideText'] as String,
            fontFamily: p['fontFamily'] as String,
            guideScale: Value((p['guideScale'] as num?)?.toDouble() ?? 1.0),
            canvasAspect: Value(p['canvasAspect'] as String? ?? 'square'),
            curveMode: Value(p['curveMode'] as String? ?? 'catmull-rom'),
          ),
        );
        await (delete(traceStrokes)..where((s) => s.tracePathId.equals(pathId))).go();
        final strokes = (p['strokes'] as List<dynamic>? ?? []);
        for (var i = 0; i < strokes.length; i++) {
          final s = strokes[i] as Map<String, dynamic>;
          await into(traceStrokes).insert(
            TraceStrokesCompanion.insert(
              id: s['id'] as String,
              tracePathId: pathId,
              strokeIndex: s['strokeIndex'] as int? ?? i,
              pointsJson: jsonEncode(s['points']),
              directionHint: Value(s['directionHint'] as String?),
              isDot: Value(s['isDot'] as bool? ?? false),
            ),
          );
        }
      }
    });
  }
}
`;

  const tracePainterDart = `// lib/features/tracing/trace_canvas_painter.dart
// Flutter CustomPainter rendering normalized [0..1] multi-stroke paths
// over custom fonts including Jameel Noori Nastaliq (RTL) & Outfit (LTR)
import 'dart:ui';
import 'package:flutter/material.dart';

class NormalizedStroke {
  final int strokeIndex;
  final List<Offset> points; // Normalized 0.0..1.0
  final bool isDot;
  final String? directionHint;

  const NormalizedStroke({
    required this.strokeIndex,
    required this.points,
    this.isDot = false,
    this.directionHint,
  });
}

class GuidedTracePainter extends CustomPainter {
  final List<NormalizedStroke> strokes;
  final int activeStrokeIndex;
  final List<Offset> userDrawnPoints;
  final Offset? demoCursor;
  final String strokeWidthPreset; // 'thin' | 'medium' | 'bold'
  final String curveMode; // 'catmull-rom' | 'linear'

  const GuidedTracePainter({
    required this.strokes,
    required this.activeStrokeIndex,
    required this.userDrawnPoints,
    this.demoCursor,
    this.strokeWidthPreset = 'medium',
    this.curveMode = 'catmull-rom',
  });

  Path _buildPath(List<Offset> pts) {
    final path = Path()..moveTo(pts.first.dx, pts.first.dy);
    if (curveMode == 'linear' || pts.length < 3) {
      for (var i = 1; i < pts.length; i++) {
        path.lineTo(pts[i].dx, pts[i].dy);
      }
      return path;
    }
    // Smooth quadratic midpoint spline matching dense normalized Catmull-Rom points
    for (var i = 1; i < pts.length - 1; i++) {
      final mid = Offset(
        (pts[i].dx + pts[i + 1].dx) / 2,
        (pts[i].dy + pts[i + 1].dy) / 2,
      );
      path.quadraticBezierTo(pts[i].dx, pts[i].dy, mid.dx, mid.dy);
    }
    path.lineTo(pts.last.dx, pts.last.dy);
    return path;
  }

  @override
  void paint(Canvas canvas, Size size) {
    final base = size.shortestSide;
    final inkRatio = strokeWidthPreset == 'thin'
        ? 0.032
        : strokeWidthPreset == 'bold'
            ? 0.058
            : 0.044;
    final guideRatio = strokeWidthPreset == 'thin'
        ? 0.042
        : strokeWidthPreset == 'bold'
            ? 0.072
            : 0.054;
    final inkCap = strokeWidthPreset == 'thin'
        ? 20.0
        : strokeWidthPreset == 'bold'
            ? 36.0
            : 28.0;

    final completedPaint = Paint()
      ..color = const Color(0xFF3E7B5E)
      ..strokeWidth = (base * inkRatio).clamp(10.0, inkCap)
      ..strokeCap = StrokeCap.round
      ..strokeJoin = StrokeJoin.round
      ..style = PaintingStyle.stroke;

    final guidePaint = Paint()
      ..color = const Color(0xFF2F5D8C).withOpacity(0.24)
      ..strokeWidth = (base * guideRatio).clamp(12.0, inkCap * 1.35)
      ..strokeCap = StrokeCap.round
      ..strokeJoin = StrokeJoin.round
      ..style = PaintingStyle.stroke;

    final activeUserPaint = Paint()
      ..color = const Color(0xFF2F5D8C)
      ..strokeWidth = (base * (inkRatio * 0.85)).clamp(8.0, inkCap * 0.85)
      ..strokeCap = StrokeCap.round
      ..strokeJoin = StrokeJoin.round
      ..style = PaintingStyle.stroke;

    for (final stroke in strokes) {
      final scaled = stroke.points
          .map((p) => Offset(p.dx * size.width, p.dy * size.height))
          .toList();
      if (scaled.isEmpty) continue;

      final isDone = stroke.strokeIndex < activeStrokeIndex;
      if (stroke.isDot || scaled.length == 1) {
        canvas.drawCircle(
          scaled.first,
          (base * (isDone ? 0.031 : 0.025)).clamp(9.0, 22.0),
          Paint()
            ..color = isDone
                ? const Color(0xFF3E7B5E)
                : const Color(0xFFC86D3B).withOpacity(0.45),
        );
        continue;
      }

      final path = _buildPath(scaled);
      canvas.drawPath(path, isDone ? completedPaint : guidePaint);
    }

    if (userDrawnPoints.length > 1) {
      final scaledUser = userDrawnPoints
          .map((p) => Offset(p.dx * size.width, p.dy * size.height))
          .toList();
      canvas.drawPath(_buildPath(scaledUser), activeUserPaint);
    }

    if (demoCursor != null) {
      canvas.drawCircle(
        Offset(demoCursor!.dx * size.width, demoCursor!.dy * size.height),
        (base * 0.036).clamp(13.0, 22.0),
        Paint()..color = const Color(0xFFC86D3B),
      );
    }
  }

  @override
  bool shouldRepaint(covariant GuidedTracePainter oldDelegate) => true;
}
`;

  const files: DriftReferenceFile[] = [
    {
      filename: 'tables.dart',
      title: 'Drift SQLite Tables',
      summary: 'Relational schema for LearningItems, TracePaths, TraceStrokes, and AppSettings.',
      language: 'dart',
      content: tablesDart,
    },
    {
      filename: 'app_database.dart',
      title: 'Drift Database & JSON Importer',
      summary: 'Offline-first @DriftDatabase class with transactional import matching web JSON export.',
      language: 'dart',
      content: appDatabaseDart,
    },
    {
      filename: 'trace_canvas_painter.dart',
      title: 'Flutter Guided Trace Painter',
      summary: 'Normalized [0..1] CustomPainter supporting multi-stroke order and Urdu nuqta dots.',
      language: 'dart',
      content: tracePainterDart,
    },
  ];

  if (bundle) {
    files.push({
      filename: 'alif_abacus_seed.json',
      title: 'Live Curriculum & Trace JSON',
      summary: `${bundle.learningItems.length} learning items and ${bundle.tracePaths.length} trace paths ready for Drift import.`,
      language: 'json',
      content: JSON.stringify(bundle, null, 2),
    });
  }

  return files;
}

export function triggerTextDownload(filename: string, content: string, mimeType = 'text/plain'): void {
  const blob = new Blob([content], { type: `${mimeType};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
