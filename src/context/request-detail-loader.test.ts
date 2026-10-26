import { describe, expect, it } from 'vitest';
import { streamTaskGraphRuntime } from './request-detail-loader';

function deferred<T>() {
  let resolve: (value: T) => void = () => undefined;
  const promise = new Promise<T>((complete) => { resolve = complete; });
  return { promise, resolve };
}

function flush() {
  return new Promise((resolve) => { setTimeout(resolve, 0); });
}

describe('streamTaskGraphRuntime', () => {
  it('starts supplements from executions without waiting for the graph', async () => {
    const graph = deferred<{ id: string }>();
    const executions = deferred<Array<{ nodeRef: string }>>();
    const published: string[] = [];

    const runtime = streamTaskGraphRuntime({
      graph: graph.promise,
      executions: executions.promise,
      onGraph: () => published.push('graph'),
      onExecutions: () => published.push('executions'),
      loadSupplementary: async (resolved) => {
        published.push(`supplementary:${resolved.map((item) => item.nodeRef).join(',')}`);
      },
    });

    executions.resolve([{ nodeRef: 'n_TASK' }]);
    await flush();
    expect(published).toEqual(['executions', 'supplementary:n_TASK']);

    graph.resolve({ id: 'request-1' });
    await runtime.supplementary;
    expect(published).toEqual(['executions', 'supplementary:n_TASK', 'graph']);
  });

  it('does not resolve supplementary until the graph settles too', async () => {
    const graph = deferred<{ id: string }>();
    const executions = deferred<Array<{ nodeRef: string }>>();
    let supplementaryDone = false;

    const runtime = streamTaskGraphRuntime({
      graph: graph.promise,
      executions: executions.promise,
      onGraph: () => undefined,
      onExecutions: () => undefined,
      loadSupplementary: async () => undefined,
    });
    void runtime.supplementary.then(() => { supplementaryDone = true; });

    executions.resolve([{ nodeRef: 'n_TASK' }]);
    await flush();
    expect(supplementaryDone).toBe(false);

    graph.resolve({ id: 'request-1' });
    await runtime.supplementary;
    expect(supplementaryDone).toBe(true);
  });
});
