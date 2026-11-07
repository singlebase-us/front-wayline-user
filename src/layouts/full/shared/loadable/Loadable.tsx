// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore

import { Suspense, ComponentType, FC } from 'react';
import { PageSkeleton } from '@/components/wayline/skeletons';

// ===========================|| LOADABLE - LAZY LOADING ||=========================== //

const Loadable =
  <P extends object>(Component: ComponentType<P>): FC<P> =>
  (props: P) =>
    (
      <Suspense fallback={<PageSkeleton />}>
        <Component {...props} />
      </Suspense>
    );

export default Loadable;
