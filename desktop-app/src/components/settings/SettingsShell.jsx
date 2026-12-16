import React from 'react';
import { ArrowUpRight, ChevronRight, Search, SearchX, X } from 'lucide-react';
import Modal from '../Modal';
import './settings.css';

// The same sections drive both navigation and search. Index only static labels
// and aliases, never saved values, API keys, private categories or user text.
export function SettingsPage({ children }) {
  return children;
}

export function SettingsLink({ icon: Icon, label, hint, onClick }) {
  return <button className="prefs-link prefs-row" type="button" onClick={onClick}>
    <Icon size={19} aria-hidden />
    <span><span className="prefs-label">{label}</span><span>{hint}</span></span>
    <ArrowUpRight size={17} aria-hidden />
  </button>;
}

function matches(pages, query) {
  const normalise = text => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const phrase = normalise(query);
  if (!phrase) return [];
  const words = phrase.split(' ');
  return pages.flatMap(page => React.Children.toArray(page.children).flatMap(section => {
    const { title, keywords = '', children } = section.props;
    const labels = React.Children.toArray(children).map(child => child.props?.label).join(' ');
    const fields = [title, labels, keywords, page.title].map(normalise);
    const index = fields.join(' ');
    if (!words.every(word => index.includes(word))) return [];
    const first = fields.findIndex(field => field.includes(phrase));
    const rank = fields[3] === phrase ? 0 : first < 0 ? 5 : first + 1;
    return [{ page, title, rank }];
  })).sort((a, b) => a.rank - b.rank);
}

function AccentLines() {
  return <svg className="prefs-lines" aria-hidden viewBox="0 0 320 96" preserveAspectRatio="none">
    <defs>
      <linearGradient id="prefs-horizon">
        <stop stopColor="rgb(var(--accent-2))" stopOpacity="0" />
        <stop offset="40%" stopColor="rgb(var(--accent-2))" />
        <stop offset="85%" stopColor="rgb(var(--accent))" />
      </linearGradient>
    </defs>
    <g fill="none" stroke="url(#prefs-horizon)" strokeWidth="1">
      {Array.from({length: 14}, (_, i) => <path key={i} d={`M0 ${53+i*3} C92 ${138-i*6} 118 ${-55+i*11} 205 ${49+i*2} S296 ${4+i*5} 335 ${16+i*3}`} />)}
    </g>
  </svg>;
}

export default function SettingsShell({ open, initialPage = 'general', onClose, version, onNavigate, children }) {
  const pages = React.Children.toArray(children).map(page => page.props);
  const [selection, setSelection] = React.useState(null);
  const [search, setSearch] = React.useState('');
  const [visited, setVisited] = React.useState(() => []);
  const searchRef = React.useRef(null);
  const contentRef = React.useRef(null);
  const active = pages.find(page => page.id === (selection?.id ?? initialPage)) || pages[0];
  const query = open ? search.trim() : '';
  const results = query ? matches(pages, query) : [];

  React.useEffect(() => {
    if (!open) {
      setSearch('');
      setSelection(null);
      setVisited(previous => previous.length ? [] : previous);
      return;
    }
    const find = event => {
      if (event.defaultPrevented) return;
      if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 'f') return;
      const dialogs = document.querySelectorAll('[data-controller-surface="modal"]');
      if (!dialogs[dialogs.length - 1]?.contains(searchRef.current)) return;
      event.preventDefault();
      searchRef.current.select();
    };
    document.addEventListener('keydown', find);
    return () => document.removeEventListener('keydown', find);
  }, [open]);

  React.useLayoutEffect(() => {
    if (!open || !contentRef.current) return;
    const pane = contentRef.current;
    pane.scrollTop = 0;
    if (!query) {
      pane.parentElement.querySelector('[aria-current="page"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
    if (!query && selection?.section) {
      const target = [...pane.querySelectorAll('.prefs-page:not([hidden]) .prefs-section')]
        .find(element => element.getAttribute('aria-label') === selection.section);
      target?.focus({ preventScroll: true });
      target?.scrollIntoView({ block: 'nearest' });
    }
  }, [open, selection, query]);

  function select(id, section) {
    // Preserve unsaved credentials and package permission reviews across visits.
    if (active.keep && !visited.includes(active.id)) setVisited([...visited, active.id]);
    onNavigate?.();
    setSelection({ id, section });
    setSearch('');
  }
  function clearSearch() {
    setSearch('');
    searchRef.current.focus();
  }

  const searchField = <div className="prefs-search" onClick={() => searchRef.current.focus()} onPointerDown={event => event.stopPropagation()} title="Search settings (Ctrl+F)">
    <Search size={16} aria-hidden />
    <input ref={searchRef} data-testid="settings-search" type="text" placeholder="Search settings"
      aria-label="Search settings" value={search} autoComplete="off" spellCheck={false}
      onChange={event => {
        if (!search) onNavigate?.();
        setSearch(event.target.value);
      }}
      onKeyDown={event => {
        if (event.key === 'Escape' && search) {
          event.stopPropagation();
          clearSearch();
        }
        if (event.key === 'Enter' && results[0] && !event.nativeEvent.isComposing) {
          event.preventDefault();
          select(results[0].page.id, results[0].title);
        }
      }} />
    {search ? <button type="button" aria-label="Clear search" onClick={clearSearch}><X size={15} /></button> : <kbd>Ctrl F</kbd>}
  </div>;

  return <Modal open={open} onClose={onClose} title="Settings" testid="settings-modal"
    panelClass="prefs-dialog" headerTools={searchField}>
    {open && <div className="prefs-layout">
      <nav className="prefs-nav" aria-label="Settings categories">
        {pages.map(({id, title, group, icon: Icon}) => <React.Fragment key={id}>
          {group && <div className="prefs-group">{group}</div>}
          <button type="button" data-testid={'settings-nav-' + id} aria-current={!query && active.id === id ? 'page' : undefined}
            onClick={() => select(id)}>
            <Icon size={17} aria-hidden /><span>{title}</span>
            {!query && active.id === id && <ChevronRight size={15} aria-hidden />}
          </button>
        </React.Fragment>)}
      </nav>
      <div className="prefs-content" ref={contentRef}>
        <header className="prefs-heading">
          <AccentLines />
          <h3 aria-live="polite">{query ? 'Search results' : active.title}</h3>
          <p>{query ? results.length + (results.length === 1 ? ' section found' : ' sections found') : active.summary}</p>
        </header>
        {query && <div className="prefs-results" data-testid="settings-results">
          {results.map(({page, title}) => <button type="button" key={page.id + title}
            onClick={() => select(page.id, title)}>
            <page.icon size={18} aria-hidden /><span>{title}</span><small>{page.title}</small><ChevronRight size={15} aria-hidden />
          </button>)}
          {!results.length && <div className="prefs-empty">
            <SearchX size={28} /><strong>No matching settings</strong>
            <p>Try a shorter name, like “tray” or “artwork”.</p>
            <button type="button" className="prefs-action" onClick={clearSearch}>Clear search</button>
          </div>}
        </div>}
        {pages.map(page => (page === active || visited.includes(page.id)) &&
          <div key={page.id} className="prefs-page" data-testid={'settings-page-' + page.id}
            hidden={Boolean(query) || page !== active}>{page.children}</div>)}
      </div>
      <footer className="prefs-footer">
        <span>NEO-LIB <span>v{version}</span></span>
        <button type="button" data-testid="settings-done-btn" onClick={onClose}>Done</button>
      </footer>
    </div>}
  </Modal>;
}
