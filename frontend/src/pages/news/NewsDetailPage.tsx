import { useParams } from 'react-router-dom';

export function NewsDetailPage(): JSX.Element {
  const { id } = useParams<{ id: string }>();

  return (
    <section aria-labelledby="news-detail-heading" data-news-id={id}>
      <h1 id="news-detail-heading">News item</h1>
    </section>
  );
}

export default NewsDetailPage;
