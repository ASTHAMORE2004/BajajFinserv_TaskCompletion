export type Hierarchy = {
  root: string; //added bhfl api endpoint
  tree: Record<string, unknown>;
  depth?: number;
  has_cycle?: true;
};

export type BfhlResponse = {
  user_id: string;
  email_id: string;
  college_roll_number: string;
  hierarchies: Hierarchy[];
  invalid_entries: string[];
  duplicate_edges: string[];
  summary: {
    total_trees: number;
    total_cycles: number;
    largest_tree_root: string;
  };
};

const IDENTITY = {
  user_id: "AsthaMore_14082004",
  email_id: "am2169@srmist.edu.in",
  college_roll_number: "RA2311032010075",
};

type Edge = { parent: string; child: string; label: string; order: number };

export function processBfhlData(input: unknown): BfhlResponse {
  const data = Array.isArray(input) ? input : [];
  const invalid_entries: string[] = [];
  const duplicate_edges: string[] = [];
  const duplicateTracker = new Set<string>();
  const seenEdges = new Set<string>();
  const acceptedEdges: Edge[] = [];
  const parentByChild = new Map<string, string>();
  let order = 0;

  for (const raw of data) {
    const entry = String(raw ?? "").trim();

    if (!/^[A-Z]->[A-Z]$/.test(entry)) {
      invalid_entries.push(entry);
      continue;
    }

    const [parent, child] = entry.split("->");
    if (parent === child) {
      invalid_entries.push(entry);
      continue;
    }

    if (seenEdges.has(entry)) {
      if (!duplicateTracker.has(entry)) {
        duplicate_edges.push(entry);
        duplicateTracker.add(entry);
      }
      continue;
    }

    seenEdges.add(entry);

    if (parentByChild.has(child)) {
      continue;
    }

    parentByChild.set(child, parent);
    acceptedEdges.push({ parent, child, label: entry, order: order++ });
  }

  const nodes = new Set<string>();
  const childrenByParent = new Map<string, string[]>();
  const undirected = new Map<string, Set<string>>();
  const firstSeen = new Map<string, number>();

  const remember = (node: string, seenOrder: number) => {
    nodes.add(node);
    if (!firstSeen.has(node)) firstSeen.set(node, seenOrder);
    if (!undirected.has(node)) undirected.set(node, new Set());
  };

  for (const edge of acceptedEdges) {
    remember(edge.parent, edge.order);
    remember(edge.child, edge.order);
    if (!childrenByParent.has(edge.parent)) childrenByParent.set(edge.parent, []);
    childrenByParent.get(edge.parent)!.push(edge.child);
    undirected.get(edge.parent)!.add(edge.child);
    undirected.get(edge.child)!.add(edge.parent);
  }

  const visited = new Set<string>();
  const components: string[][] = [];

  for (const node of [...nodes].sort((a, b) => (firstSeen.get(a)! - firstSeen.get(b)!) || a.localeCompare(b))) {
    if (visited.has(node)) continue;
    const stack = [node];
    const component: string[] = [];
    visited.add(node);

    while (stack.length) {
      const current = stack.pop()!;
      component.push(current);
      for (const next of undirected.get(current) ?? []) {
        if (!visited.has(next)) {
          visited.add(next);
          stack.push(next);
        }
      }
    }

    components.push(component.sort((a, b) => (firstSeen.get(a)! - firstSeen.get(b)!) || a.localeCompare(b)));
  }

  const hierarchies: Hierarchy[] = [];

  for (const component of components) {
    const componentNodes = new Set(component);
    const roots = component.filter((node) => !parentByChild.has(node));
    const root = roots.length ? roots.sort()[0] : [...component].sort()[0];

    if (hasCycle(root, componentNodes, childrenByParent)) {
      hierarchies.push({ root, tree: {}, has_cycle: true });
      continue;
    }

    const tree = buildTree(root, childrenByParent);
    hierarchies.push({ root, tree, depth: calculateDepth(root, childrenByParent) });
  }

  const trees = hierarchies.filter((hierarchy) => !hierarchy.has_cycle);
  const cycles = hierarchies.filter((hierarchy) => hierarchy.has_cycle);
  const largest = trees.reduce<Hierarchy | undefined>((best, current) => {
    if (!best) return current;
    if ((current.depth ?? 0) > (best.depth ?? 0)) return current;
    if ((current.depth ?? 0) === (best.depth ?? 0) && current.root < best.root) return current;
    return best;
  }, undefined);

  return {
    ...IDENTITY,
    hierarchies,
    invalid_entries,
    duplicate_edges,
    summary: {
      total_trees: trees.length,
      total_cycles: cycles.length,
      largest_tree_root: largest?.root ?? "",
    },
  };
}

function hasCycle(root: string, componentNodes: Set<string>, childrenByParent: Map<string, string[]>) {
  const visiting = new Set<string>();
  const visited = new Set<string>();

  const visit = (node: string): boolean => {
    if (visiting.has(node)) return true;
    if (visited.has(node)) return false;
    visiting.add(node);

    for (const child of childrenByParent.get(node) ?? []) {
      if (componentNodes.has(child) && visit(child)) return true;
    }

    visiting.delete(node);
    visited.add(node);
    return false;
  };

  for (const node of [root, ...componentNodes]) {
    if (visit(node)) return true;
  }

  return false;
}

function buildTree(node: string, childrenByParent: Map<string, string[]>): Record<string, unknown> {
  return {
    [node]: Object.fromEntries((childrenByParent.get(node) ?? []).map((child) => [child, buildTree(child, childrenByParent)[child]])),
  };
}

function calculateDepth(node: string, childrenByParent: Map<string, string[]>): number {
  const children = childrenByParent.get(node) ?? [];
  if (children.length === 0) return 1;
  return 1 + Math.max(...children.map((child) => calculateDepth(child, childrenByParent)));
}