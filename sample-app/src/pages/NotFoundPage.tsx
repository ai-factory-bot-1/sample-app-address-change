import { EmptyState } from '../components/PageState.tsx';
import { Link } from '../router.tsx';

export function NotFoundPage() {
  return (
    <div className="page page-narrow">
      <h1 className="h1">This page does not exist</h1>
      <EmptyState
        icon="compass"
        title="Check the link"
        action={
          <Link to="/clients" className="btn btn-secondary">
            Go to Clients
          </Link>
        }
      >
        The link may be out of date, or the record may have been removed.
      </EmptyState>
    </div>
  );
}
