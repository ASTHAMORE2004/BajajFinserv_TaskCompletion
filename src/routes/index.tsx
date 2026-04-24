import { createFileRoute } from "@tanstack/react-router";
import { AlertCircle, CheckCircle2, Copy, ExternalLink, Network, Play, ShieldCheck, Split, Trees } from "lucide-react";
import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import type { BfhlResponse, Hierarchy } from "@/lib/bfhl";

export const Route = createFileRoute("/")({
  component: Index,
});

const sampleInput = `A->B
A->C
B->D
C->E
E->F
X->Y
Y->Z
Z->X
P->Q
Q->R
G->H
G->H
G->I
hello
1->2
A->`;

function Index() {
  const [input, setInput] = useState(sampleInput);
  const [response, setResponse] = useState<BfhlResponse | null>(null);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const parsedEdges = useMemo(
    () => input.split(/[\n,]+/).map((item) => item.trim()).filter(Boolean),
    [input],
  );

  async function submitEdges() {
    setIsLoading(true);
    setError("");

    try {
      const apiResponse = await fetch("/bfhl", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ data: parsedEdges }),
      });

      if (!apiResponse.ok) throw new Error("API request failed");
      setResponse(await apiResponse.json());
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to reach /bfhl");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <main className="min-h-screen overflow-hidden bg-background text-foreground">
      <section className="relative border-b bg-hero-gradient text-panel-foreground">
        <div className="absolute inset-0 grid-paper opacity-25" />
        <div className="absolute right-[8%] top-16 hidden h-36 w-36 rounded-full border border-accent/40 bg-accent/20 node-drift lg:block" />
        <div className="relative mx-auto flex max-w-7xl items-center justify-between px-5 pt-5 text-sm text-panel-foreground/70 md:px-8">
          <span className="font-display font-semibold tracking-wide">BFHL / SRM Round 1</span>
          <span className="hidden items-center gap-2 rounded-full border border-panel-foreground/15 bg-panel-foreground/10 px-3 py-1 sm:flex">
            <ShieldCheck className="size-4 text-accent" /> Hosted API + frontend
          </span>
        </div>
        <div className="relative mx-auto grid max-w-7xl gap-10 px-5 py-8 md:px-8 lg:grid-cols-[1fr_0.92fr] lg:pb-14 lg:pt-10">
          <div className="flex min-h-[420px] flex-col justify-center">
            <div className="mb-5 inline-flex w-fit items-center gap-2 rounded-full border border-panel-foreground/20 bg-panel-foreground/10 px-3 py-1 text-sm text-panel-foreground/85">
              <Network className="size-4" /> POST /bfhl
            </div>
            <h1 className="font-display text-5xl font-bold leading-tight md:text-7xl">
              Submission workbench for hierarchy parsing
            </h1>
            <p className="mt-5 max-w-2xl text-lg leading-8 text-panel-foreground/78">
              A focused console for validating edge lists, calling the hosted endpoint, and reviewing trees, cycles, duplicates, invalid entries, and summary output.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button variant="hero" size="lg" onClick={submitEdges} disabled={isLoading}>
                <Play className="size-4" /> {isLoading ? "Processing" : "Run request"}
              </Button>
              <Button variant="secondary" size="lg" onClick={() => navigator.clipboard.writeText("/bfhl")}>
                <Copy className="size-4" /> Copy endpoint
              </Button>
            </div>
          </div>

          <div className="rounded-xl border border-panel-foreground/15 bg-panel-foreground/10 p-4 shadow-panel backdrop-blur">
            <div className="mb-3 flex items-center justify-between text-sm text-panel-foreground/70">
              <span>Request body</span>
              <span>{parsedEdges.length} entries</span>
            </div>
            <pre className="min-h-[360px] overflow-auto rounded-lg bg-code-gradient p-5 text-sm leading-7 text-panel-foreground shadow-panel">
{JSON.stringify({ data: parsedEdges }, null, 2)}
            </pre>
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-6 px-5 py-8 md:px-8 lg:grid-cols-[0.82fr_1.18fr]">
        <div className="rounded-lg border bg-card p-5 shadow-premium transition hover:-translate-y-1">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-display text-2xl font-semibold">Node input</h2>
              <p className="text-sm text-muted-foreground">Enter one edge per line or separate values with commas.</p>
            </div>
            <Split className="size-6 text-primary" />
          </div>
          <textarea
            value={input}
            onChange={(event) => setInput(event.target.value)}
            className="min-h-[360px] w-full resize-y rounded-lg border bg-surface p-4 font-mono text-sm leading-7 outline-none transition focus:border-ring focus:ring-4 focus:ring-ring/15"
            aria-label="Node edge list"
          />
          <Button className="mt-4 w-full" variant="hero" size="lg" onClick={submitEdges} disabled={isLoading}>
            <Play className="size-4" /> Submit to API
          </Button>
        </div>

        <div className="space-y-6">
          {error && (
            <div className="flex items-center gap-3 rounded-lg border border-destructive/25 bg-destructive/10 p-4 text-destructive">
              <AlertCircle className="size-5" /> {error}
            </div>
          )}

          <Summary response={response} />
          <DeploymentGuide />
          <HierarchyList hierarchies={response?.hierarchies ?? []} />
          <JsonPanel response={response} />
        </div>
      </section>
    </main>
  );
}

function DeploymentGuide() {
  const vercelBase = "https://your-project.vercel.app";
  const submissionRows = [
    ["Hosted frontend URL", vercelBase, "Open this in the browser to use the tester UI."],
    ["Hosted API base URL", vercelBase, "The evaluator will call this base URL with /bfhl."],
    ["POST endpoint", `${vercelBase}/bfhl`, "Use this for curl, Postman, and hidden API tests."],
    ["Public GitHub repo", "https://github.com/your-username/your-repo", "Submit the repository that contains this code."],
  ];

  return (
    <section className="rounded-xl border bg-card p-5 shadow-premium">
      <div className="mb-4 flex items-start justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold">Vercel submission guide</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            After deployment, Vercel gives one app domain. Your frontend and API both live on that same domain.
          </p>
        </div>
        <ExternalLink className="size-6 shrink-0 text-primary" />
      </div>

      <div className="grid gap-3">
        {submissionRows.map(([label, value, detail]) => (
          <div key={label} className="rounded-lg border bg-surface p-4">
            <p className="text-sm font-semibold text-muted-foreground">{label}</p>
            <code className="mt-2 block break-all rounded-md bg-background px-3 py-2 font-mono text-sm text-primary">
              {value}
            </code>
            <p className="mt-2 text-sm text-muted-foreground">{detail}</p>
          </div>
        ))}
      </div>

      <div className="mt-4 rounded-lg border border-primary/20 bg-secondary p-4 text-sm text-secondary-foreground">
        Replace <strong>your-project</strong> with your real Vercel project name. Example: if your frontend is
        <code className="mx-1 rounded bg-background px-1.5 py-0.5 text-primary">https://astha-bfhl.vercel.app</code>,
        then your API endpoint is
        <code className="mx-1 rounded bg-background px-1.5 py-0.5 text-primary">https://astha-bfhl.vercel.app/bfhl</code>.
      </div>
    </section>
  );
}

function Summary({ response }: { response: BfhlResponse | null }) {
  const items: Array<[string, string | number]> = [
    ["Trees", response?.summary.total_trees ?? 0],
    ["Cycles", response?.summary.total_cycles ?? 0],
    ["Largest root", response?.summary.largest_tree_root || "—"],
    ["Duplicates", response?.duplicate_edges.length ?? 0],
  ];

  return (
    <div className="grid gap-3 sm:grid-cols-4">
      {items.map(([label, value]) => (
        <div key={label} className="rounded-xl border bg-card p-4 shadow-premium transition hover:-translate-y-1">
          <p className="text-sm text-muted-foreground">{label}</p>
          <p className="mt-2 font-display text-2xl font-bold text-primary">{value}</p>
        </div>
      ))}
    </div>
  );
}

function HierarchyList({ hierarchies }: { hierarchies: Hierarchy[] }) {
  if (!hierarchies.length) {
    return (
        <div className="rounded-xl border border-dashed bg-surface p-10 text-center">
        <Trees className="mx-auto mb-3 size-10 text-primary" />
        <h2 className="font-display text-2xl font-semibold">Response appears here</h2>
        <p className="mt-2 text-muted-foreground">Run a request to render hierarchy cards.</p>
      </div>
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {hierarchies.map((hierarchy) => (
        <article key={hierarchy.root} className="rounded-xl border bg-card p-5 shadow-premium">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-display text-xl font-semibold">Root {hierarchy.root}</h3>
            <span className="rounded-md bg-secondary px-3 py-1 text-sm text-secondary-foreground">
              {hierarchy.has_cycle ? "Cycle" : `Depth ${hierarchy.depth}`}
            </span>
          </div>
          {hierarchy.has_cycle ? (
            <div className="flex items-center gap-2 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
              <AlertCircle className="size-4" /> Cycle detected; tree omitted.
            </div>
          ) : (
            <TreeNode tree={hierarchy.tree} />
          )}
        </article>
      ))}
    </div>
  );
}

function TreeNode({ tree }: { tree: Record<string, unknown> }) {
  return (
    <ul className="space-y-2 border-l border-primary/25 pl-4">
      {Object.entries(tree).map(([node, children]) => (
        <li key={node}>
          <span className="inline-flex items-center gap-2 rounded-md bg-surface-strong px-3 py-1 text-sm font-semibold text-secondary-foreground">
            <CheckCircle2 className="size-4 text-success" /> {node}
          </span>
          {Boolean(children && Object.keys(children as Record<string, unknown>).length > 0) && (
            <div className="mt-2">
              <TreeNode tree={children as Record<string, unknown>} />
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

function JsonPanel({ response }: { response: BfhlResponse | null }) {
  return (
    <div className="rounded-xl border bg-panel p-5 text-panel-foreground shadow-panel">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="font-display text-xl font-semibold">Raw JSON response</h2>
        <Button
          variant="secondary"
          size="sm"
          disabled={!response}
          onClick={() => response && navigator.clipboard.writeText(JSON.stringify(response, null, 2))}
        >
          <Copy className="size-4" /> Copy
        </Button>
      </div>
      <pre className="max-h-[420px] overflow-auto rounded-lg bg-code-gradient p-4 text-sm leading-6">
{response ? JSON.stringify(response, null, 2) : "// Awaiting API response"}
      </pre>
    </div>
  );
}