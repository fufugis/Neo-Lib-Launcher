import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Wand2, Plus, ChevronDown, Tag, ArrowDownUp, Moon, Sun,
  Library as LibIcon, Boxes, CheckSquare, Columns, Home, Check, ListTree, Tv2,
  Palette, SlidersHorizontal, Gamepad2, UserRound, Settings2, Sparkles, RefreshCw, Lightbulb, Power, Wrench,
} from 'lucide-react';
import { cn } from '../lib/utils';
import { stockThemeAssetUrl, customThemeManifest } from '../themes/stock-theme-registry.mjs';
import SystemHealthBar from './SystemHealthBar';
import GameBlocks, { estimateGameRow } from './library/GameBlocks';
import LibraryIconGrid from './library/LibraryIconGrid';
import AppControlMenu from './library/AppControlMenu';
import { libraryFontFamily } from './library/library-visual-model.mjs';
import { LibraryGameRow, LibrarySection, PinnedStrip, TwoColumnSections } from './library/LibraryTree';
import { LauncherDropdown, SideBtn, TabPill } from './library/LibraryToolbarControls';
import CollectionActions from './library/CollectionActions';
import SidebarResizeHandle from './library/SidebarResizeHandle';
import LibraryCategoriesPopover from './library/LibraryCategoriesPopover';
import AddonMenu from './addons/AddonMenu';
import RailActionFlyout from './library/RailActionFlyout';
import SidebarTweaks, { SidebarButtonOrder, useSidebarHoverLabel } from './library/SidebarTweaks';
import { normalizeSidebarTweaks, sidebarIsExpanded, sidebarButtonGeometry } from './library/sidebar-tweaks-model.mjs';
import { LIBRARY_GRAPHIC_PATTERNS } from './library/library-graphics.mjs';

/* v1.6.4 — Background texture styles applied INSIDE the sidebar so the
   texture never covers hero banners / preview images in the main pane. */
const BG_TEXTURE_PATTERNS = {
  ...LIBRARY_GRAPHIC_PATTERNS,
  grain: {
    backgroundImage:
      'radial-gradient(rgba(255,255,255,0.6) 1px, transparent 1px),' +
      'radial-gradient(rgba(0,0,0,0.35) 1px, transparent 1px)',
    backgroundSize: '3px 3px, 5px 5px',
    backgroundPosition: '0 0, 1px 1px',
  },
  grid: {
    backgroundImage:
      'linear-gradient(rgb(var(--accent) / 0.9) 1px, transparent 1px),' +
      'linear-gradient(90deg, rgb(var(--accent-2) / 0.75) 1px, transparent 1px)',
    backgroundSize: '32px 32px',
  },
  diagonal: {
    backgroundImage:
      'repeating-linear-gradient(135deg, rgb(var(--accent) / 0.7) 0 1px, transparent 1px 14px)',
  },
  hex: {
    backgroundImage:
      'radial-gradient(circle at 25% 25%, rgb(var(--accent) / 0.9) 1.5px, transparent 2px),' +
      'radial-gradient(circle at 75% 75%, rgb(var(--accent-2) / 0.8) 1.5px, transparent 2px)',
    backgroundSize: '28px 28px',
  },
  dots: {
    backgroundImage: 'radial-gradient(rgb(var(--accent) / 0.85) 1.2px, transparent 2px)',
    backgroundSize: '18px 18px',
  },
  scanlines: {
    backgroundImage:
      'repeating-linear-gradient(0deg, rgb(var(--accent) / 0.85) 0 1px, transparent 1px 6px)',
  },
  circuit: {
    backgroundImage:
      'linear-gradient(rgb(var(--accent) / 0.7) 1px, transparent 1px),' +
      'linear-gradient(90deg, rgb(var(--accent) / 0.7) 1px, transparent 1px),' +
      'radial-gradient(rgb(var(--accent-2) / 0.9) 1.5px, transparent 2.5px)',
    backgroundSize: '24px 24px, 24px 24px, 24px 24px',
    backgroundPosition: '0 0, 0 0, 12px 12px',
  },
  chevron: {
    backgroundImage:
      'repeating-linear-gradient(45deg, rgb(var(--accent) / 0.8) 0 2px, transparent 2px 12px),' +
      'repeating-linear-gradient(-45deg, rgb(var(--accent-2) / 0.7) 0 2px, transparent 2px 12px)',
  },
  weave: {
    backgroundImage: 'repeating-linear-gradient(0deg, rgb(var(--accent) / 0.42) 0 1px, transparent 1px 8px), repeating-linear-gradient(90deg, rgb(var(--accent-2) / 0.30) 0 1px, transparent 1px 8px)',
    backgroundSize: '16px 16px',
  },
  brushed: {
    // Fine diagonal grain, deliberately tile-safe rather than a repeated
    // circular motif. It reads as a quiet material finish at low opacity.
    backgroundImage: 'repeating-linear-gradient(105deg, rgb(var(--accent) / 0.30) 0 1px, transparent 1px 5px), repeating-linear-gradient(105deg, transparent 0 8px, rgb(var(--accent-2) / 0.18) 8px 9px, transparent 9px 17px)',
  },
  // Saved installs using the retired Topography key receive the seamless
  // finish rather than silently losing their selected texture.
  topography: {
    backgroundImage: 'repeating-linear-gradient(105deg, rgb(var(--accent) / 0.30) 0 1px, transparent 1px 5px), repeating-linear-gradient(105deg, transparent 0 8px, rgb(var(--accent-2) / 0.18) 8px 9px, transparent 9px 17px)',
  },
  stardust: {
    backgroundImage: 'radial-gradient(circle at 20% 30%, rgb(var(--accent-2) / 0.7) 0 1px, transparent 1.8px), radial-gradient(circle at 75% 70%, rgb(var(--accent) / 0.6) 0 1.2px, transparent 2px)',
    backgroundSize: '34px 34px, 53px 53px',
  },
};

// A quiet copy of the active theme art gives the Library its own atmosphere
// without turning the sidebar into a second Home canvas. It is intentionally
// much dimmer than the main backdrop and disappears with visual effects.
/**
 * Sidebar (tree view)
 * - Top toolbar: Wizard · Library settings (size, etc.) · App settings
 * - Tree:
 *    ▸ [colored chip] CATEGORY NAME (count)
 *        indented game rows…
 *    ▸ Uncategorized
 * - Drag a category header to reorder categories
 * - Drag a game to another category to MOVE it; hold Ctrl to COPY
 * - Drag a game within the same category to reorder
 */
const emptyPins = Object.freeze([]);
const libraryOrder = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

export default function Sidebar({
  games, categories, gameOrderByCategory, collapsed,
  unlockedCategories, search, selectedId,
  mode, onSetMode,
  launcherFilter = 'all',
  onSetLauncherFilter,
  iconPosition = 'left', rowSize = 44, catTextSize = 11, catGlow = 40,
  rowGap = 2, catGap = 8, catTopGap = 4,
  showCategoryDot = true, categoryMarkerMode = 'dot',
  showSubcatStrip = true,
  nameTextSize = null,
  libraryFont = 'system', libraryFontWeight = 'regular', libraryFontCursive = false,
  effectsLevel = 2, currentTheme = 'synthwave', motionCadence = 'full', onChangeEffectsLevel, onChangeMotionCadence,
  unseenNewsCount = 0,
  pinnedIds = emptyPins,
  collectionCategories = [], privateCollectionCategories = [], onBulkFavorite, onBulkJourneyStatus, onBulkAddCategory, onBulkReviewMetadata, onBulkReviewArtwork, onBulkProtect,
  onChangeRowSize, onChangeCatTextSize, onChangeCatGlow, onChangeIconPosition,
  onChangeRowGap, onChangeCatGap, onChangeCatTopGap, onChangeCategoryMarkerMode,
  onToggleSubcatStrip, onChangeNameTextSize,
  onChangeLibraryFont, onChangeLibraryFontWeight, onChangeLibraryFontCursive,
  bgTextureId, bgTextureOpacity,
  onChangeBgTextureId, onChangeBgTextureOpacity,
  cursorTheme = 'windows', onChangeCursorTheme,
  interfaceMode = 'default', onChangeInterfaceMode,
  onSelect, onGameViewed,
  onAddManual, onAddTool, onOpenWizard, manualResting = false, onToggleManualRest, onOpenFeedback,
  onCreateCategory, onCategoryContext, onGameContext,
  onMoveGameToCategory,
  onReorderGameInCategory, onReorderCategory,
  onToggleCollapsed, onUnlockCategory,
  onAutoSort,
  twoRow = false, onToggleTwoRow,
  libraryIconMode = false, libraryIconSize = 48, libraryIconSpacing = 8, libraryIconRows = 3,
  onToggleLibraryIconMode, onChangeLibraryIconSize, onChangeLibraryIconSpacing, onChangeLibraryIconRows,
  showCategories = true, onToggleCategories, onManageCategories,
  librarySortMode = 'manual', onChangeLibrarySort,
  libraryViewMode = 'preview', onChangeLibraryViewMode,
  onOpenVisuals,
  sidebarWidth = 320,
  onResizeSidebar,
  gameResting = false,
  restReason = '',
  navDecorationOpacity = 0.46,
  runningGameName = '',
  allGames = [],
  onOpenSettings,
  onOpenThemes,
  onOpenMascot,
  onOpenControllerCenter,
  onOpenChangelog,
  onEnterLounge,
  onCheckForUpdates,
  onQuit,
  onSystemHealthChange,
  systemHealthOpenRequest = 0,
  addonsEnabled = false, addons = [], onOpenAddon, onManageAddons,
  onOpenModules,
}) {
  // size based on rowSize slider (in px).
  // v1.2.9 — text size can now be overridden explicitly via nameTextSize
  // slider (independent of icon size). If null, it derives from rowSize
  // like before so the sliders still play nicely together.
  const derivedFont = Math.max(11, Math.min(16, Math.round(rowSize * 0.28)));
  const size = React.useMemo(() => ({
    id: rowSize < 32 ? 'small' : rowSize > 60 ? 'big' : 'medium',
    rowH: rowSize,
    icon: Math.max(14, Math.round(rowSize * 0.72)),
    font: Number.isFinite(nameTextSize) ? Math.max(9, Math.min(22, nameTextSize)) : derivedFont,
  }), [rowSize, nameTextSize, derivedFont]);
  const [categoriesMenuOpen, setCategoriesMenuOpen] = React.useState(false);
  const [sortMenuOpen, setSortMenuOpen] = React.useState(false);
  const [libraryFiltersOpen, setLibraryFiltersOpen] = React.useState(false);
  const categoriesMenuRef = React.useRef(null);
  const categoriesPanelRef = React.useRef(null);
  const sortMenuRef = React.useRef(null);
  const treeScrollRef = React.useRef(null);
  const isTools = mode === 'tools';
  const minimalistic = interfaceMode === 'minimalistic';
  const sideNavigation = true;
  const [selectionMode, setSelectionMode] = React.useState(false); const [selectedIds, setSelectedIds] = React.useState([]);
  // Never squeeze words into tiny, half-visible text. Compact states keep the
  // actions discoverable through their icons, titles and accessible names.
  const labelsVisible = !libraryIconMode && sidebarWidth >= 300;
  const navLabelsVisible = !libraryIconMode && sidebarWidth >= (addonsEnabled ? 560 : 460);
  const compactFilters = libraryIconMode || sidebarWidth < 390;
  const pinnedIdsSet = React.useMemo(() => new Set(pinnedIds || []), [pinnedIds]);
  const selectGame = React.useCallback((id) => {
    onGameViewed?.(id);
    onSelect?.(id);
  }, [onGameViewed, onSelect]);
  const selectedIdSet = React.useMemo(() => new Set(selectedIds), [selectedIds]); const handleGameClick = React.useCallback((id) => !selectionMode ? selectGame(id) : setSelectedIds((current) => current.includes(id) ? current.filter((value) => value !== id) : [...current, id]), [selectGame, selectionMode]); const startSelection = () => { setSelectedIds([]); setSelectionMode(true); }; const finishSelection = () => { setSelectedIds([]); setSelectionMode(false); };
  // Every small Library popover follows the same simple escape hatch: click
  // anywhere outside it (or press Escape) and it goes away.
  React.useEffect(() => {
    if (!categoriesMenuOpen && !sortMenuOpen) return undefined;
    const close = (event) => {
      if (categoriesMenuRef.current && !categoriesMenuRef.current.contains(event.target) && !categoriesPanelRef.current?.contains(event.target)) setCategoriesMenuOpen(false);
      if (sortMenuRef.current && !sortMenuRef.current.contains(event.target)) setSortMenuOpen(false);
    };
    const escape = (event) => { if (event.key === 'Escape') { setCategoriesMenuOpen(false); setSortMenuOpen(false); } };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', escape);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', escape); };
  }, [categoriesMenuOpen, sortMenuOpen]);

  // A new scroller already starts at zero. Writing scrollTop here on
  // first mount forces Chromium to lay out the entire Home dashboard.
  const lastScrollHost = React.useRef(null);
  React.useLayoutEffect(() => {
    const host = treeScrollRef.current;
    if (host && lastScrollHost.current === host) host.scrollTop = 0;
    lastScrollHost.current = host;
  }, [search, launcherFilter, showCategories, libraryIconMode]);

  // Temporary expansion while searching leaves saved shelf state untouched.
  const query = search.trim().toLowerCase();
  const [searchShelves, setSearchShelves] = React.useState(null);
  const shelfState = query ? (searchShelves?.query === query ? searchShelves.closed : {}) : collapsed;
  const toggleShelf = id => {
    if (!query) return onToggleCollapsed(id);
    setSearchShelves({ query, closed: { ...shelfState, [id]: !shelfState[id] } });
  };
  React.useEffect(() => { setSearchShelves(null); }, [query]);

  // Selection, hover and toolbar changes must not rebuild or sort every shelf.
  const { sections, flatGames, visibleIconGames, lockedPrivateSections, visiblePinnedGames } = React.useMemo(() => {
  const sortGames = (list) => {
    const stable = [...list].map((game, index) => ({ game, index }));
    const numeric = (value) => Number(value || 0);
    const compareName = (a, b) => libraryOrder.compare(a.name || '', b.name || '');
    stable.sort((a, b) => {
      let result = 0;
      if (librarySortMode === 'alphabetical') result = compareName(a.game, b.game);
      else if (librarySortMode === 'added') result = numeric(b.game.addedAt) - numeric(a.game.addedAt);
      else if (librarySortMode === 'rating') result = numeric(b.game.rating) - numeric(a.game.rating);
      else if (librarySortMode === 'played') result = numeric(b.game.playtime) - numeric(a.game.playtime);
      else if (librarySortMode === 'recent') result = numeric(b.game.lastPlayedAt) - numeric(a.game.lastPlayedAt);
      if (librarySortMode === 'manual') return a.index - b.index;
      return result || compareName(a.game, b.game) || a.index - b.index;
    });
    return stable.map((entry) => entry.game);
  };

  // Build per-category game lists honoring per-category ordering
  const lockedPrivateIds = new Set(categories.filter((category) => category.private && !unlockedCategories.includes(category.id)).map((category) => category.id));
  const byCategory = new Map();
  const matching = [];
  const term = search.trim().toLowerCase();
  // Apply privacy before indexing: a game on a locked shelf must also stay
  // hidden on every public shelf, including the pinned strip.
  for (const game of games) {
    const ids = game.categoryIds || [];
    if (ids.some(id => lockedPrivateIds.has(id))) continue;
    if (term && !(game.name || '').toLowerCase().includes(term)) continue;
    matching.push(game);
    for (const id of ids.length ? ids : ['__uncat__']) {
      if (!byCategory.has(id)) byCategory.set(id, new Map());
      byCategory.get(id).set(game.id, game);
    }
  }
  const orderedGamesIn = (catId) => {
    const order = gameOrderByCategory?.[catId] || [];
    const byId = byCategory.get(catId);
    if (!byId) return [];
    const ordered = [];
    for (const id of order) {
      if (byId.has(id)) {
        ordered.push(byId.get(id));
        byId.delete(id);
      }
    }
    return sortGames([...ordered, ...byId.values()]);
  };

  const uncategorized = orderedGamesIn('__uncat__');

  // Pre-compute sections — pinnedBottom categories go to the end
  const sortedCats = [...categories].sort((a, b) => {
    const ap = a.pinnedBottom ? 1 : 0;
    const bp = b.pinnedBottom ? 1 : 0;
    return ap - bp;
  });
  const sections = [
    ...sortedCats.map((c) => {
      const isGhost = c.private && !unlockedCategories.includes(c.id);
      const list = isGhost ? [] : orderedGamesIn(c.id);
      // A locked shelf needs one unmistakable lock, not a chain of lock
      // emojis/badges competing with its actual Unlock action. Keep the
      // protected game count private until the player unlocks it.
      return { id: c.id, category: c, isGhost, games: list, count: isGhost ? '' : list.length };
    }),
    {
      id: '__uncat__',
      category: { id: '__uncat__', name: isTools ? 'Unsorted' : 'Uncategorized', colorId: 'slate' },
      isGhost: false,
      games: uncategorized,
      count: uncategorized.length,
    },
  ];
  const visibleIconGames = sortGames(matching);
  const flatGames = visibleIconGames.filter(game => !pinnedIdsSet.has(game.id));
  const lockedPrivateSections = sections.filter((section) => section.category.private && section.isGhost);
  const visiblePinnedGames = matching.filter(game => pinnedIdsSet.has(game.id));
  return {
    sections: term ? sections.filter(section => section.isGhost || section.games.length) : sections,
    flatGames, visibleIconGames, lockedPrivateSections, visiblePinnedGames,
  };
  }, [games, categories, gameOrderByCategory, unlockedCategories, search, isTools, librarySortMode, pinnedIdsSet]);

  return (
    <aside
      className="library-font-scope library-sidebar-container relative flex h-full shrink-0 flex-col overflow-visible border-r hairline glass-soft"
      style={{
        width: sidebarWidth,
        '--library-font-family': libraryFontFamily(libraryFont),
        // Regular must feel genuinely lighter than the old semi-bold Library
        // treatment. Fat is the intentional opt-in weight, not the baseline.
        '--library-font-weight': libraryFontWeight === 'fat' ? 800 : 400,
        '--library-font-style': libraryFontCursive ? 'italic' : 'normal',
      }}
    >
      {/* v1.6.4 — Per-user background texture, rendered INSIDE the sidebar
          only (not full viewport) so it never bleeds over hero banners or
          preview screenshots in the main pane. Sits above the sidebar's
          panel color but below all interactive content. */}
      {bgTextureId && bgTextureId !== 'none' && BG_TEXTURE_PATTERNS[bgTextureId] && (
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 z-0"
          style={{
            ...BG_TEXTURE_PATTERNS[bgTextureId],
            opacity: Math.max(0, Math.min(100, Number.isFinite(Number(bgTextureOpacity)) ? Number(bgTextureOpacity) : 40)) / 100,
          }}
          data-testid="sidebar-bg-texture"
        />
      )}
      {Number(effectsLevel) > 0 && stockThemeAssetUrl(currentTheme, 'sidebar') && (
        <span
          aria-hidden
          className={`sidebar-theme-art ${motionCadence === 'calm' ? '' : 'sidebar-theme-art-drift'}`}
          style={{
            opacity: Math.min(0.12, 0.035 + (Number(effectsLevel) * 0.022)) * (customThemeManifest(currentTheme)?.layers?.sidebar?.opacity ?? 1),
            backgroundImage: `url("${stockThemeAssetUrl(currentTheme, 'sidebar')}")`,
          }}
          data-testid="sidebar-theme-art"
        />
      )}
      {/* Per-theme tint wash — subtle accent-colored glow behind sidebar content.
          Uses --sidebar-tint CSS var which each theme sets to its own accent
          hue, so Colorful gets a pinkish wash while Pro gets a warm steel one. */}
      <span aria-hidden className="sidebar-tint" />
      <SidebarResizeHandle width={sidebarWidth} onCommit={onResizeSidebar} />
      {/* Top toolbar — Home / Library / Tools. Frosted band that stretches
          across the sidebar, gradient underline separates it from category tree.
          v1.6.3 — Labels collapse to icon-only when the sidebar is dragged
          under ~340px so nothing gets truncated to a single letter. */}
      {!sideNavigation && (() => {
        return (
      <div
        className="special-control-surface neolib-special-nav-art relative z-40 flex items-stretch gap-1 px-2 pt-2.5 pb-2"
        style={{
          // v1.6.4 — Darker toolbar band so the tab pills read as chrome and
          // don't visually blend with the game rows below.
          background:
            'linear-gradient(180deg, rgb(0 0 0 / 0.38) 0%, rgb(0 0 0 / 0.20) 100%)',
          backdropFilter: 'blur(12px) saturate(140%)',
          WebkitBackdropFilter: 'blur(12px) saturate(140%)',
        }}
        data-testid="top-toolbar"
        data-has-addons={addonsEnabled ? 'true' : 'false'}
      >
        <AppControlMenu
          onOpenThemes={onOpenThemes}
          onOpenMascot={onOpenMascot}
          onOpenVisuals={onOpenVisuals}
          onOpenControllers={onOpenControllerCenter}
          onOpenSettings={onOpenSettings}
          onOpenModules={onOpenModules}
          onOpenChangelog={onOpenChangelog}
          onEnterLounge={onEnterLounge}
          onCheckForUpdates={onCheckForUpdates}
          onOpenFeedback={() => onOpenFeedback?.('feedback')}
          onQuit={onQuit}
          minimalisticEnabled={interfaceMode === 'minimalistic'} onToggleMinimalistic={(enabled) => onChangeInterfaceMode?.(enabled ? 'minimalistic' : 'default')}
        />
        <TabPill decorationTheme={currentTheme} decorationOpacity={gameResting ? 0 : navDecorationOpacity} label="Home" icon={<Home size={15} />} showLabel={navLabelsVisible} active={mode === 'home'} onClick={() => { onSelect?.(null); onSetMode('home'); }} testid="tab-home" />
        <TabPill decorationTheme={currentTheme} decorationOpacity={gameResting ? 0 : navDecorationOpacity} label="Library" icon={<LibIcon size={15} />} showLabel={navLabelsVisible} active={mode === 'library' && libraryViewMode !== 'wall'} onClick={() => { onChangeLibraryViewMode?.('preview'); onSetMode('library'); onSetLauncherFilter?.('all'); }} testid="tab-library" />
        <TabPill decorationTheme={currentTheme} decorationOpacity={gameResting ? 0 : navDecorationOpacity} label="Wall" icon={<Columns size={15} />} showLabel={navLabelsVisible} active={mode === 'library' && libraryViewMode === 'wall'} onClick={() => { onChangeLibraryViewMode?.('wall'); onSelect?.(null); }} testid="tab-cover-wall" />
        {addonsEnabled && <AddonMenu addons={addons} onOpen={onOpenAddon} onManage={onManageAddons} showLabel={navLabelsVisible} decorationTheme={currentTheme} decorationOpacity={gameResting ? 0 : navDecorationOpacity} />}
        {/* Bottom accent line separating the toolbar from what's underneath */}
        <span
          aria-hidden
          className="pointer-events-none absolute bottom-0 left-0 right-0 h-px"
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, rgb(var(--accent)/0.5) 50%, transparent 100%)',
          }}
        />
      </div>
        );
      })()}

      {/* Secondary launcher filter row moved BELOW the Add/Wizard toolbar
          in v1.3.1 — see the combined row below. */}

      {/* Toolbar row 2 — Wizard / (flex) / Visuals / TwoRow.
          Labels collapse to icon-only when the sidebar is especially narrow so the
          row stays tidy without wrapping or truncating. */}
      {(!sideNavigation || isTools) && (() => {
        return (
      <div
        className="relative z-40 flex items-center gap-1.5 p-3 pt-2"
        style={{
          // v1.6.4 — Match the darker top-toolbar band so both rows read as
          // one continuous chrome zone (not two "just game rows in disguise").
          background: 'linear-gradient(180deg, rgb(0 0 0 / 0.20) 0%, rgb(0 0 0 / 0.08) 100%)',
        }}
      >
        {isTools ? (
          <SideBtn label={labelsVisible ? "Add tool" : null} icon={<Wand2 size={16} />} onClick={onAddManual} testid="sidebar-add-tool-btn" title="Add tool" />
        ) : !sideNavigation ? (
          <SideBtn label={labelsVisible ? "Wizard" : null} icon={<Wand2 size={16} />} onClick={onOpenWizard} testid="sidebar-wizard-btn" title="Add games, scan folders, or import launchers" />
        ) : null}
        {!sideNavigation && <button
          type="button"
          data-testid="sidebar-rest-toggle"
          onClick={onToggleManualRest}
          title={manualResting ? 'Wake NEO-LIB and resume background activity' : 'Rest NEO-LIB and pause non-essential background activity'}
          aria-label={manualResting ? 'Wake NEO-LIB' : 'Rest NEO-LIB'}
          aria-pressed={manualResting}
          className="library-toolbar-control group inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md hairline px-3 text-[12px] font-semibold text-ink/90 transition-all hover:text-ink"
          style={manualResting ? {
            borderColor: 'rgb(var(--accent) / 0.92)',
            boxShadow: '0 0 14px rgb(var(--accent) / 0.48), inset 0 0 0 1px rgb(var(--accent) / 0.22)',
            background: 'rgb(var(--accent) / 0.12)',
          } : undefined}
        >
          <span className="text-[rgb(var(--accent))] transition-transform group-hover:scale-110">
            {manualResting ? <Sun size={16} /> : <Moon size={16} />}
          </span>
          {labelsVisible && <span className="library-action-label whitespace-nowrap">{manualResting ? 'Wake up' : 'Rest Zzz'}</span>}
        </button>}
        {!isTools && !sideNavigation && <button type="button" data-testid="sidebar-select-games" onClick={selectionMode ? finishSelection : startSelection} className={cn('library-toolbar-control inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md hairline px-2 text-[10px] font-semibold transition-colors', selectionMode ? 'border-[rgb(var(--accent)/0.72)] bg-[rgb(var(--accent)/0.12)] text-ink' : 'text-muted hover:border-[rgb(var(--accent)/0.55)] hover:text-ink')} title={selectionMode ? 'Leave selection mode' : 'Select several games'} aria-label={selectionMode ? 'Leave selection mode' : 'Select several games'}><CheckSquare size={14} />{labelsVisible && <span className="library-action-label whitespace-nowrap">{selectionMode ? 'Done' : 'Select'}</span>}</button>}
        <div className="flex-1" />
        <button
          data-testid="sidebar-tworow-btn-hidden"
          onClick={() => onToggleTwoRow?.(!twoRow)}
          className="hidden"
          aria-hidden
        />
        {/* v1.6.4 — Column-switcher button was moved into the Visuals popover
            (Layout section) to reduce toolbar clutter. Hidden stub kept only
            so external tests can still find the testid; no visual footprint. */}
      </div>
        );
      })()}

      {/* v1.3.1 — Combined filter + actions row (Library tab only).
          v1.6.4 — Launcher pills collapsed into a single dropdown to reduce
          horizontal clutter. Category creation stays in the Categories menu,
          while every game-add route starts in Wizard. */}
      {!isTools && minimalistic && !sideNavigation && <button type="button" data-testid="sidebar-minimalistic-filters" aria-expanded={libraryFiltersOpen} onClick={() => { setLibraryFiltersOpen((open) => !open); setSortMenuOpen(false); setCategoriesMenuOpen(false); }} className="mx-3 mb-2 inline-flex h-7 items-center rounded-md hairline px-2.5 text-[10px] font-semibold text-ink">{libraryFiltersOpen ? 'Hide filters' : 'Filters'}{(launcherFilter || 'all') !== 'all' || (librarySortMode || 'manual') !== 'manual' ? ' · Active' : ''}</button>}
      {!isTools && (!minimalistic || libraryFiltersOpen || sideNavigation) && (
        <div className="relative z-40 flex items-center gap-1 px-3 pb-2" data-testid="launcher-pane-row">
          <div ref={sortMenuRef} className="relative shrink-0">
            <button
              type="button"
              data-testid="sidebar-sort-menu"
              onClick={() => setSortMenuOpen((open) => !open)}
              title={launcherFilter !== 'all' ? 'Sort games · launcher filter active' : 'Sort games and filter launchers'}
              aria-label={launcherFilter !== 'all' ? 'Sort games, launcher filter active' : 'Sort games and filter launchers'}
              aria-expanded={sortMenuOpen}
              className={`library-toolbar-control library-filter-control inline-flex shrink-0 items-center justify-center gap-1 rounded-md hairline h-7 text-[10px] transition-colors ${compactFilters ? 'w-7 p-0' : 'px-2'} ${sortMenuOpen || librarySortMode !== 'manual' || launcherFilter !== 'all' ? 'border-[rgb(var(--accent)/0.72)] text-ink' : 'text-ink/85 hover:text-ink hover:border-[rgb(var(--accent)/0.62)]'}`}
            >
              <ArrowDownUp size={compactFilters ? 14 : 10} />{!compactFilters && <span className="library-filter-text inline-flex items-center gap-1 whitespace-nowrap">Sort <ChevronDown size={10} className={sortMenuOpen ? 'rotate-180 transition-transform' : 'transition-transform'} /></span>}
            </button>
            <AnimatePresence>
              {sortMenuOpen && (
                <motion.div data-testid="sidebar-sort-options" initial={{ y: -6, scale: 0.98 }} animate={{ y: 0, scale: 1 }} exit={{ y: -6 }} transition={{ duration: 0.15 }} className="library-toolbar-popover absolute left-0 z-30 mt-1 max-h-[min(70dvh,560px)] w-52 overflow-y-auto overscroll-contain rounded-lg hairline p-1.5 shadow-2xl">
                  <div data-testid="sidebar-sort-launcher-filter" className="mb-1 border-b border-[rgb(var(--border)/0.6)] px-2 py-2">
                    <p className="mb-2 text-[9.5px] font-bold uppercase tracking-[0.16em] text-muted">Launchers</p>
                    <LauncherDropdown value={launcherFilter || 'all'} onChange={value => onSetLauncherFilter?.(value)} embedded />
                  </div>
                  <div className="px-2.5 py-1.5"><p className="text-[9.5px] font-bold uppercase tracking-[0.16em] text-muted">{showCategories ? 'Sort each category' : 'Sort all visible games'}</p></div>
                  {[
                    ['manual', 'Custom order', 'Keep your own drag order'],
                    ['alphabetical', 'Alphabetical', 'A to Z'],
                    ['added', 'Date added', 'Newest first'],
                    ['rating', 'My rating', 'Highest first'],
                    ['played', 'Most played', 'Most hours first'],
                    ['recent', 'Last played', 'Most recent first'],
                  ].map(([value, label, hint]) => <button key={value} type="button" onClick={() => { onChangeLibrarySort?.(value); setSortMenuOpen(false); }} className={`flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-left hover:bg-[rgb(var(--accent)/0.09)] ${librarySortMode === value ? 'bg-[rgb(var(--accent)/0.12)] text-ink' : 'text-muted'}`}><span><span className="block text-[11px] font-semibold">{label}</span><span className="block text-[9.5px] text-muted">{hint}</span></span>{librarySortMode === value && <Check size={13} className="shrink-0 text-[rgb(var(--accent-2))]" />}</button>)}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          <div ref={categoriesMenuRef} className="relative shrink-0">
            <button
              data-testid="sidebar-category-quick-switch"
              onClick={() => setCategoriesMenuOpen((open) => !open)}
              title="Categories — show shelves or manage your categories"
              aria-label="Categories"
              aria-expanded={categoriesMenuOpen}
              aria-controls={categoriesMenuOpen ? 'library-categories-popover' : undefined}
              className={`library-toolbar-control library-filter-control inline-flex shrink-0 items-center justify-center gap-1 rounded-md hairline h-7 text-[10px] transition-colors ${compactFilters ? 'w-7 p-0' : 'px-2'} ${categoriesMenuOpen ? 'border-[rgb(var(--accent)/0.72)] text-ink' : 'text-ink/85 hover:text-ink hover:border-[rgb(var(--accent)/0.62)]'}`}
            >
              {showCategories ? <ListTree size={compactFilters ? 14 : 10} /> : <Boxes size={compactFilters ? 14 : 10} />}
              {!compactFilters && <span className="library-filter-text inline-flex items-center gap-1 whitespace-nowrap">Categories <ChevronDown size={10} className={categoriesMenuOpen ? 'rotate-180 transition-transform' : 'transition-transform'} /></span>}
            </button>
              {categoriesMenuOpen && (
                <LibraryCategoriesPopover anchorRef={categoriesMenuRef} panelRef={categoriesPanelRef}>
                  <div className="px-2.5 py-1.5">
                    <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-muted">Library categories</p>
                  </div>
                  <button type="button" data-testid="categories-menu-add-tool" onClick={()=>{setCategoriesMenuOpen(false);onAddTool?.();}} className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs font-semibold text-ink hover:bg-[rgb(var(--accent)/0.08)]"><Wrench size={14}/>Add tool</button>
                  <button
                    data-testid="categories-menu-visibility-switch"
                    onClick={() => onToggleCategories?.(!showCategories)}
                    className="flex w-full items-center justify-between gap-3 rounded-md px-2.5 py-2 text-left hover:bg-[rgb(var(--accent)/0.08)]"
                  >
                    <span><span className="block text-xs font-semibold text-ink">Show category shelves</span><span className="block pt-0.5 text-[10.5px] leading-snug text-muted">Off shows one flat list; Private stays hidden.</span></span>
                    <span className={`inline-flex h-6 min-w-12 items-center rounded-full p-0.5 transition-colors ${showCategories ? 'justify-end bg-[rgb(var(--accent))]' : 'justify-start bg-black/35 hairline'}`} aria-label={showCategories ? 'Categories on' : 'Categories off'}>
                      <span className="grid h-5 w-5 place-items-center rounded-full bg-white text-[8px] font-black text-black shadow">{showCategories ? 'ON' : 'OFF'}</span>
                    </span>
                  </button>
                  <button
                    data-testid="categories-menu-manage"
                    onClick={() => { setCategoriesMenuOpen(false); onManageCategories?.(); }}
                    className="flex w-full flex-col items-start gap-0.5 rounded-md px-2.5 py-2 text-left hover:bg-[rgb(var(--accent-2)/0.08)]"
                  >
                    <span className="flex items-center gap-2 text-xs font-semibold text-ink"><Tag size={12} className="text-[rgb(var(--accent-2))]" />Manage categories</span>
                    <span className="text-[10.5px] leading-snug text-muted">Add, edit, or remove groups. Games are kept safely.</span>
                  </button>
                </LibraryCategoriesPopover>
              )}
          </div>
          {onAutoSort && (
            <button
              data-testid="sidebar-autosort-btn"
              onClick={onAutoSort}
              title="Smart auto-sort into 6 default categories"
              aria-label="Auto-sort games"
              className={`library-toolbar-control library-filter-control inline-flex shrink-0 items-center justify-center gap-1 rounded-md hairline h-7 text-[10px] text-ink/85 hover:text-ink hover:border-[rgb(var(--accent)/0.62)] ${compactFilters ? 'w-7 p-0' : 'px-2'}`}
            >
              <Wand2 size={compactFilters ? 14 : 10} />{!compactFilters && <span className="library-filter-text whitespace-nowrap">Auto-sort</span>}
            </button>
          )}
          {sideNavigation && <button type="button" data-testid="sidebar-select-games" onClick={selectionMode ? finishSelection : startSelection} className={cn('library-toolbar-control library-filter-control inline-flex h-7 shrink-0 items-center justify-center gap-1 rounded-md hairline text-[10px] font-semibold transition-colors', compactFilters ? 'w-7 p-0' : 'px-2', selectionMode ? 'border-[rgb(var(--accent)/0.72)] bg-[rgb(var(--accent)/0.12)] text-ink' : 'text-ink/85 hover:border-[rgb(var(--accent)/0.62)] hover:text-ink')} title={selectionMode ? 'Leave selection mode' : 'Select several games'} aria-label={selectionMode ? 'Leave selection mode' : 'Select several games'} aria-pressed={selectionMode}><CheckSquare size={14} />{!compactFilters && <span className="library-filter-text whitespace-nowrap">{selectionMode ? 'Done' : 'Select'}</span>}</button>}
        </div>
      )}

      {/* Tools mode keeps the simple label + auto-sort/new-category row */}
      {isTools && (
        <div className="flex items-center justify-between px-4 pb-2">
          <span className="text-[10px] uppercase tracking-[0.28em] text-muted">Tools</span>
        </div>
      )}

      {!isTools && selectionMode && <div className="mx-3 mb-2"><CollectionActions count={selectedIds.length} categories={collectionCategories} privateCategories={privateCollectionCategories} testid="sidebar-collection-actions" onDone={finishSelection} onFavorite={(favorite) => onBulkFavorite?.(selectedIds, favorite)} onJourneyStatus={(journeyStatus) => onBulkJourneyStatus?.(selectedIds, journeyStatus)} onAddCategory={(categoryId) => onBulkAddCategory?.(selectedIds, categoryId)} onReviewMetadata={() => onBulkReviewMetadata?.(selectedIds)} onReviewArtwork={() => onBulkReviewArtwork?.(selectedIds)} onProtect={(categoryId) => onBulkProtect?.(selectedIds, categoryId)} /></div>}
      {/* Tree — single column or two-column (categories never split between columns).
          v1.2.2 — auto-scroll while dragging a game near the top/bottom edges so
          long libraries are actually reachable during a drag operation. */}
      <div
        ref={treeScrollRef}
        className="min-w-0 flex-1 overflow-x-hidden overflow-y-auto px-2 pb-24"
        data-testid="sidebar-tree"
        onDragOverCapture={(e) => {
          const el = treeScrollRef.current;
          if (!el) return;
          const r = el.getBoundingClientRect();
          const EDGE = 60; // px within which auto-scroll kicks in
          const MAX_SPEED = 20;
          const dyTop = e.clientY - r.top;
          const dyBottom = r.bottom - e.clientY;
          if (dyTop < EDGE && dyTop >= 0) {
            const speed = Math.round(MAX_SPEED * (1 - dyTop / EDGE));
            el.scrollTop -= speed;
          } else if (dyBottom < EDGE && dyBottom >= 0) {
            const speed = Math.round(MAX_SPEED * (1 - dyBottom / EDGE));
            el.scrollTop += speed;
          }
        }}
      >
        {libraryIconMode ? (
          <LibraryIconGrid
            games={visibleIconGames}
            pinnedIds={pinnedIdsSet}
            selectedId={selectedId}
            iconSize={libraryIconSize}
            spacing={libraryIconSpacing}
            rows={libraryIconRows}
            categories={categories}
            onSelect={handleGameClick}
            onGameContext={onGameContext}
            selectionMode={selectionMode}
            selectedIds={selectedIdSet}
          />
        ) : <>
        {showCategories && !visibleIconGames.length && (query || launcherFilter !== 'all') && (
          <div role="status" data-testid="library-no-results" className="px-3 py-4 text-center text-xs text-muted">
            No visible games match. {query ? 'Try a different name or clear search.' : 'Try another launcher in Sort.'}
          </div>
        )}
        {/* Pinned strip — full-width, sits above all categories in both single & two-row modes */}
        <PinnedStrip
          games={visiblePinnedGames}
          selectedId={selectedId}
          onSelect={handleGameClick}
          onContext={onGameContext}
          selectionMode={selectionMode}
          selectedIds={selectedIdSet}
        />
        {!showCategories ? (
          <>
            <div className="pb-2" data-testid="sidebar-flat-game-list">
              <p className="px-2.5 pb-1.5 text-[9px] font-bold uppercase tracking-[0.18em] text-muted">All visible games · private stays protected</p>
              <GameBlocks games={flatGames} estimate={n => n * estimateGameRow(size, rowGap, showSubcatStrip, iconPosition)}>
              {(g, idx, entrance) => (
                <LibraryGameRow
                  key={g.id}
                  entrance={entrance}
                  g={g}
                  size={size}
                  iconPosition={iconPosition}
                  rowGap={rowGap}
                  showCategoryDot={false}
                  showSubcatStrip={showSubcatStrip}
                  isPinned={false}
                  selected={selectedIdSet.has(g.id) || (!selectionMode && selectedId === g.id)}
                  selectionMode={selectionMode}
                  indexInCat={idx}
                  sectionGames={flatGames}
                  fromCatId={null}
                  flatList
                  onClick={() => handleGameClick(g.id)}
                  onContext={(action) => onGameContext(action, g)}
                  onReorderInCat={() => {}}
                  onMoveBetween={() => {}}
                  categories={categories}
                />
              )}
              </GameBlocks>
              {!flatGames.length && !visiblePinnedGames.length && <div className="px-3 py-3 text-[11px] italic text-muted/75">No visible games match this view.</div>}
            </div>
            {lockedPrivateSections.map((s, sectionIdx) => (
              <LibrarySection
                key={s.id}
                section={s}
                sectionIdx={sectionIdx}
                collapsed={!!shelfState[s.id]}
                size={size}
                iconPosition={iconPosition}
                catTextSize={catTextSize}
                catGlow={catGlow}
                rowGap={rowGap}
                catGap={catGap}
                catTopGap={catTopGap}
                showCategoryDot={showCategoryDot}
                categoryMarkerMode={categoryMarkerMode}
                showSubcatStrip={showSubcatStrip}
                pinnedIdsSet={pinnedIdsSet}
                selectedId={selectedId}
                onSelect={handleGameClick}
                selectionMode={selectionMode}
                selectedIds={selectedIdSet}
                onContext={(action, payload) => onGameContext(action, payload.game, payload)}
                onCategoryContext={(category, anchor) => onCategoryContext(category, anchor)}
                onUnlockCategory={() => onUnlockCategory(s.category)}
                onToggleCollapsed={() => toggleShelf(s.id)}
                onMoveGameToCategory={onMoveGameToCategory}
                onReorderGameInCategory={onReorderGameInCategory}
                onReorderCategory={onReorderCategory}
                unlockedCategories={unlockedCategories}
                categories={categories}
              />
            ))}
          </>
        ) : twoRow ? (
          <TwoColumnSections sections={sections} commonProps={{
            collapsed: shelfState, size, iconPosition, catTextSize, catGlow, rowGap, catGap, catTopGap, selectedId,
            showCategoryDot, categoryMarkerMode, showSubcatStrip, pinnedIdsSet,
            onSelect: handleGameClick, onGameContext, onCategoryContext, onUnlockCategory, onToggleCollapsed: toggleShelf,
            onMoveGameToCategory, onReorderGameInCategory, onReorderCategory,
            unlockedCategories, categories, selectionMode, selectedIds: selectedIdSet,
          }} />
        ) : (
          sections.map((s, sectionIdx) => (
            <LibrarySection
              key={s.id}
              section={s}
              sectionIdx={sectionIdx}
              collapsed={!!shelfState[s.id]}
              size={size}
              iconPosition={iconPosition}
              catTextSize={catTextSize}
              catGlow={catGlow}
              rowGap={rowGap}
              catGap={catGap}
              catTopGap={catTopGap}
              showCategoryDot={showCategoryDot}
              categoryMarkerMode={categoryMarkerMode}
              showSubcatStrip={showSubcatStrip}
              pinnedIdsSet={pinnedIdsSet}
              selectedId={selectedId}
              onSelect={handleGameClick}
              selectionMode={selectionMode}
              selectedIds={selectedIdSet}
              onContext={(action, payload) => onGameContext(action, payload.game, payload)}
              onCategoryContext={(category, anchor) => onCategoryContext(category, anchor)}
              onUnlockCategory={() => onUnlockCategory(s.category)}
              onToggleCollapsed={() => toggleShelf(s.id)}
              onMoveGameToCategory={onMoveGameToCategory}
              onReorderGameInCategory={onReorderGameInCategory}
              onReorderCategory={onReorderCategory}
              unlockedCategories={unlockedCategories}
              categories={categories}
            />
          ))
        )}
        </>}
        {games.length === 0 && showCategories && !libraryIconMode && !query && launcherFilter === 'all' && (
          <div className="mt-8 px-4 text-center text-xs text-muted">
            Choose Add games to start your Library.
          </div>
        )}
      </div>
      {!isTools && <SystemHealthBar resting={gameResting} runningGameName={runningGameName} restReason={restReason} games={allGames} onStatusChange={onSystemHealthChange} openRequest={systemHealthOpenRequest} />}
    </aside>
  );
}

const RAIL_GROUP_TONES = Object.freeze({
  lounge: '237 143 209',
  browse: '112 192 242',
  tools: '230 189 121',
  personalise: '183 159 239',
  app: '134 207 203',
  exit: '238 145 159',
});

export function SideNavigationRail({ mode, libraryViewMode, onOpenHome, onOpenLibrary, onOpenWall, onOpenTools, onOpenWizard, manualResting, onToggleManualRest, onOpenThemes, onOpenMascot, onOpenVisuals, onOpenControllers, onOpenSettings, onOpenChangelog, onEnterLounge, onCheckForUpdates, onOpenFeedback, onQuit, minimalisticEnabled, onToggleMinimalistic, addonsEnabled = false, addons = [], activeAddonId, onOpenAddon, onManageAddons, onOpenModules, sidebarTweaks, onSidebarTweaksChange, tweaksOpen: controlledTweaks, setTweaksOpen: setControlledTweaks }) {
  const [expandedState, setExpanded] = React.useState(false);
  const preferences = normalizeSidebarTweaks(sidebarTweaks);
  const geometry = sidebarButtonGeometry(preferences);
  const [localTweaks, setLocalTweaks] = React.useState(false);
  const tweaksOpen = controlledTweaks ?? localTweaks;
  const setTweaksOpen = setControlledTweaks ?? setLocalTweaks;
  const expanded = sidebarIsExpanded(preferences, expandedState, tweaksOpen);
  const [openMenu, setOpenMenu] = React.useState(null);
  const labels = useSidebarHoverLabel(preferences.mode === 'icons' && !openMenu && !tweaksOpen);
  const closeMenu = React.useCallback(() => setOpenMenu(null), []);
  return <div className="relative z-50 h-full w-12 shrink-0" data-testid="side-navigation-slot" data-sidebar-preview={tweaksOpen || undefined} style={{ width: geometry.compact, '--sidebar-expanded-width': `${expanded ? geometry.expanded : geometry.compact}px` }}><nav
    data-testid="side-navigation-rail"
    data-sidebar-expanded={expanded}
    data-sidebar-frames={preferences.frames}
    aria-label="Primary navigation"
    onMouseEnter={() => setExpanded(true)}
    onMouseLeave={() => { labels.clear(); if (!openMenu) setExpanded(false); }}
    onMouseOver={labels.show}
    onMouseOut={event => { if (event.target.closest?.('button') !== event.relatedTarget?.closest?.('button')) labels.clear(); }}
    onScroll={labels.clear}
    onFocusCapture={event => { setExpanded(true); labels.show(event); }}
    onBlurCapture={(event) => { labels.clear(); if (!openMenu && !event.currentTarget.contains(event.relatedTarget)) setExpanded(false); }}
    onKeyDown={(event) => { if (event.key === 'Escape') setExpanded(false); }}
    className="absolute inset-y-0 left-0 z-50 flex flex-col overflow-x-hidden overflow-y-auto border-r border-[rgb(var(--border)/0.8)] bg-[rgb(var(--surface)/0.97)] px-1 py-2 shadow-[8px_0_24px_-20px_rgba(0,0,0,.95)] backdrop-blur-xl transition-[width,box-shadow] duration-200 ease-out motion-reduce:transition-none"
    style={{ width: expanded ? geometry.expanded : geometry.compact, padding: `${8 * geometry.scale}px ${4 * geometry.scale}px`, '--sidebar-button-scale': geometry.scale, '--sidebar-spacing': `${preferences.spacing}px`, '--sidebar-icon-size': `${preferences.iconSize * geometry.scale}px`, '--sidebar-saturation': preferences.saturation / 100 }}
  >
    <SidebarButtonOrder order={preferences.order} colors={preferences.colors}>
    <RailSectionHeader label="Lounge" tone={RAIL_GROUP_TONES.lounge} expanded={expanded} testid="side-navigation-lounge-header" />
    <RailNavigationButton icon={<Tv2 size={21} />} label="Lounge" hint="Couch mode" tone={RAIL_GROUP_TONES.lounge} expanded={expanded} onClick={onEnterLounge} testid="sidebar-rail-lounge-btn" />
    <div data-testid="sidebar-add-games-area" className="my-2 border-y border-[rgb(var(--border)/0.55)] py-2">
      <RailNavigationButton icon={<Plus size={23} />} label="Add games" hint="Wizard" tone={RAIL_GROUP_TONES.tools} expanded={expanded} prominent onClick={onOpenWizard} testid="sidebar-rail-wizard-btn" />
    </div>
    <RailSectionHeader label="Browse" tone={RAIL_GROUP_TONES.browse} expanded={expanded} testid="side-navigation-lounge-divider" />
    <RailNavigationButton icon={<Home size={21} />} label="Home" hint="Your dashboard" tone={RAIL_GROUP_TONES.browse} expanded={expanded} active={mode === 'home'} onClick={onOpenHome} testid="tab-home" />
    <RailNavigationButton icon={<LibIcon size={21} />} label="Library" hint="Browse games" tone={RAIL_GROUP_TONES.browse} expanded={expanded} active={mode === 'library' && libraryViewMode !== 'wall'} onClick={onOpenLibrary} testid="tab-library" />
    <RailNavigationButton icon={<Columns size={21} />} label="Wall" hint="Cover view" tone={RAIL_GROUP_TONES.browse} expanded={expanded} active={mode === 'library' && libraryViewMode === 'wall'} onClick={onOpenWall} testid="tab-cover-wall" />
    {addonsEnabled && addons.length > 0 && <>
      <RailSectionHeader label="Addons" tone={RAIL_GROUP_TONES.personalise} expanded={expanded} testid="side-navigation-addons-header" />
      {addons.map(addon => <RailNavigationButton key={addon.id} icon={<Boxes size={21} />} label={addon.name} hint="Custom page" tone={RAIL_GROUP_TONES.personalise} expanded={expanded} active={activeAddonId === addon.id} onClick={() => onOpenAddon(addon.id)} testid={`addon-${addon.id}`} />)}
    </>}
    <RailSectionHeader label="Actions" tone={RAIL_GROUP_TONES.tools} expanded={expanded} testid="side-navigation-primary-divider" />
    <RailSectionHeader label="Personalise" tone={RAIL_GROUP_TONES.personalise} expanded={expanded} testid="side-navigation-personalise-divider" />
    <RailNavigationButton icon={<Boxes size={21} />} label="Modules" hint="Built-in and imported" tone={RAIL_GROUP_TONES.personalise} expanded={expanded} onClick={onOpenModules} testid="sidebar-rail-modules-btn" />
    <RailActionFlyout icon={<Palette size={21} />} label="Visuals" tone={RAIL_GROUP_TONES.personalise} expanded={expanded} testid="sidebar-rail-visuals-menu-btn" open={openMenu === 'visuals'} onToggle={() => setOpenMenu(value => value === 'visuals' ? null : 'visuals')} onClose={closeMenu} items={[
      { label: 'Theme', icon: <Palette size={16} />, action: onOpenThemes, testid: 'sidebar-rail-themes-btn' },
      { label: 'Library tweaks', icon: <SlidersHorizontal size={16} />, action: onOpenVisuals, testid: 'sidebar-rail-visuals-btn' },
      { label: 'Sidebar tweaks', icon: <SlidersHorizontal size={16} />, action: () => setTweaksOpen(true), testid: 'sidebar-rail-sidebar-tweaks-btn' },
    ]} />
    <RailSectionHeader label="NEO-LIB" tone={RAIL_GROUP_TONES.app} expanded={expanded} testid="side-navigation-app-divider" />
    <RailActionFlyout icon={<Settings2 size={21} />} label="Settings" tone={RAIL_GROUP_TONES.app} expanded={expanded} testid="sidebar-rail-settings-menu-btn" open={openMenu === 'settings'} onToggle={() => setOpenMenu(value => value === 'settings' ? null : 'settings')} onClose={closeMenu} items={[
      { label: 'Settings', icon: <Settings2 size={16} />, action: onOpenSettings, testid: 'sidebar-rail-settings-btn' },
      { label: 'Manage Addons', icon: <Boxes size={16} />, action: onManageAddons, testid: 'sidebar-rail-manage-addons-btn' },
      { label: 'Help', icon: <Lightbulb size={16} />, action: onOpenFeedback, testid: 'sidebar-rail-feedback-btn' },
      { label: 'Updates', icon: <RefreshCw size={16} />, action: onCheckForUpdates, testid: 'sidebar-rail-updates-btn' },
      { label: 'Mascot', icon: <UserRound size={16} />, action: onOpenMascot, testid: 'sidebar-rail-mascot-btn' },
      { label: 'Controllers', icon: <Gamepad2 size={16} />, action: onOpenControllers, testid: 'sidebar-rail-controllers-btn' },
    ]} />
    <RailNavigationButton icon={<Sparkles size={21} />} label="Patch notes" hint="What changed" tone={RAIL_GROUP_TONES.app} expanded={expanded} onClick={onOpenChangelog} testid="sidebar-rail-changelog-btn" />
    <RailSectionHeader label="Exit" tone={RAIL_GROUP_TONES.exit} expanded={expanded} testid="side-navigation-exit-divider" />
    <RailNavigationButton icon={manualResting ? <Sun size={21} /> : <Moon size={21} />} label={manualResting ? 'Wake up' : 'Rest Zzz'} hint={manualResting ? 'Resume activity' : 'Pause background'} tone={RAIL_GROUP_TONES.tools} expanded={expanded} active={manualResting} onClick={onToggleManualRest} testid="sidebar-rail-rest-toggle" />
    <RailNavigationButton icon={<Power size={21} />} label="Quit" hint="Close NEO-LIB" tone={RAIL_GROUP_TONES.exit} expanded={expanded} onClick={onQuit} testid="sidebar-rail-quit-btn" />
    </SidebarButtonOrder>
  </nav>{labels.tooltip}<SidebarTweaks open={tweaksOpen} onClose={() => setTweaksOpen(false)} value={preferences} onChange={onSidebarTweaksChange} addons={addonsEnabled ? addons : []} /></div>;
}

function RailSectionHeader({ label, tone, expanded, testid }) {
  return <h2 data-testid={testid} className="neo-rail-section" style={{ '--rail-color': tone }}>
    <span className="neo-rail-section__rule" aria-hidden="true" />
    <span className={`neo-rail-section__label ${expanded ? 'opacity-100' : 'opacity-0'}`}>{label}</span>
  </h2>;
}

function RailNavigationButton({ icon, label, hint, tone, expanded, active, onClick, testid, prominent = false }) {
  return <button
    type="button"
    data-testid={testid}
    title={expanded ? undefined : label}
    aria-label={label}
    aria-pressed={active}
    data-sidebar-hint={hint}
    onClick={onClick}
    style={{ '--rail-color': tone }}
    className={`neo-rail-button ${prominent ? 'neo-rail-button--primary h-12' : 'h-10'} mb-1 flex w-full shrink-0 items-center overflow-hidden rounded-lg border text-left ${expanded ? 'justify-start gap-2.5 px-2' : 'justify-center gap-0 px-0'}`}
  >
    <span className="neo-rail-button__icon grid h-6 w-6 shrink-0 place-items-center">{icon}</span>
    <span className={`min-w-0 overflow-hidden whitespace-nowrap transition-all ${expanded ? 'max-w-[104px] translate-x-0 opacity-100' : 'max-w-0 -translate-x-1 opacity-0'}`}>
      <span className="block truncate text-[10px] font-bold uppercase leading-[13px] tracking-[0.14em]">{label}</span>
      <span aria-hidden="true" className="block truncate text-[9px] leading-[11px] text-muted">{hint}</span>
    </span>
  </button>;
}
