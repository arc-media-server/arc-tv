import { useEffect, useRef, useState } from 'react';
import { api, enc, type GenreMatch, type SearchResults } from '../api';
import { cardFor, MediaCard, PersonCard, Shelf } from '../components/Cards';
import { Scroller } from '../components/Scroller';
import { SpotInput } from '../components/spot';
import { Icon } from '../components/Icon';
import { t } from '../i18n';
import { useNav } from '../lib/nav';
import { START } from './Home';
import { collectionCard } from './Library';
import { Focusable } from '../components/spot';

// Search with the remote's keyboard, with results as typing pauses.
let lastQuery = '';

export function SearchContent({ onReady, onGenre }: { onReady: () => void; onGenre: (g: GenreMatch) => void }) {
  const nav = useNav();
  const [text, setText] = useState(lastQuery);
  const [results, setResults] = useState<SearchResults | null>(null);
  const [error, setError] = useState('');
  const asked = useRef(0);

  useEffect(() => { onReady(); }, [onReady]);

  useEffect(() => {
    lastQuery = text;
    const q = text.trim();
    const n = ++asked.current;
    if (!q) {
      setResults(null);
      setError('');
      return;
    }
    const timer = window.setTimeout(() => {
      api<SearchResults>(`/search?q=${enc(q)}`).then(
        (r) => { if (n === asked.current) { setResults(r); setError(''); } },
        () => { if (n === asked.current) setError(t('search.failed')); },
      );
    }, 300);
    return () => window.clearTimeout(timer);
  }, [text]);

  const movies = { key: 'movies', title: t('search.movies'), items: results?.movies ?? [] };
  const shows = { key: 'shows', title: t('search.shows'), items: results?.shows ?? [] };
  const titles = (results?.top_title_kind === 'series' ? [shows, movies] : [movies, shows])
    .filter((group) => group.items.length > 0);
  const people = results?.people ?? [];
  const episodes = results?.episodes ?? [];
  const collections = results?.collections ?? [];
  const genres = results?.genres ?? [];
  const nothing = results && !titles.length && !people.length && !episodes.length && !collections.length && !genres.length;

  return (
    <div className="search">
      <div className="search-head" style={{ paddingLeft: START }}>
        <div className="search-field">
          <SpotInput
            className="search-input"
            data-default
            data-scrollable
            value={text}
            placeholder={t('search.placeholder')}
            onChange={(e) => setText(e.target.value)}
          />
          <Icon name="search" size={36} />
        </div>
      </div>
      {!text.trim() && (
        <div className="search-empty">
          <Icon name="search" size={96} />
          <p>{t('search.hint')}</p>
        </div>
      )}
      {error && <p className="error page-note">{error}</p>}
      {nothing && <p className="muted page-note">{t('search.empty', { q: text.trim() })}</p>}
      {results && !nothing && (
        <Scroller className="search-body" pad={20}>
          {titles.map((group) => (
            <Shelf key={group.key} title={group.title} start={START}>
              {group.items.map((it) => <MediaCard key={it.id} card={cardFor(it)} look="poster" onClick={() => nav.open(it)} />)}
            </Shelf>
          ))}
          {people.length > 0 && (
            <Shelf title={t('search.people')} start={START}>
              {people.map((p) => <PersonCard key={p.id} name={p.name} image={p.image} sub={p.known_for} onClick={() => nav.person(p.id)} />)}
            </Shelf>
          )}
          {collections.length > 0 && (
            <Shelf title={t('search.collections')} start={START}>
              {collections.map((c) => <MediaCard key={c.id} card={collectionCard(c)} look="poster" onClick={() => nav.collection(c.id)} />)}
            </Shelf>
          )}
          {episodes.length > 0 && (
            <Shelf title={t('search.episodes')} start={START}>
              {episodes.map((it) => <MediaCard key={it.id} card={cardFor(it)} look="thumb" onClick={() => nav.open(it)} />)}
            </Shelf>
          )}
          {/* As the web: a genre opens its library's titles filtered to it. */}
          {genres.length > 0 && (
            <Shelf title={t('search.genres')} start={START}>
              {genres.map((g) => (
                <Focusable key={`${g.library_id}:${g.name}`} className="genre-pill" onClick={() => onGenre(g)}>
                  <span className="genre-name">{g.name}</span>
                  <span className="genre-where">{[g.library_name, g.count].filter((x) => x !== undefined && x !== '').join(' · ')}</span>
                </Focusable>
              ))}
            </Shelf>
          )}
        </Scroller>
      )}
    </div>
  );
}
