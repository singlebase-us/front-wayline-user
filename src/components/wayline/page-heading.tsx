import type { ReactNode } from 'react';

export function PageHeading({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="wl-page-heading">
      <div><h1>{title}</h1>{description && <p>{description}</p>}</div>
      {action && <div className="wl-page-heading__action">{action}</div>}
    </div>
  );
}

