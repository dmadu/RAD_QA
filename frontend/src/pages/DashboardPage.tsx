import { useCurrentUser } from '../auth/useCurrentUser';

export function DashboardPage(): JSX.Element {
  const { user } = useCurrentUser();
  const name: string | undefined =
    user && typeof user.name === 'string' && user.name.trim().length > 0 ? user.name : undefined;

  return (
    <section aria-labelledby="dashboard-heading">
      <h1 id="dashboard-heading">Dashboard</h1>
      <p>{name !== undefined ? `Welcome, ${name}` : 'Welcome'}</p>
    </section>
  );
}

export default DashboardPage;
