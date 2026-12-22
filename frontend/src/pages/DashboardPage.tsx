import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getDashboard, type DashboardResponse } from '../api/dashboard';
import Loading from '../components/Loading';
import ErrorMessage from '../components/ErrorMessage';
import styles from './DashboardPage.module.css';

type State =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'success'; data: DashboardResponse };

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return date.toLocaleDateString('en-AU', { day: 'numeric', month: 'long', year: 'numeric' });
}

export default function DashboardPage(): JSX.Element {
  const [state, setState] = useState<State>({ status: 'loading' });

  useEffect(() => {
    let active = true;
    getDashboard()
      .then((data) => {
        if (active) setState({ status: 'success', data });
      })
      .catch((err: unknown) => {
        if (active) {
          const message = err instanceof Error ? err.message : 'Unable to load the dashboard.';
          setState({ status: 'error', message });
        }
      });
    return () => {
      active = false;
    };
  }, []);

  if (state.status === 'loading') {
    return <Loading />;
  }

  if (state.status === 'error') {
    return <ErrorMessage message={state.message} />;
  }

  const { user, news, tools } = state.data;

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>Welcome, {user.name}</h1>

      <section className={styles.section} aria-labelledby="dashboard-news-heading">
        <h2 id="dashboard-news-heading" className={styles.sectionTitle}>
          Latest news
        </h2>
        {news.length === 0 ? (
          <p className={styles.empty}>No news yet.</p>
        ) : (
          <ul className={styles.list}>
            {news.map((item) => (
              <li key={item.id} className={styles.newsItem}>
                <Link to={`/news/${item.id}`} className={styles.link}>
                  {item.title}
                </Link>
                <time className={styles.meta} dateTime={item.published_date}>
                  {formatDate(item.published_date)}
                </time>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className={styles.section} aria-labelledby="dashboard-tools-heading">
        <h2 id="dashboard-tools-heading" className={styles.sectionTitle}>
          Tools
        </h2>
        {tools.length === 0 ? (
          <p className={styles.empty}>No tools available.</p>
        ) : (
          <ul className={styles.toolList}>
            {tools.map((tool) => (
              <li key={tool.id}>
                <a
                  href={tool.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.toolLink}
                >
                  <img src={tool.icon} alt={tool.name} className={styles.toolIcon} width={32} height={32} />
                  <span aria-hidden="true">{tool.name}</span>
                  <span className={styles.visuallyHidden}> (opens in a new tab)</span>
                </a>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
