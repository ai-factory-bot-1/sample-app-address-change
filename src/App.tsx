import { useEffect, useState } from 'react';
import { Shell } from './components/Shell.tsx';
import { ToastProvider } from './components/Toast.tsx';
import { ApplicationPage } from './pages/ApplicationPage.tsx';
import { ApplicationsPage } from './pages/ApplicationsPage.tsx';
import { ClientPage } from './pages/ClientPage.tsx';
import { ClientsPage } from './pages/ClientsPage.tsx';
import { NewApplicationPage } from './pages/NewApplicationPage.tsx';
import { NotFoundPage } from './pages/NotFoundPage.tsx';
import { usePath } from './router.tsx';
import { ActorProvider } from './session.tsx';

/** Picks the page for the current URL. */
function Page({ path }: { path: string }) {
  if (path === '/' || path === '/clients') return <ClientsPage />;
  if (path === '/applications') return <ApplicationsPage />;
  if (path === '/applications/new') return <NewApplicationPage />;
  const client = /^\/clients\/([\w-]+)$/.exec(path);
  if (client) return <ClientPage clientId={client[1]!} />;
  const application = /^\/applications\/([\w-]+)$/.exec(path);
  if (application) return <ApplicationPage applicationId={application[1]!} />;
  return <NotFoundPage />;
}

/** The browser tab title for the current URL. */
function titleFor(path: string): string {
  const product = 'Advisor Workstation';
  if (path === '/' || path.startsWith('/clients')) return `Clients · ${product}`;
  if (path.startsWith('/applications')) return `Account opening · ${product}`;
  return product;
}

export function App() {
  const path = usePath();
  useEffect(() => {
    document.title = titleFor(path);
  }, [path]);

  // Pages rise in when you move between them. The first page of a visit just appears.
  const [firstPath] = useState(path);
  const [moved, setMoved] = useState(false);
  if (!moved && path !== firstPath) setMoved(true);

  return (
    <ActorProvider>
      <ToastProvider>
        <Shell path={path} animated={moved}>
          <Page key={path} path={path} />
        </Shell>
      </ToastProvider>
    </ActorProvider>
  );
}
