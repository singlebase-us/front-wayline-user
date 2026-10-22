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
  loadSupplementary: (runtime: { graph: Graph; executions: Executions }) => Promise<void>;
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
  return {
    core,
    supplementary: core.then(loadSupplementary),
  };
}
