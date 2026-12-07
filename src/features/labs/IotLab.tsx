import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowUpRight,
  CheckCircle2,
  GitBranch,
  Globe,
  RefreshCw,
  Server,
  Terminal,
} from "lucide-react";
import type { LabLinkComponent } from "./LabsCatalog";
import {
  CLOUD1_REPO,
  IOT_MANIFESTS,
  IOT_REPO,
  evaluateArgoSync,
  reconcileArgoCluster,
  routeIngressRequest,
  runSimulatedKubectl,
  type ArgoDesiredSpec,
  type ArgoLiveClusterState,
  type ImageTag,
  type IngressRouteResult,
  type K3sNodeState,
} from "./iotEngine";

type IotTab = "k3s" | "ingress" | "argocd" | "bonus";

const DefaultLink: LabLinkComponent = ({ to, className, children }) => (
  <a href={to} className={className}>
    {children}
  </a>
);

export function IotLab({
  LinkComponent = DefaultLink,
}: {
  LinkComponent?: LabLinkComponent;
}) {
  const [activeTab, setActiveTab] = useState<IotTab>("k3s");

  // Part 1: Two-node K3s cluster
  const [nodes, setNodes] = useState<K3sNodeState[]>([
    {
      name: "ojamalS",
      role: "control-plane,master",
      ip: "192.168.56.110",
      version: "v1.30.2+k3s1",
      cordoned: false,
    },
    {
      name: "ojamalSW",
      role: "<none> (agent)",
      ip: "192.168.56.111",
      version: "v1.30.2+k3s1",
      cordoned: false,
    },
  ]);
  const [k3sOutput, setK3sOutput] = useState<string>(() =>
    runSimulatedKubectl("kubectl get nodes -o wide", [
      {
        name: "ojamalS",
        role: "control-plane,master",
        ip: "192.168.56.110",
        version: "v1.30.2+k3s1",
        cordoned: false,
      },
      {
        name: "ojamalSW",
        role: "<none> (agent)",
        ip: "192.168.56.111",
        version: "v1.30.2+k3s1",
        cordoned: false,
      },
    ]),
  );

  // Part 2: Traefik Host-Header Ingress Simulator
  const [hostInput, setHostInput] = useState<string>("app1.com");
  const [reqSeq, setReqSeq] = useState<number>(0);
  const [ingressResult, setIngressResult] = useState<IngressRouteResult>(() =>
    routeIngressRequest("app1.com", 0),
  );

  // Part 3 & Bonus: K3d + ArgoCD GitOps State Machine
  const [desired, setDesired] = useState<ArgoDesiredSpec>({
    sourceRepo: "github",
    imageTag: "v1",
    replicas: 2,
    includeConfigMap: false,
    selfHeal: true,
    prune: true,
  });
  const [live, setLive] = useState<ArgoLiveClusterState>({
    imageTag: "v1",
    replicas: 2,
    hasOrphanConfigMap: false,
  });
  const [argoLog, setArgoLog] = useState<string[]>([
    "[argocd-controller] Portfolio Application initialized (Synced · Healthy).",
  ]);

  const argoEval = useMemo(
    () => evaluateArgoSync(desired, live),
    [desired, live],
  );

  function toggleWorkerCordon() {
    const nextNodes = nodes.map((n) =>
      n.name === "ojamalSW" ? { ...n, cordoned: !n.cordoned } : n,
    );
    setNodes(nextNodes);
    setK3sOutput(runSimulatedKubectl("kubectl get nodes -o wide", nextNodes));
  }

  function handleIngressTest(nextHost?: string) {
    const target = nextHost ?? hostInput;
    if (nextHost !== undefined) setHostInput(nextHost);
    const nextSeq = reqSeq + 1;
    setReqSeq(nextSeq);
    setIngressResult(routeIngressRequest(target, nextSeq));
  }

  function handleGitCommit(tag: ImageTag, replicas?: number) {
    const nextDesired = {
      ...desired,
      imageTag: tag,
      replicas: replicas ?? desired.replicas,
    };
    setDesired(nextDesired);
    setArgoLog((prev) => [
      `[git push] Updated manifests -> 0xakhi/portfolio:${tag}, replicas=${nextDesired.replicas}`,
      ...prev,
    ]);
  }

  function handleInjectDrift() {
    setLive((prev) => ({
      ...prev,
      replicas: 0,
      hasOrphanConfigMap: true,
    }));
    setArgoLog((prev) => [
      "[drift injected] Manual kubectl scale replicas=0 + created orphan ConfigMap/extra-env (cluster is now OutOfSync).",
      ...prev,
    ]);
  }

  function handleArgoSync(mode: "manual" | "selfHeal") {
    const { nextLive, actions } = reconcileArgoCluster(desired, live);
    setLive(nextLive);
    const tag =
      mode === "selfHeal" ? "[argocd selfHeal]" : "[argocd manual sync]";
    setArgoLog((prev) => [...actions.map((a) => `${tag} ${a}`), ...prev]);
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-8 sm:py-14">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <LinkComponent
          to="/labs"
          className="inline-flex items-center gap-1.5 font-display text-xs uppercase tracking-[0.18em] text-muted-foreground hover:text-primary"
        >
          <ArrowLeft className="size-3.5" /> Back to Systems Labs
        </LinkComponent>
        <div className="flex flex-wrap items-center gap-4">
          <a
            href={CLOUD1_REPO}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 font-display text-xs uppercase tracking-[0.18em] text-muted-foreground hover:text-primary"
          >
            cloud-1 <ArrowUpRight className="size-3.5" />
          </a>
          <a
            href={IOT_REPO}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 font-display text-xs uppercase tracking-[0.18em] text-primary hover:underline"
          >
            0xakhii/inception-of-things on GitHub{" "}
            <ArrowUpRight className="size-3.5" />
          </a>
        </div>
      </div>

      <header className="mb-8">
        <p className="font-display text-[11px] font-bold uppercase tracking-[0.28em] text-primary">
          / K3s · Traefik Ingress · K3d · ArgoCD GitOps · Self-Hosted GitLab
        </p>
        <h1 className="font-display mt-2 text-3xl font-bold tracking-tight sm:text-5xl">
          Inception-of-Things
        </h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted-foreground sm:text-base">
          Kubernetes progressive infrastructure from bare Vagrant K3s virtual
          machines to Traefik Host-header ingress routing and automated K3d +
          ArgoCD GitOps reconciliation (with a local GitLab Omnibus pipeline
          bonus).
        </p>
        <div className="mt-4 inline-flex flex-wrap items-center gap-2 rounded-xl border border-primary/35 bg-primary/10 px-3.5 py-2 text-xs text-foreground">
          <GitBranch className="size-3.5 text-primary" />
          <span>
            <strong>Interactive Manifest Simulator:</strong> Traefik ingress
            routing, <code>kubectl</code> cluster queries, and the ArgoCD{" "}
            <code>OutOfSync -&gt; Synced</code> state machine run directly in
            your browser from the real YAML manifests (no VMs or Docker sockets
            are started).
          </span>
        </div>
      </header>

      {/* Main Tabs */}
      <div
        role="tablist"
        aria-label="Inception-of-Things stages"
        className="mb-6 flex flex-wrap gap-2 border-b border-border pb-3"
      >
        {(
          [
            { id: "k3s", label: "Part 1 · K3s Nodes" },
            { id: "ingress", label: "Part 2 · Traefik Ingress" },
            { id: "argocd", label: "Part 3 · K3d & ArgoCD" },
            { id: "bonus", label: "Bonus · GitLab GitOps" },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={activeTab === t.id}
            onClick={() => setActiveTab(t.id)}
            className={`rounded-lg px-4 py-2 font-display text-xs transition-colors ${
              activeTab === t.id
                ? "bg-primary text-primary-foreground"
                : "bg-muted/70 text-muted-foreground hover:text-foreground"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* PART 1: K3s 2-NODE TOPOLOGY */}
      {activeTab === "k3s" && (
        <div role="tabpanel" className="grid gap-6 lg:grid-cols-12">
          <section className="space-y-4 rounded-2xl border border-border bg-card/85 min-w-0 p-5 lg:col-span-5">
            <h2 className="font-display text-xs font-bold uppercase tracking-[0.2em] text-primary">
              Vagrant Debian 12 Cluster (p1/Vagrantfile)
            </h2>
            <div className="space-y-3">
              {nodes.map((node) => (
                <div
                  key={node.name}
                  className="rounded-xl border border-border bg-background/80 p-4 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 font-display text-sm font-semibold text-foreground">
                      <Server className="size-4 text-primary" /> {node.name}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] ${
                        node.cordoned
                          ? "bg-amber-500/20 text-amber-300"
                          : "bg-emerald-500/15 text-emerald-300"
                      }`}
                    >
                      {node.cordoned ? "Ready,SchedulingDisabled" : "Ready"}
                    </span>
                  </div>
                  <p className="mt-1.5 font-mono text-muted-foreground">
                    IP: {node.ip} · Roles: {node.role}
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-muted-foreground">
                    {node.version} · Flannel VXLAN · 1 CPU / 1 GiB RAM
                  </p>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={toggleWorkerCordon}
              className="w-full rounded-full border border-primary/50 px-4 py-2 font-display text-xs uppercase tracking-[0.15em] text-primary hover:bg-primary/10"
            >
              {nodes[1].cordoned
                ? "kubectl uncordon ojamalSW"
                : "kubectl cordon ojamalSW"}
            </button>
          </section>

          <section className="space-y-3 rounded-2xl border border-border bg-card/85 min-w-0 p-5 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-[0.2em] text-primary">
                <Terminal className="size-3.5" /> Interactive Cluster Terminal
              </span>
              <div className="flex flex-wrap gap-1.5">
                {[
                  "kubectl get nodes -o wide",
                  "kubectl get pods -A",
                  "vagrant status",
                ].map((cmd) => (
                  <button
                    key={cmd}
                    type="button"
                    onClick={() =>
                      setK3sOutput(runSimulatedKubectl(cmd, nodes))
                    }
                    className="rounded-md border border-border bg-background/70 px-2.5 py-1 font-mono text-[11px] text-foreground hover:border-primary/45"
                  >
                    {cmd}
                  </button>
                ))}
              </div>
            </div>
            <pre className="min-h-[240px] overflow-x-auto rounded-xl border border-border bg-background p-4 font-mono text-xs leading-relaxed text-emerald-200">
              {k3sOutput}
            </pre>
          </section>
        </div>
      )}

      {/* PART 2: TRAEFIK HOST-HEADER INGRESS */}
      {activeTab === "ingress" && (
        <div role="tabpanel" className="grid gap-6 lg:grid-cols-12">
          <section className="space-y-4 rounded-2xl border border-border bg-card/85 min-w-0 p-5 lg:col-span-6">
            <h2 className="font-display text-xs font-bold uppercase tracking-[0.2em] text-primary">
              Traefik Host-Header Router (p2/confs/ingress.yaml)
            </h2>

            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                aria-label="HTTP Host header"
                value={hostInput}
                onChange={(e) => setHostInput(e.target.value)}
                className="min-w-[180px] flex-1 rounded-xl border border-border bg-background px-3 py-2 font-mono text-xs text-foreground focus:border-primary focus:outline-none"
              />
              <button
                type="button"
                onClick={() => handleIngressTest()}
                className="inline-flex items-center gap-1.5 rounded-full bg-primary px-5 py-2 font-display text-xs font-semibold uppercase tracking-[0.14em] text-primary-foreground"
              >
                <Globe className="size-3.5" /> Send Request
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {[
                { label: "app1.com", host: "app1.com" },
                { label: "app2.com (3x Round-Robin)", host: "app2.com" },
                {
                  label: "portfolio.local (Fallback)",
                  host: "portfolio.local",
                },
              ].map((btn) => (
                <button
                  key={btn.host}
                  type="button"
                  onClick={() => handleIngressTest(btn.host)}
                  className={`rounded-md border px-2.5 py-1 text-xs ${
                    ingressResult.hostHeader === btn.host
                      ? "border-primary bg-primary/15 text-primary"
                      : "border-border bg-background/60 text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {btn.label}
                </button>
              ))}
            </div>

            <div className="rounded-xl border border-primary/40 bg-background/85 p-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono font-semibold text-primary">
                  {ingressResult.ruleLabel}
                </span>
                <span className="rounded bg-emerald-500/15 px-2 py-0.5 font-mono text-[11px] text-emerald-300">
                  HTTP {ingressResult.statusCode} OK
                </span>
              </div>
              <p className="mt-2 font-display text-lg font-semibold text-foreground">
                {ingressResult.responseTitle}
              </p>
              <p className="mt-1 text-muted-foreground">
                {ingressResult.responseBody}
              </p>
              <div className="mt-3 flex flex-wrap gap-2 font-mono text-[11px]">
                <span className="rounded bg-muted px-2 py-0.5 text-foreground">
                  service: {ingressResult.serviceName}
                </span>
                <span className="rounded bg-muted px-2 py-0.5 text-foreground">
                  pod: {ingressResult.podName}
                </span>
                <span className="rounded bg-muted px-2 py-0.5 text-foreground">
                  image: {ingressResult.image}
                </span>
              </div>
              <pre className="mt-3 overflow-x-auto rounded bg-black/50 px-3 py-2 font-mono text-[11px] text-primary">
                $ {ingressResult.curlCommand}
              </pre>
            </div>
          </section>

          <section className="space-y-2 rounded-2xl border border-border bg-card/85 min-w-0 p-5 lg:col-span-6">
            <h2 className="font-display text-xs font-bold uppercase tracking-[0.2em] text-primary">
              Active Manifest Highlight
            </h2>
            <pre className="max-h-[420px] overflow-auto rounded-xl border border-border bg-background p-3.5 font-mono text-[11px] leading-relaxed text-foreground">
              {IOT_MANIFESTS.p2Ingress.split("\n").map((line, i) => {
                const isRuleMatch =
                  (ingressResult.matchedRuleIndex === 0 &&
                    line.includes("app1.com")) ||
                  (ingressResult.matchedRuleIndex === 1 &&
                    line.includes("app2.com")) ||
                  (ingressResult.matchedRuleIndex === 2 &&
                    line.includes("app3"));
                return (
                  <div
                    key={i}
                    className={
                      isRuleMatch
                        ? "rounded bg-primary/20 px-1 font-semibold text-primary"
                        : "px-1"
                    }
                  >
                    {line}
                  </div>
                );
              })}
            </pre>
          </section>
        </div>
      )}

      {/* PART 3: K3D + ARGOCD SELF-HEAL STATE MACHINE */}
      {activeTab === "argocd" && (
        <div role="tabpanel" className="grid gap-6 lg:grid-cols-12">
          <section className="space-y-4 rounded-2xl border border-border bg-card/85 min-w-0 p-5 lg:col-span-5">
            <h2 className="font-display text-xs font-bold uppercase tracking-[0.2em] text-primary">
              Desired State in Git (0xakhii/Portfolio)
            </h2>

            <div>
              <p className="mb-1.5 text-xs text-muted-foreground">
                Commit image tag (<code>0xakhi/portfolio</code>):
              </p>
              <div className="flex flex-wrap gap-2">
                {(["v1", "v2", "v3"] as const).map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => handleGitCommit(tag)}
                    className={`rounded-lg border px-3 py-1.5 font-mono text-xs ${
                      desired.imageTag === tag
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-background/60 text-foreground"
                    }`}
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="mb-1.5 text-xs text-muted-foreground">
                Desired replicas:
              </p>
              <div className="flex gap-2">
                {[1, 2, 3].map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => handleGitCommit(desired.imageTag, r)}
                    className={`rounded-lg border px-3 py-1 font-mono text-xs ${
                      desired.replicas === r
                        ? "border-primary bg-primary/20 text-primary"
                        : "border-border bg-background/60 text-foreground"
                    }`}
                  >
                    {r} pod{r > 1 ? "s" : ""}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-4 pt-1 text-xs">
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={desired.selfHeal}
                  onChange={(e) =>
                    setDesired((d) => ({ ...d, selfHeal: e.target.checked }))
                  }
                />
                <span>automated.selfHeal</span>
              </label>
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={desired.prune}
                  onChange={(e) =>
                    setDesired((d) => ({ ...d, prune: e.target.checked }))
                  }
                />
                <span>automated.prune</span>
              </label>
            </div>

            <div className="flex flex-wrap gap-2 border-t border-border/60 pt-3">
              <button
                type="button"
                onClick={handleInjectDrift}
                className="inline-flex items-center gap-1.5 rounded-full border border-red-500/45 bg-red-950/35 px-4 py-2 font-display text-xs font-semibold text-red-200 hover:bg-red-900/40"
              >
                <AlertTriangle className="size-3.5" /> Inject Drift (scale=0)
              </button>
              <button
                type="button"
                onClick={() =>
                  handleArgoSync(desired.selfHeal ? "selfHeal" : "manual")
                }
                className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 font-display text-xs font-semibold text-primary-foreground"
              >
                <RefreshCw className="size-3.5" />
                {desired.selfHeal ? "Trigger ArgoCD Self-Heal" : "Sync Now"}
              </button>
            </div>
          </section>

          <section className="space-y-4 rounded-2xl border border-border bg-card/85 min-w-0 p-5 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-xs font-bold uppercase tracking-[0.2em] text-primary">
                K3d Cluster · dev Namespace (:8888)
              </h2>
              <div className="flex items-center gap-2 font-mono text-xs">
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 ${
                    argoEval.syncStatus === "Synced"
                      ? "bg-emerald-500/15 text-emerald-300"
                      : "bg-red-500/15 text-red-300"
                  }`}
                >
                  {argoEval.syncStatus === "Synced" ? (
                    <CheckCircle2 className="size-3" />
                  ) : (
                    <AlertTriangle className="size-3" />
                  )}
                  {argoEval.syncStatus}
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 ${
                    argoEval.healthStatus === "Healthy"
                      ? "bg-emerald-500/15 text-emerald-300"
                      : "bg-amber-500/20 text-amber-300"
                  }`}
                >
                  {argoEval.healthStatus}
                </span>
              </div>
            </div>

            {argoEval.drifts.length > 0 && (
              <div
                role="alert"
                className="rounded-xl border border-red-500/40 bg-red-950/35 p-3 font-mono text-xs text-red-200"
              >
                {argoEval.drifts.map((d) => (
                  <p key={d}>diff: {d}</p>
                ))}
              </div>
            )}

            <div className="rounded-xl border border-border bg-background/70 p-4">
              <p className="font-mono text-xs text-muted-foreground">
                Live image:{" "}
                <strong className="text-foreground">
                  {argoEval.renderedImage}
                </strong>{" "}
                · Active pods:{" "}
                <strong className="text-foreground">
                  {argoEval.podNames.length}
                </strong>
                {live.hasOrphanConfigMap ? " · +1 orphan ConfigMap" : ""}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {argoEval.podNames.length > 0 ? (
                  argoEval.podNames.map((pod) => (
                    <span
                      key={pod}
                      className="rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-1 font-mono text-[11px] text-emerald-300"
                    >
                      {pod} · Running
                    </span>
                  ))
                ) : (
                  <span className="rounded-lg border border-red-500/40 bg-red-500/10 px-2.5 py-1 font-mono text-[11px] text-red-300">
                    0/0 Pods Running (service degraded)
                  </span>
                )}
              </div>
            </div>

            <div className="max-h-48 space-y-1.5 overflow-y-auto rounded-xl border border-border bg-background p-3 font-mono text-[11px]">
              {argoLog.map((line, i) => (
                <p key={i} className="text-muted-foreground">
                  {line}
                </p>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* BONUS: GITLAB BACKED GITOPS */}
      {activeTab === "bonus" && (
        <div role="tabpanel" className="grid gap-6 lg:grid-cols-12">
          <section className="space-y-4 rounded-2xl border border-border bg-card/85 min-w-0 p-5 lg:col-span-6">
            <h2 className="font-display text-xs font-bold uppercase tracking-[0.2em] text-primary">
              Self-Hosted GitLab CE -&gt; ArgoCD Loop
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              The Bonus stage replaces GitHub with an in-cluster GitLab CE
              instance exposed at <code>http://localhost:8181</code> and
              addressed internally by ArgoCD via{" "}
              <code>
                http://gitlab.gitlab.svc.cluster.local:8181/root/portfolio.git
              </code>
              . Any commit to <code>deployment.yaml</code> is reconciled into
              the <code>dev</code> namespace within ArgoCD&apos;s polling
              interval.
            </p>
            <div className="rounded-xl border border-border bg-background/70 p-4 font-mono text-xs space-y-2">
              <p className="text-primary">
                GitLab Service :8181 -&gt; ArgoCD Controller :8080 -&gt; Dev Pod
                :8888
              </p>
              <p className="text-muted-foreground">
                source.targetRevision: HEAD · path: . · prune: true · selfHeal:
                true
              </p>
            </div>
            <div className="rounded-xl border border-border/70 bg-background/50 p-4 text-xs text-muted-foreground">
              <p className="font-display font-semibold uppercase tracking-[0.16em] text-foreground">
                Companion Project: Cloud-1
              </p>
              <p className="mt-1">
                Applies the same automated philosophy outside Kubernetes using{" "}
                <strong>Terraform</strong> (AWS EC2, Elastic IP, security
                groups) + <strong>Ansible Vault</strong> + <strong>UFW</strong>{" "}
                + <strong>Let&apos;s Encrypt TLS</strong>.
              </p>
            </div>
          </section>

          <section className="space-y-3 rounded-2xl border border-border bg-card/85 min-w-0 p-5 lg:col-span-6">
            <h2 className="font-display text-xs font-bold uppercase tracking-[0.2em] text-primary">
              bonus/confs/argocd-app.yaml
            </h2>
            <pre className="overflow-auto rounded-xl border border-border bg-background p-3.5 font-mono text-[11px] leading-relaxed text-foreground">
              {IOT_MANIFESTS.bonusArgoApp}
            </pre>
          </section>
        </div>
      )}
    </div>
  );
}
