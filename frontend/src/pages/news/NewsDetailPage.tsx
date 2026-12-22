import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getNews, type NewsItem } from '../../api/news';
import { ApiError } from '../../api/client';
import { useBreadcrumbLabel } from '../../components/breadcrumb/useBreadcrumbLabel';
import { formatPublishedDate } from '../../utils/formatPublishedDate';
import styles from './News.module.css';

type State =
  | { status: 'loading' }
  | { status: 'loaded'; item: NewsItem }
  | { status: 'not-found' }
  | { status: 'error' };

function isNotFound(err: unknown): boolean {
  return err instanceof ApiError && (err.status === 404 || err.code === 'NOT_FOUND');
}

export function NewsDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [state, setState] = useState<State>({ status: 'loading' });

  useBreadcrumbLabel(state.status === 'loaded' ? state.item.title : undefined);

  useEffect(() => {
    let active = true;
    setState({ status: 'loading' });
    if (!id) {
      setState({ status: 'not-found' });
      return () => {
        active = false;
      };
    }
    getNews(id)
      .then((item) => {
        if (active) setState({ status: 'loaded', item });
      })
      .catch((err: unknown) => {
        if (!active) return;
        setState(isNotFound(err) ? { status: 'not-found' } : { status: 'error' });
      });
    return () => {
      active = false;
    };
  }, [id]);

  if (state.status === 'loading') {
    return (
      <section className={styles.page}>
        <p role="status" aria-live="polite">
          Loading news item…
        </p>
      </section>
    );
  }

  if (state.status === 'not-found') {
    return (
      <section className={styles.page} role="alert" aria-labelledby="news-not-found-heading">
        <h1 id="news-not-found-heading">News item not found</h1>
        <p>The news item you are looking for does not exist or has been removed.</p>
        <p>
          <Link to="/news">Back to News</Link>
        </p>
      </section>
    );
  }

  if (state.status === 'error') {
    return (
      <section className={styles.page}>
        <p role="alert" className={styles.error}>
          Sorry, this news item could not be loaded. Please try again later.
        </p>
        <p>
          <Link to="/news">Back to News</Link>
        </p>
      </section>
    );
  }

  const { item } = state;
  return (
    <article className={styles.page} aria-labelledby="news-detail-heading">
      <h1 id="news-detail-heading">{item.title}</h1>
      <time className={styles.date} dateTime={item.published_date}>
        {formatPublishedDate(item.published_date)}
      </time>
      <p className={styles.description} data-testid="news-description">
        {item.description}
      </p>
      <p>
        <Link to="/news">Back to News</Link>
      </p>
    </article>
  );
}

export default NewsDetailPage;
