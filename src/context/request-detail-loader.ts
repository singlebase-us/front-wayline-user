export function streamTaskGraphRuntime<Graph, Executions>({
  graph,
  executions,
  onGraph,
  onExecutions,
  loadSupplementary,
}: {
  graph: Promise<Graph>;
  executions: Promise<Executions>;
  onGraph: (graph: Graph) => void;
  onExecutions: (executions: Executions) => void;
  loadSupplementary: (executions: Executions) => Promise<void>;
}): {
  core: Promise<{ graph: Graph; executions: Executions }>;
  supplementary: Promise<void>;
} {
  const publishedGraph = graph.then((value) => {
    onGraph(value);
    return value;
  });
  const publishedExecutions = executions.then((value) => {
    onExecutions(value);
    return value;
  });
  const core = Promise.all([publishedGraph, publishedExecutions]).then(([resolvedGraph, resolvedExecutions]) => ({
    graph: resolvedGraph,
    executions: resolvedExecutions,
  }));
  // 补充数据只用到执行态，因此不必等任务图返回，早一个往返就能发出去。
  const executionSupplement = publishedExecutions.then(loadSupplementary);
  const supplementary = Promise.all([core, executionSupplement]).then(() => undefined);
  return { core, supplementary };
}
