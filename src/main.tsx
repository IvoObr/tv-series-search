import { createRoot } from 'react-dom/client';
import { createBrowserRouter } from 'react-router';
import { App } from './App';
import './index.css';
import { createQueryClient } from './queryClient';
import { routes } from './routes';

const container = document.getElementById('root');
if (!container) {
  throw new Error('No #root element to mount the application into.');
}

createRoot(container).render(
  <App router={createBrowserRouter(routes)} queryClient={createQueryClient()} />,
);
