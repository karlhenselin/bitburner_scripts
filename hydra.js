/**
 * @file hydra.js
 * @version 13.3
 * @description AUTOMATED DISTRIBUTED HACKING MANAGER - VALUE-PER-SECOND TARGETING
 * 
 * CHANGE LOG:
 * v13.3 (2026-11-28):
 *   - Rank targets by $/s at min security (Formulas.exe when owned)
 *   - Ignore low-value servers below MIN_MONEY (drops tutorial boxes)
 *   - Size target count from estimated batch RAM, not a 1024GB/target cap
 *   - Prep with available RAM instead of 50-thread drips
 *   - Stop dumping leftover RAM / home threads onto target #1
 *   - Track batch occupancy with end timestamps instead of setTimeout
 *   - Fixed-width cash column: 1.000m / 10.00m / 100.0m / 1000.
 * 
 * v13.2 (2026-01-28):
 *   - CRITICAL: Reduced max targets to ensure sufficient RAM per batch
 *   - CRITICAL: Implemented strict RAM reservation before batch deployment
 *   - Added pre-flight checks to prevent batch failures
 *   - Reduced concurrent batch limit to prevent RAM conflicts
 *   - Increased minimum RAM per target from 768GB to 1024GB
 *   - Added batch queue system to prevent overlapping batches
 *   - Target: >90% batch success rate
 * 
 * v13.1 (2026-01-28):
 *   - Fixed RAM allocation tracking
 *   - Added conservative thread limits
 * 
 * DEV NOTES:
 * - Score the primed server, not live growth/min-sec multipliers
 * - Only deploy batches when we can GUARANTEE all threads fit
 * 
 * @author Hydra Architecture / Claude Optimizations
 * @date 2026-11-28
 */

/** @param {NS} ns **/
export async function main(ns) {
  ns.disableLog("ALL");
  ns.ui.openTail();

  // === CONFIGURATION ===
  const CHAR_WIDTH = 63;
  const WINDOW_WIDTH = 615;
  const RESERVE_RAM = 128;         // Increased reserve for safety
  const HACK_PERCENT = 0.20;       // Stable 20% steal
  const BATCH_WINDOW = 2500;       // Increased to 2.5 seconds for more reliable timing
  const CACHE_TTL = 5000;
  const MIN_SECURITY_BUFFER = 3;
  const MIN_MONEY = 1e8;           // Ignore tutorial/low-value money targets
  const TARGET_RAM_FRACTION = 0.60; // Share of network RAM reserved for HWGW batches
  const MAX_TARGETS = 12;
  const MAX_CONCURRENT_BATCHES = 240;

  const WORKER_SCRIPT = "worker.js";
  const WORKER_RAM = 1.75;

  const SIMPLE_HACK = "simple_hack.js";
  const SIMPLE_GROW = "simple_grow.js";
  const SIMPLE_WEAK = "simple_weaken.js";

  const spinner = ["|", "/", "-", "\\"];
  let tick = 0;

  // === PERFORMANCE METRICS ===
  const metrics = {
    cycleTime: 0,
    totalBatches: 0,
    successfulBatches: 0,
    failedBatches: 0,
    skippedBatches: 0,
    ramUtilization: 0,
    simpleOps: 0,
    lastUpdate: Date.now()
  };

  // === BATCH QUEUE (end timestamps) ===
  const batchEnds = [];

  function pruneBatches() {
    const now = Date.now();
    for (let i = batchEnds.length - 1; i >= 0; i--) {
      if (batchEnds[i] <= now) batchEnds.splice(i, 1);
    }
  }

  // === SERVER CACHE ===
  class ServerCache {
    constructor(ttl) {
      this.ttl = ttl;
      this.cache = new Map();
      this.lastClear = Date.now();
    }

    get(ns, hostname) {
      const now = Date.now();
      if (now - this.lastClear > this.ttl) {
        this.cache.clear();
        this.lastClear = now;
      }

      if (!this.cache.has(hostname)) {
        this.cache.set(hostname, {
          maxMoney: ns.getServerMaxMoney(hostname),
          minSec: ns.getServerMinSecurityLevel(hostname),
          hackLevel: ns.getServerRequiredHackingLevel(hostname),
          maxRam: ns.getServerMaxRam(hostname),
          growth: ns.getServerGrowth(hostname),
          hackTime: ns.getHackTime(hostname),
          growTime: ns.getGrowTime(hostname),
          weakenTime: ns.getWeakenTime(hostname)
        });
      }

      return this.cache.get(hostname);
    }

    getLive(ns, hostname) {
      return {
        currentMoney: ns.getServerMoneyAvailable(hostname),
        currentSec: ns.getServerSecurityLevel(hostname),
        usedRam: ns.getServerUsedRam(hostname)
      };
    }
  }

  const serverCache = new ServerCache(CACHE_TTL);

  // === REAL-TIME RAM CALCULATOR ===
  function getAvailableRam(ns, servers, excludeHome = false) {
    let total = 0;
    for (let s of servers) {
      if (!ns.hasRootAccess(s)) continue;
      if (excludeHome && s === "home") continue;

      let free = ns.getServerMaxRam(s) - ns.getServerUsedRam(s);
      if (s === "home") free -= RESERVE_RAM;

      total += Math.max(0, free);
    }
    return total;
  }

  // === MAIN LOOP ===
  while (true) {
    const cycleStart = Date.now();
    pruneBatches();

    // 1. DISCOVER NETWORK
    let servers = ["home"];
    let totalNetworkRam = 0;

    for (let i = 0; i < servers.length; i++) {
      let scanResults = ns.scan(servers[i]);
      for (let s of scanResults) {
        if (!servers.includes(s)) servers.push(s);
      }
    }

    // 2. GAIN ROOT ACCESS
    const tools = [
      { name: "BruteSSH.exe", func: ns.brutessh },
      { name: "FTPCrack.exe", func: ns.ftpcrack },
      { name: "relaySMTP.exe", func: ns.relaysmtp },
      { name: "HTTPWorm.exe", func: ns.httpworm },
      { name: "SQLInject.exe", func: ns.sqlinject }
    ];

    for (let s of servers) {
      if (!ns.hasRootAccess(s)) {
        let portsOpen = 0;
        for (let tool of tools) {
          if (ns.fileExists(tool.name, "home")) {
            tool.func(s);
            portsOpen++;
          }
        }
        if (portsOpen >= ns.getServerNumPortsRequired(s)) {
          ns.nuke(s);
        }
      }
      if (ns.hasRootAccess(s)) {
        totalNetworkRam += ns.getServerMaxRam(s);
      }
    }

    // 3. SELECT TARGETS BY $/s, THEN FIT BATCHES INTO RAM
    const hasWorker = ns.fileExists(WORKER_SCRIPT, "home");
    const hasFormulas = ns.fileExists("Formulas.exe", "home");

    if (hasWorker) {
      for (const s of servers) {
        if (ns.hasRootAccess(s) && !ns.fileExists(WORKER_SCRIPT, s)) {
          await ns.scp(WORKER_SCRIPT, s, "home");
        }
      }
    }

    let allTargets = servers
      .filter(s => ns.hasRootAccess(s) && ns.getServerMaxMoney(s) >= MIN_MONEY)
      .map(s => ({
        hostname: s,
        score: scoreTarget(ns, s, hasFormulas),
        cached: serverCache.get(ns, s)
      }))
      .filter(t => t.score > 0)
      .sort((a, b) => b.score - a.score);

    const ramBudget = totalNetworkRam * TARGET_RAM_FRACTION;
    let usedEstimate = 0;
    let activeTargets = [];
    for (const t of allTargets) {
      const batchRam = estimateBatchRam(ns, t.hostname, hasFormulas);
      if (activeTargets.length > 0 && usedEstimate + batchRam > ramBudget) continue;
      activeTargets.push(t);
      usedEstimate += batchRam;
      if (activeTargets.length >= MAX_TARGETS) break;
    }
    if (activeTargets.length === 0 && allTargets.length > 0) {
      activeTargets = [allTargets[0]];
    }

    // 4. RENDER UI
    ns.clearLog();
    let spinChar = spinner[tick % spinner.length];

    printBorder(ns, CHAR_WIDTH);
    let ramStr = ns.format.ram(totalNetworkRam, 0);
    let utilPct = metrics.ramUtilization.toFixed(1);
    printTitle(ns, `HYDRA v13.3 [${spinChar}] RAM: ${ramStr} (${utilPct}%)`, CHAR_WIDTH);
    printBorder(ns, CHAR_WIDTH, "├", "┤");

    printRow(ns, "TARGET", "CASH (Avail / Max)", "SEC+", "ACT", "");
    printBorder(ns, CHAR_WIDTH, "├", "┤");

    // 5. EXECUTE OPERATIONS FOR EACH TARGET
    for (let targetData of activeTargets) {
      const target = targetData.hostname;
      const cached = targetData.cached;
      const live = serverCache.getLive(ns, target);

      const moneyPct = (live.currentMoney / cached.maxMoney) * 100;
      const secDiff = live.currentSec - cached.minSec;

      let status = "IDLE";
      let color = "\u001b[37m";

      if (secDiff > MIN_SECURITY_BUFFER) {
        status = "WEAK";
        color = "\u001b[31m";
      } else if (moneyPct < 85) {
        status = "GROW";
        color = "\u001b[33m";
      } else {
        status = "HACK";
        color = "\u001b[32m";
      }

      let moneyStr = `${formatFixedMoney(live.currentMoney)} / ${formatFixedMoney(cached.maxMoney)} (${moneyPct.toFixed(0).padStart(3)}%)`;
      let secStr = "+" + secDiff.toFixed(1);

      printRow(ns, target, moneyStr, secStr, status, color);

      // Deploy scripts
      if (hasWorker) {
        if (!ns.fileExists(WORKER_SCRIPT, target)) {
          await ns.scp(WORKER_SCRIPT, target, "home");
        }
      } else {
        const simpleScripts = [SIMPLE_HACK, SIMPLE_GROW, SIMPLE_WEAK];
        for (let script of simpleScripts) {
          if (ns.fileExists(script, "home") && !ns.fileExists(script, target)) {
            await ns.scp(script, target, "home");
          }
        }
      }

      pruneBatches();
      if (batchEnds.length >= MAX_CONCURRENT_BATCHES) {
        metrics.skippedBatches++;
        continue;
      }

      if (status === "HACK" && moneyPct >= 90 && hasWorker) {
        const availRam = getAvailableRam(ns, servers);
        const batchSuccess = executeBatchGuaranteed(ns, target, cached, live, servers, availRam);

        if (batchSuccess) {
          batchEnds.push(Date.now() + cached.weakenTime + BATCH_WINDOW);
        } else {
          executeSimpleOperation(ns, target, 'h', servers);
          metrics.simpleOps++;
        }
      } else if (status === "GROW") {
        if (hasWorker) {
          executeGrowBatchGuaranteed(ns, target, cached, servers);
        } else {
          executeSimpleOperation(ns, target, 'g', servers);
          metrics.simpleOps++;
        }
      } else if (status === "WEAK") {
        if (hasWorker) {
          executeWeakenBatchGuaranteed(ns, target, servers);
        } else {
          executeSimpleOperation(ns, target, 'w', servers);
          metrics.simpleOps++;
        }
      } else if (status === "HACK" && !hasWorker) {
        executeSimpleOperation(ns, target, 'h', servers);
        metrics.simpleOps++;
      }
    }

    // 6. FOOTER STATS
    printBorder(ns, CHAR_WIDTH, "├", "┤");
    printTitle(ns, `INCOME: ${ns.format.number(ns.getTotalScriptIncome()[0])}/sec`, CHAR_WIDTH);
    printTitle(ns, `EXP:    ${ns.format.number(ns.getTotalScriptExpGain())}/sec`, CHAR_WIDTH);
    let successRate = metrics.totalBatches > 0 ?
      ((metrics.successfulBatches / metrics.totalBatches) * 100).toFixed(1) : "0.0";
    printTitle(ns, `BATCH: ${metrics.successfulBatches}/${metrics.totalBatches} (${successRate}%)`, CHAR_WIDTH);
    printTitle(ns, `ACTIVE: ${batchEnds.length}/${MAX_CONCURRENT_BATCHES} | SKIP: ${metrics.skippedBatches}`, CHAR_WIDTH);
    if (!hasWorker) {
      printTitle(ns, `MODE: SIMPLE (missing worker.js)`, CHAR_WIDTH);
    } else if (hasFormulas) {
      printTitle(ns, `MODE: FORMULAS`, CHAR_WIDTH);
    }
    printBorder(ns, CHAR_WIDTH, "└", "┘");

    // 7. AUTO-RESIZE
    let lines = 14 + activeTargets.length;
    ns.ui.resizeTail(WINDOW_WIDTH, (lines * 23));

    // 8. UPDATE METRICS
    metrics.cycleTime = Date.now() - cycleStart;
    let usedRam = 0;
    for (let s of servers) {
      if (ns.hasRootAccess(s)) {
        usedRam += ns.getServerUsedRam(s);
      }
    }
    metrics.ramUtilization = (usedRam / totalNetworkRam) * 100;

    tick++;
    await ns.sleep(500);
  }

  // === TARGET SCORING ===

  /** Rank a primed server by expected $/s. Ignores live growth/min-sec multipliers. */
  function scoreTarget(ns, hostname, hasFormulas) {
    const maxMoney = ns.getServerMaxMoney(hostname);
    if (maxMoney < MIN_MONEY) return 0;
    if (ns.getServerRequiredHackingLevel(hostname) > ns.getHackingLevel()) return 0;

    if (hasFormulas) {
      const server = ns.getServer(hostname);
      const player = ns.getPlayer();
      server.hackDifficulty = server.minDifficulty;
      server.moneyAvailable = server.moneyMax;
      const weakenTime = ns.formulas.hacking.weakenTime(server, player);
      const chance = ns.formulas.hacking.hackChance(server, player);
      if (!(weakenTime > 0)) return 0;
      return (maxMoney * HACK_PERCENT * chance) / (weakenTime / 1000);
    }

    const cycleTime = Math.max(
      ns.getHackTime(hostname),
      ns.getGrowTime(hostname),
      ns.getWeakenTime(hostname)
    );
    if (!(cycleTime > 0)) return 0;
    return (maxMoney * HACK_PERCENT) / (cycleTime / 1000);
  }

  function estimateBatchRam(ns, hostname, hasFormulas) {
    let hackThreads;
    let growThreads;

    if (hasFormulas) {
      const server = ns.getServer(hostname);
      const player = ns.getPlayer();
      server.hackDifficulty = server.minDifficulty;
      server.moneyAvailable = server.moneyMax;
      const hp = ns.formulas.hacking.hackPercent(server, player);
      hackThreads = Math.max(1, Math.floor(HACK_PERCENT / Math.max(hp, 1e-12)));
      server.moneyAvailable = server.moneyMax * (1 - HACK_PERCENT);
      growThreads = Math.max(1, ns.formulas.hacking.growThreads(server, player, server.moneyMax));
    } else {
      const hackAmount = ns.getServerMaxMoney(hostname) * HACK_PERCENT;
      hackThreads = Math.floor(ns.hackAnalyzeThreads(hostname, hackAmount));
      if (!Number.isFinite(hackThreads) || hackThreads < 1) hackThreads = 1;
      growThreads = Math.ceil(ns.growthAnalyze(hostname, 1 / (1 - HACK_PERCENT)));
      if (!Number.isFinite(growThreads) || growThreads < 1) growThreads = 1;
    }

    const weakenThreads1 = Math.max(1, Math.ceil((hackThreads * 0.002) / 0.05));
    const weakenThreads2 = Math.max(1, Math.ceil((growThreads * 0.004) / 0.05));
    return (hackThreads + growThreads + weakenThreads1 + weakenThreads2) * WORKER_RAM;
  }

  // === GUARANTEED BATCH EXECUTION ===

  /** Execute batch ONLY if we can guarantee all threads fit */
  function executeBatchGuaranteed(ns, target, cached, live, servers, availableRam) {
    try {
      const hackAmount = Math.min(cached.maxMoney * HACK_PERCENT, live.currentMoney * 0.9);
      let hackThreads = Math.max(1, Math.floor(ns.hackAnalyzeThreads(target, hackAmount)));

      const growthNeeded = 1 / (1 - HACK_PERCENT);
      let growThreads = Math.max(1, Math.ceil(ns.growthAnalyze(target, growthNeeded)));

      const hackSecIncrease = hackThreads * 0.002;
      const growSecIncrease = growThreads * 0.004;
      let weakenThreads1 = Math.max(1, Math.ceil(hackSecIncrease / 0.05));
      let weakenThreads2 = Math.max(1, Math.ceil(growSecIncrease / 0.05));

      const totalThreadsNeeded = weakenThreads1 + weakenThreads2 + growThreads + hackThreads;
      const ramNeeded = totalThreadsNeeded * WORKER_RAM;

      if (ramNeeded > availableRam) {
        const scaleFactor = availableRam / ramNeeded;

        if (scaleFactor < 0.5) {
          metrics.skippedBatches++;
          return false;
        }

        hackThreads = Math.max(1, Math.floor(hackThreads * scaleFactor));
        growThreads = Math.max(1, Math.floor(growThreads * scaleFactor));
        weakenThreads1 = Math.max(1, Math.floor(weakenThreads1 * scaleFactor));
        weakenThreads2 = Math.max(1, Math.floor(weakenThreads2 * scaleFactor));
      }

      const delays = {
        w1: 0,
        w2: BATCH_WINDOW * 0.25,
        g: cached.weakenTime - cached.growTime + (BATCH_WINDOW * 0.5),
        h: cached.weakenTime - cached.hackTime + (BATCH_WINDOW * 0.75)
      };

      const deployed = deployThreadsStrict(ns, target, [
        { op: 'w', threads: weakenThreads1, delay: delays.w1 },
        { op: 'w', threads: weakenThreads2, delay: delays.w2 },
        { op: 'g', threads: growThreads, delay: delays.g },
        { op: 'h', threads: hackThreads, delay: delays.h }
      ], servers);

      if (deployed) {
        metrics.successfulBatches++;
        metrics.totalBatches++;
        return true;
      } else {
        metrics.failedBatches++;
        metrics.totalBatches++;
        return false;
      }
    } catch (error) {
      metrics.failedBatches++;
      metrics.totalBatches++;
      return false;
    }
  }

  function executeGrowBatchGuaranteed(ns, target, cached, servers) {
    const availRam = getAvailableRam(ns, servers);
    const live = serverCache.getLive(ns, target);
    const current = Math.max(live.currentMoney, 1);
    const ratio = Math.max(1.01, cached.maxMoney / current);
    let growThreadsNeeded = Math.ceil(ns.growthAnalyze(target, ratio));
    if (!Number.isFinite(growThreadsNeeded) || growThreadsNeeded < 1) growThreadsNeeded = 1;

    const maxThreads = Math.max(1, Math.floor((availRam * 0.5) / WORKER_RAM));
    const growThreads = Math.min(growThreadsNeeded, maxThreads);
    const weakenThreads = Math.max(1, Math.ceil((growThreads * 0.004) / 0.05));
    const ramNeeded = (growThreads + weakenThreads) * WORKER_RAM;
    if (ramNeeded > availRam) return;

    deployThreadsStrict(ns, target, [
      { op: 'w', threads: weakenThreads, delay: 0 },
      { op: 'g', threads: growThreads, delay: cached.weakenTime - cached.growTime + 100 }
    ], servers);
  }

  function executeWeakenBatchGuaranteed(ns, target, servers) {
    const availRam = getAvailableRam(ns, servers);
    const live = serverCache.getLive(ns, target);
    const cached = serverCache.get(ns, target);
    const secDiff = Math.max(0, live.currentSec - cached.minSec);
    const threadsNeeded = Math.max(1, Math.ceil(secDiff / 0.05));
    const maxThreads = Math.max(1, Math.floor((availRam * 0.5) / WORKER_RAM));
    const threads = Math.min(threadsNeeded, maxThreads);
    if (threads * WORKER_RAM > availRam) return;

    deployThreadsStrict(ns, target, [
      { op: 'w', threads, delay: 0 }
    ], servers);
  }

  function executeSimpleOperation(ns, target, operation, servers) {
    const scriptMap = { 'h': SIMPLE_HACK, 'g': SIMPLE_GROW, 'w': SIMPLE_WEAK };
    const script = scriptMap[operation];

    if (!ns.fileExists(script, "home")) return;

    for (let server of servers) {
      if (!ns.hasRootAccess(server) || server === target) continue;

      let free = ns.getServerMaxRam(server) - ns.getServerUsedRam(server);
      if (server === "home") free -= RESERVE_RAM;

      let threads = Math.floor(free / WORKER_RAM);
      if (threads > 5) {
        if (!ns.fileExists(script, server)) ns.scp(script, server, "home");
        ns.exec(script, server, threads, target);
        return;
      }
    }
  }

  /** STRICT deployment - checks RAM before EVERY thread deployment */
  function deployThreadsStrict(ns, target, operations, servers) {
    let deployableServers = servers.filter(s => {
      if (!ns.hasRootAccess(s)) return false;
      if (s === target) return false;
      return ns.getServerMaxRam(s) > 0;
    });

    deployableServers.sort((a, b) => {
      let freeA = ns.getServerMaxRam(a) - ns.getServerUsedRam(a);
      let freeB = ns.getServerMaxRam(b) - ns.getServerUsedRam(b);
      if (a === "home") freeA -= RESERVE_RAM;
      if (b === "home") freeB -= RESERVE_RAM;
      return freeB - freeA;
    });

    for (let op of operations) {
      let remaining = op.threads;

      for (let server of deployableServers) {
        if (remaining <= 0) break;

        let free = ns.getServerMaxRam(server) - ns.getServerUsedRam(server);
        if (server === "home") free -= RESERVE_RAM;

        let threadsHere = Math.min(remaining, Math.floor(free / WORKER_RAM));
        if (threadsHere > 0) {
          const pid = ns.exec(WORKER_SCRIPT, server, threadsHere, op.op, target, op.delay);

          if (pid === 0) {
            return false;
          }

          remaining -= threadsHere;
        }
      }

      if (remaining > 0) {
        return false;
      }
    }

    return true;
  }

  // === LAYOUT ENGINE ===
  function printBorder(ns, width, left = "┌", right = "┐") {
    ns.print(left + "─".repeat(width - 2) + right);
  }

  function printTitle(ns, title, width) {
    let tStr = String(title);
    let padding = (width - 4) - tStr.length;
    ns.print(`│ ` + tStr + " ".repeat(Math.max(0, padding)) + ` │`);
  }

  /** 5-char mantissa + suffix: 1.000m, 10.00m, 100.0m, 1000.m */
  function formatFixedMoney(n) {
    if (!Number.isFinite(n) || n === 0) return "0.000 ";
    let v = Math.abs(n);
    const suffixes = ["", "k", "m", "b", "t", "q"];
    let i = 0;
    while (v >= 1000 && i < suffixes.length - 1) {
      v /= 1000;
      i++;
    }

    let decimals = v < 10 ? 3 : v < 100 ? 2 : v < 1000 ? 1 : 0;
    if (decimals === 0) v = Math.round(v);
    else {
      const f = 10 ** decimals;
      v = Math.round(v * f) / f;
    }
    if (v >= 1000 && i < suffixes.length - 1) {
      v /= 1000;
      i++;
      decimals = 3;
    }

    const num = decimals === 0 ? `${Math.round(v)}.` : v.toFixed(decimals);
    return (num + (suffixes[i] || " ")).padEnd(6);
  }

  function printRow(ns, c1, c2, c3, c4, color) {
    let s1 = String(c1).padEnd(16);
    let s2 = String(c2).padEnd(24);
    let s3 = String(c3).padEnd(6);
    let s4 = String(c4).padEnd(4);

    if (color) {
      ns.print(`│ ${s1} | ${s2} | ${s3} | ${color}${s4}\u001b[0m │`);
    } else {
      ns.print(`│ ${s1} | ${s2} | ${s3} | ${s4} │`);
    }
  }
}
