export const IOT_REPO = "https://github.com/0xakhii/inception-of-things";
export const CLOUD1_REPO = "https://github.com/0xakhii/cloud-1";

export type ImageTag = "v1" | "v2" | "v3";

export interface K3sNodeState {
  name: string;
  role: string;
  ip: string;
  version: string;
  cordoned: boolean;
}

export interface IngressRouteResult {
  hostHeader: string;
  matchedRuleIndex: number; // 0 = app1.com, 1 = app2.com, 2 = fallback
  ruleLabel: string;
  serviceName: string;
  image: string;
  podName: string;
  statusCode: number;
  responseTitle: string;
  responseBody: string;
  curlCommand: string;
}

export interface ArgoDesiredSpec {
  sourceRepo: "github" | "gitlab";
  imageTag: ImageTag;
  replicas: number;
  includeConfigMap: boolean;
  selfHeal: boolean;
  prune: boolean;
}

export interface ArgoLiveClusterState {
  imageTag: ImageTag;
  replicas: number;
  hasOrphanConfigMap: boolean;
}

export interface ArgoEvaluationResult {
  syncStatus: "Synced" | "OutOfSync";
  healthStatus: "Healthy" | "Degraded" | "Progressing";
  drifts: string[];
  podNames: string[];
  renderedImage: string;
}

export const IOT_MANIFESTS = {
  p2Ingress: `apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: app-ingress
  annotations:
    traefik.ingress.kubernetes.io/router.entrypoints: web
spec:
  rules:
    # Rule 0: HOST app1.com -> app1
    - host: app1.com
      http:
        paths:
          - path: /
            pathType: Prefix
            backend:
              service:
                name: app-one-svc
                port:
                  number: 80
    # Rule 1: HOST app2.com -> app2 (3 replicas)
    - host: app2.com
      http:
        paths:
          - path: /
            pathType: Prefix
            backend:
              service:
                name: app-two-svc
                port:
                  number: 80
    # Rule 2: Default fallback -> app3
    - http:
        paths:
          - path: /
            pathType: Prefix
            backend:
              service:
                name: app-three-svc
                port:
                  number: 80`,

  p3ArgoApp: `apiVersion: argoproj.io/v1alpha1
kind: Application
metadata:
  name: portfolio
  namespace: argocd
spec:
  project: default
  source:
    repoURL: https://github.com/0xakhii/Portfolio.git
    targetRevision: main
    path: manifests
  destination:
    server: https://kubernetes.default.svc
    namespace: dev
  syncPolicy:
    automated:
      selfHeal: true
      prune: true
    syncOptions:
      - CreateNamespace=true`,

  bonusArgoApp: `apiVersion: argoproj.io/v1alpha1
kind: Application
metadata:
  name: portfolio
  namespace: argocd
spec:
  project: default
  source:
    repoURL: http://gitlab.gitlab.svc.cluster.local:8181/root/portfolio.git
    targetRevision: HEAD
    path: .
  destination:
    server: https://kubernetes.default.svc
    namespace: dev
  syncPolicy:
    automated:
      selfHeal: true
      prune: true
    syncOptions:
      - CreateNamespace=true`,

  p3Deployment: `apiVersion: apps/v1
kind: Deployment
metadata:
  name: portfolio
  namespace: dev
spec:
  replicas: 1
  selector:
    matchLabels:
      app: portfolio
  template:
    metadata:
      labels:
        app: portfolio
    spec:
      containers:
        - name: portfolio
          image: 0xakhi/portfolio:v1
          ports:
            - containerPort: 80
---
apiVersion: v1
kind: Service
metadata:
  name: portfolio
  namespace: dev
spec:
  type: LoadBalancer
  selector:
    app: portfolio
  ports:
    - port: 8888
      targetPort: 80`,
};

export function runSimulatedKubectl(
  cmd: string,
  nodes: K3sNodeState[],
): string {
  const normalized = cmd.trim();
  if (normalized.includes("get nodes")) {
    const header =
      "NAME       STATUS                     ROLES                  AGE   VERSION        INTERNAL-IP";
    const rows = nodes.map((n) => {
      const status = n.cordoned ? "Ready,SchedulingDisabled" : "Ready";
      return `${n.name.padEnd(10)} ${status.padEnd(26)} ${n.role.padEnd(22)} 14m   ${n.version.padEnd(14)} ${n.ip}`;
    });
    return [header, ...rows].join("\n");
  }
  if (normalized.includes("get pods")) {
    const agentNode = nodes.find((n) => n.name === "ojamalSW");
    const statusLabel = agentNode?.cordoned ? "Pending (cordoned)" : "Running";
    return [
      "NAMESPACE     NAME                        READY   STATUS    NODE",
      "kube-system   coredns-576bfc4dc7-k9p2l    1/1     Running   ojamalS",
      "default       app-one-7d4b9f68b9-m8q2n    1/1     Running   ojamalS",
      `default       app-two-6c8f4d57c-0         1/1     ${agentNode?.cordoned ? "Running" : "Running"}   ojamalS`,
      `default       app-two-6c8f4d57c-1         ${agentNode?.cordoned ? "0/1" : "1/1"}     ${statusLabel.padEnd(9)} ojamalSW`,
      "default       app-three-59c7f86d4-4z9k1   1/1     Running   ojamalS",
    ].join("\n");
  }
  if (normalized.includes("vagrant status")) {
    return [
      "Current machine states:",
      "",
      "ojamalS                   running (virtualbox) — 192.168.56.110",
      "ojamalSW                  running (virtualbox) — 192.168.56.111",
    ].join("\n");
  }
  return `Simulated K3s output for: ${normalized}\nTry: kubectl get nodes -o wide | kubectl get pods -A | vagrant status`;
}

export function routeIngressRequest(
  rawHost: string,
  requestSeq = 0,
): IngressRouteResult {
  const cleanedHost = rawHost
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .split("/")[0]
    .split(":")[0];

  if (cleanedHost === "app1.com") {
    return {
      hostHeader: "app1.com",
      matchedRuleIndex: 0,
      ruleLabel: "Rule #1 · host: app1.com -> app-one-svc:80",
      serviceName: "app-one-svc",
      image: "wil42/playground:v2",
      podName: "app-one-7d4b9f68b9-m8q2n",
      statusCode: 200,
      responseTitle: "app-one · wil42/playground:v2",
      responseBody:
        "Hello from app-one! Routed by Traefik via Host: app1.com matching p2/confs/ingress.yaml rule[0].",
      curlCommand: "curl -H 'Host: app1.com' http://192.168.56.110/",
    };
  }

  if (cleanedHost === "app2.com") {
    const replicaIdx = Math.abs(requestSeq) % 3;
    const pods = [
      "app-two-6c8f4d57c-pod0",
      "app-two-6c8f4d57c-pod1",
      "app-two-6c8f4d57c-pod2",
    ];
    return {
      hostHeader: "app2.com",
      matchedRuleIndex: 1,
      ruleLabel: "Rule #2 · host: app2.com -> app-two-svc:80 (3 replicas)",
      serviceName: "app-two-svc",
      image: "nginx:alpine (ConfigMap)",
      podName: pods[replicaIdx],
      statusCode: 200,
      responseTitle: `app-two · Replica #${replicaIdx + 1} / 3`,
      responseBody: `Served by ${pods[replicaIdx]} behind app-two-svc (round-robin across 3 Nginx pods on host app2.com).`,
      curlCommand: "curl -H 'Host: app2.com' http://192.168.56.110/",
    };
  }

  const displayHost = cleanedHost || "(default / unmatched host)";
  return {
    hostHeader: displayHost,
    matchedRuleIndex: 2,
    ruleLabel: "Rule #3 · Default fallback -> app-three-svc:80",
    serviceName: "app-three-svc",
    image: "0xakhi/portfolio:latest",
    podName: "app-three-59c7f86d4-4z9k1",
    statusCode: 200,
    responseTitle: "app-three · 0xakhi/portfolio:latest",
    responseBody: `No explicit host rule for '${displayHost}' — Traefik fell through to rule[2] default backend app-three-svc.`,
    curlCommand:
      cleanedHost && cleanedHost !== "(default / unmatched host)"
        ? `curl -H 'Host: ${cleanedHost}' http://192.168.56.110/`
        : "curl http://192.168.56.110/",
  };
}

export function evaluateArgoSync(
  desired: ArgoDesiredSpec,
  live: ArgoLiveClusterState,
): ArgoEvaluationResult {
  const drifts: string[] = [];

  if (desired.imageTag !== live.imageTag) {
    drifts.push(
      `image mismatch: git=0xakhi/portfolio:${desired.imageTag} vs cluster=0xakhi/portfolio:${live.imageTag}`,
    );
  }
  if (desired.replicas !== live.replicas) {
    drifts.push(
      `replicas drift: git=${desired.replicas} vs cluster=${live.replicas}`,
    );
  }
  if (desired.includeConfigMap !== live.hasOrphanConfigMap) {
    if (live.hasOrphanConfigMap && !desired.includeConfigMap) {
      drifts.push(
        desired.prune
          ? "orphan ConfigMap/extra-env present in cluster (will be PRUNED)"
          : "orphan ConfigMap/extra-env present in cluster (prune disabled — kept)",
      );
    } else if (!live.hasOrphanConfigMap && desired.includeConfigMap) {
      drifts.push("ConfigMap/extra-env defined in Git missing from cluster");
    }
  }

  const syncStatus: "Synced" | "OutOfSync" =
    drifts.length === 0 ? "Synced" : "OutOfSync";

  const healthStatus: "Healthy" | "Degraded" | "Progressing" =
    live.replicas === 0
      ? "Degraded"
      : desired.imageTag !== live.imageTag || desired.replicas !== live.replicas
        ? "Progressing"
        : "Healthy";

  const podNames = Array.from(
    { length: Math.max(0, live.replicas) },
    (_, i) => `portfolio-${live.imageTag}-${i}`,
  );

  return {
    syncStatus,
    healthStatus,
    drifts,
    podNames,
    renderedImage: `0xakhi/portfolio:${live.imageTag}`,
  };
}

export function reconcileArgoCluster(
  desired: ArgoDesiredSpec,
  live: ArgoLiveClusterState,
): { nextLive: ArgoLiveClusterState; actions: string[] } {
  const actions: string[] = [];
  const nextLive: ArgoLiveClusterState = {
    imageTag: desired.imageTag,
    replicas: desired.replicas,
    hasOrphanConfigMap: desired.includeConfigMap
      ? true
      : desired.prune
        ? false
        : live.hasOrphanConfigMap,
  };

  if (live.imageTag !== nextLive.imageTag) {
    actions.push(
      `Rolled Deployment/portfolio image ${live.imageTag} -> ${nextLive.imageTag}`,
    );
  }
  if (live.replicas !== nextLive.replicas) {
    actions.push(
      `Scaled Deployment/portfolio replicas ${live.replicas} -> ${nextLive.replicas}`,
    );
  }
  if (live.hasOrphanConfigMap && !nextLive.hasOrphanConfigMap) {
    actions.push("Pruned orphaned ConfigMap/extra-env from dev namespace");
  }
  if (!live.hasOrphanConfigMap && nextLive.hasOrphanConfigMap) {
    actions.push("Applied ConfigMap/extra-env to dev namespace");
  }
  if (actions.length === 0) {
    actions.push("No diff detected; cluster already Synced & Healthy.");
  }

  return { nextLive, actions };
}
