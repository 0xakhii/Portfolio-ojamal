import assert from "node:assert/strict";
import test from "node:test";
import {
  IOC_DEMO_SEED_FILES,
  chunkWorkspaceFiles,
  hybridRetrieve,
  resolveVerifiedFacts,
  simulatePatchLoop,
  validatePatchSanity,
} from "../../src/features/labs/iocEngine";
import {
  evaluateArgoSync,
  reconcileArgoCluster,
  routeIngressRequest,
  runSimulatedKubectl,
} from "../../src/features/labs/iotEngine";
import {
  LGTM_LANGUAGES,
  computeLgtmMetrics,
  injectFaultSnippet,
  simulateLgtmRun,
} from "../../src/features/labs/lgtmEngine";

test("lgtmEngine simulates OTel spans, null compile timing for Python, and fault stages", async () => {
  const goCode = LGTM_LANGUAGES.find((l) => l.id === "go")!.example;
  const goRun = await simulateLgtmRun("go", goCode, {
    forcedFault: "clean",
    runIndex: 1,
  });
  assert.equal(goRun.ok, true);
  assert.equal(goRun.exitCode, 0);
  assert.ok(goRun.cid && goRun.cid.startsWith("bafybei"));
  assert.equal(goRun.traceId.length, 32);
  assert.ok(goRun.spans.some((s) => s.name === "compile.wasm"));
  assert.ok(goRun.spans.some((s) => s.name === "wasm.execute"));
  assert.ok(goRun.spans.some((s) => s.name === "ipfs.upload"));

  const pyCode = LGTM_LANGUAGES.find((l) => l.id === "python")!.example;
  const pyRun = await simulateLgtmRun("python", pyCode, {
    forcedFault: "clean",
    runIndex: 2,
  });
  assert.equal(pyRun.timings.compileMs, null);
  assert.equal(pyRun.ok, true);

  const compileErrCode = injectFaultSnippet("c", "compile");
  const errRun = await simulateLgtmRun("c", compileErrCode, { runIndex: 3 });
  assert.equal(errRun.ok, false);
  assert.equal(errRun.error?.stage, "compile");
  assert.ok((errRun.error?.line ?? 0) >= 1);

  const timeoutCode = injectFaultSnippet("go", "timeout");
  const timeoutRun = await simulateLgtmRun("go", timeoutCode, { runIndex: 4 });
  assert.equal(timeoutRun.ok, false);
  assert.equal(timeoutRun.error?.stage, "timeout");
  assert.equal(timeoutRun.timings.runMs, 5000);

  const metrics = computeLgtmMetrics([goRun, pyRun, errRun, timeoutRun]);
  assert.equal(metrics.executionsTotal, 4);
  assert.equal(metrics.executionsSuccessTotal, 2);
  assert.equal(metrics.executionsFailedTotal, 2);
  assert.equal(metrics.failuresByStage.compile, 1);
  assert.equal(metrics.failuresByStage.timeout, 1);
});

test("iocEngine chunks AST symbols, catches missing-symbol traps, and enforces all 6 sanity rules", () => {
  const chunks = chunkWorkspaceFiles(IOC_DEMO_SEED_FILES);
  const searchChunk = chunks.find((c) => c.symbol === "NoteService.search");
  assert.ok(searchChunk);
  assert.equal(searchChunk.path, "notes/service.py");

  const hits = hybridRetrieve("where is parse_args used?", chunks, 4);
  const hitPaths = hits.map((h) => h.chunk.path);
  assert.ok(hitPaths.includes("main.py") || hitPaths.includes("notes/cli.py"));

  const trap = resolveVerifiedFacts(
    "does database.py or delete_all_users exist?",
    IOC_DEMO_SEED_FILES,
    chunks,
  );
  assert.ok(trap.missingFiles.includes("database.py"));
  assert.ok(trap.missingSymbols.includes("delete_all_users"));

  // Check 1: leaked marker / markdown fence
  const r1 = validatePatchSanity(
    [
      {
        path: "main.py",
        op: "modify",
        content: "```python\n[VERIFIED INDEX FACTS]\nprint('hi')\n```",
      },
    ],
    IOC_DEMO_SEED_FILES,
  );
  assert.equal(r1.ok, false);
  assert.equal(r1.checks[0].passed, false);

  // Check 2: path traversal + create on existing
  const r2 = validatePatchSanity(
    [{ path: "../../etc/passwd", op: "modify", content: "x" }],
    IOC_DEMO_SEED_FILES,
  );
  assert.equal(r2.ok, false);
  assert.equal(r2.checks[1].passed, false);

  // Check 3: empty/null replacement
  const r3 = validatePatchSanity(
    [{ path: "main.py", op: "modify", content: "None" }],
    IOC_DEMO_SEED_FILES,
  );
  assert.equal(r3.ok, false);
  assert.equal(r3.checks[2].passed, false);

  // Check 4: Python stub function
  const r4 = validatePatchSanity(
    [
      {
        path: "main.py",
        op: "modify",
        content:
          IOC_DEMO_SEED_FILES[0].content +
          "\n\ndef new_helper(x: str) -> str:\n    pass\n",
      },
    ],
    IOC_DEMO_SEED_FILES,
  );
  assert.equal(r4.ok, false);
  assert.equal(r4.checks[3].passed, false);

  // Check 5: >60% shrinkage
  const r5 = validatePatchSanity(
    [{ path: "notes/service.py", op: "modify", content: "x = 1\n" }],
    IOC_DEMO_SEED_FILES,
  );
  assert.equal(r5.ok, false);
  assert.equal(r5.checks[4].passed, false);

  // Check 6: >3 files
  const r6 = validatePatchSanity(
    [
      { path: "a.py", op: "create", content: "x = 1" },
      { path: "b.py", op: "create", content: "x = 1" },
      { path: "c.py", op: "create", content: "x = 1" },
      { path: "d.py", op: "create", content: "x = 1" },
    ],
    IOC_DEMO_SEED_FILES,
  );
  assert.equal(r6.ok, false);
  assert.equal(r6.checks[5].passed, false);

  // Clean patch passes and commits
  const cleanOutcome = simulatePatchLoop(
    [
      {
        path: "main.py",
        op: "modify",
        content:
          IOC_DEMO_SEED_FILES[0].content +
          "\n\ndef whisper(name: str) -> str:\n    return greet(name).lower()\n",
      },
    ],
    IOC_DEMO_SEED_FILES,
  );
  assert.equal(cleanOutcome.accepted, true);
  assert.equal(cleanOutcome.committed, true);
  assert.equal(cleanOutcome.rolledBack, false);
});

test("iotEngine evaluates K3s cordon state, Traefik host routing, and ArgoCD drift self-heal", () => {
  const kOut = runSimulatedKubectl("kubectl get nodes -o wide", [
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
      cordoned: true,
    },
  ]);
  assert.match(kOut, /Ready,SchedulingDisabled/);

  assert.equal(routeIngressRequest("app1.com").serviceName, "app-one-svc");
  const r2a = routeIngressRequest("app2.com", 0);
  const r2b = routeIngressRequest("app2.com", 1);
  assert.equal(r2a.serviceName, "app-two-svc");
  assert.notEqual(r2a.podName, r2b.podName);
  assert.equal(
    routeIngressRequest("unknown.example").serviceName,
    "app-three-svc",
  );

  const desired = {
    sourceRepo: "github" as const,
    imageTag: "v2" as const,
    replicas: 2,
    includeConfigMap: false,
    selfHeal: true,
    prune: true,
  };
  const driftedLive = {
    imageTag: "v1" as const,
    replicas: 0,
    hasOrphanConfigMap: true,
  };
  const driftedEval = evaluateArgoSync(desired, driftedLive);
  assert.equal(driftedEval.syncStatus, "OutOfSync");
  assert.equal(driftedEval.healthStatus, "Degraded");

  const { nextLive } = reconcileArgoCluster(desired, driftedLive);
  const healedEval = evaluateArgoSync(desired, nextLive);
  assert.equal(healedEval.syncStatus, "Synced");
  assert.equal(healedEval.healthStatus, "Healthy");
  assert.equal(nextLive.hasOrphanConfigMap, false);
});
