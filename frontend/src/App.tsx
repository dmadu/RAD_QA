import { BrowserRouter } from 'react-router-dom';
import { AppAuthProvider } from './auth/AppAuthProvider';
import { AppRoutes } from './AppRoutes';

export default function App() {
  return (
    <AppAuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AppAuthProvider>
  );
}
