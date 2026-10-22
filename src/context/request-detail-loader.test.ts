import { describe, expect, it } from 'vitest';
import { streamTaskGraphRuntime } from './request-detail-loader';

function deferred<T>() {
  let resolve: (value: T) => void = () => undefined;
  const promise = new Promise<T>((complete) => { resolve = complete; });
  return { promise, resolve };
}

describe('streamTaskGraphRuntime', () => {
  it('publishes execution as soon as it resolves without waiting for graph supplements', async () => {
    const graph = deferred<{ id: string }>();
    const executions = deferred<Array<{ nodeRef: string }>>();
    const supplements = deferred<void>();
    const published: string[] = [];

    const runtime = streamTaskGraphRuntime({
      graph: graph.promise,
      executions: executions.promise,
      onGraph: () => published.push('graph'),
      onExecutions: () => published.push('executions'),
      loadSupplementary: async () => {
        published.push('supplementary-started');
        await supplements.promise;
      },
    });

    executions.resolve([{ nodeRef: 'n_TASK' }]);
    await Promise.resolve();
    expect(published).toEqual(['executions']);

    graph.resolve({ id: 'request-1' });
    await runtime.core;
    expect(published).toEqual(['executions', 'graph', 'supplementary-started']);

    supplements.resolve();
    await runtime.supplementary;
  });
});
