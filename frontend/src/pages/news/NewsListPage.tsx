import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { listNews, type NewsItem } from '../../api/news';
import { formatPublishedDate } from '../../utils/formatPublishedDate';
import styles from './News.module.css';

type State =
  | { status: 'loading' }
  | { status: 'loaded'; items: NewsItem[] }
  | { status: 'error' };

function toTime(iso: string): number {
  const t = Date.parse(iso);
  return Number.isNaN(t) ? 0 : t;
}

export function NewsListPage() {
  const [state, setState] = useState<State>({ status: 'loading' });

  useEffect(() => {
    let active = true;
    listNews()
      .then((items) => {
        if (active) setState({ status: 'loaded', items });
      })
      .catch(() => {
        if (active) setState({ status: 'error' });
      });
    return () => {
      active = false;
    };
  }, []);

  const sorted = useMemo(() => {
    if (state.status !== 'loaded') return [];
    return [...state.items].sort((a, b) => toTime(b.published_date) - toTime(a.published_date));
  }, [state]);

  return (
    <section className={styles.page} aria-labelledby="news-heading">
      <h1 id="news-heading">News</h1>
      {state.status === 'loading' && (
        <p role="status" aria-live="polite">
          Loading news…
        </p>
      )}
      {state.status === 'error' && (
        <p role="alert" className={styles.error}>
          Sorry, news could not be loaded. Please try again later.
        </p>
      )}
      {state.status === 'loaded' && sorted.length === 0 && (
        <p role="status">No news items are available yet.</p>
      )}
      {state.status === 'loaded' && sorted.length > 0 && (
        <ul className={styles.list} aria-label="News items">
          {sorted.map((item) => (
            <li key={item.id} className={styles.item}>
              <Link to={`/news/${item.id}`}>{item.title}</Link>
              <time className={styles.date} dateTime={item.published_date}>
                {formatPublishedDate(item.published_date)}
              </time>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default NewsListPage;
