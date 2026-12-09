# Hydra Botnet Manager
### Automated Distributed Hacking Suite for Bitburner v3.0.0

---

## Overview

The **Hydra Botnet Manager** is a comprehensive automation framework for Bitburner that manages all aspects of your hacking operation—from network reconnaissance and resource allocation to contract solving and darkweb purchases. This suite features intelligent priority-based fund management, real-time dashboards, and automated scaling.

---

## Features

- **Automated Network Exploitation**: Scan, root, and deploy scripts across all reachable servers
- **Dynamic Target Selection**: Ranks rooted servers by expected $/s (Formulas.exe when owned); prefers `$100m+` hosts, falls back to n00dles-class boxes after an augment install
- **Intelligent Resource Management**: Coordinates Hacknet nodes and cloud servers with priority-based budgeting
- **Darkweb Integration**: Automatically purchases port opener tools and critical programs
- **Contract Solver**: Detects and solves coding contracts with skill-based filtering
- **Real-Time Monitoring**: Multiple dashboard views for network status, resource utilization, and system diagnostics

---

## Quick Start

### Installation

1. Copy all `.js` files to your Bitburner `home` server
2. Run the startup script:
```
run startup.js
```

The startup script will automatically launch all modules and position their windows in an optimized layout.

---

## Bitburner 3.0

These scripts target **Bitburner v3.0.0**. Notable API mappings:

| Removed | Replacement |
|---------|-------------|
| `ns.formatNumber` / `ns.formatRam` | `ns.format.number` / `ns.format.ram` |
| `ns.getPurchasedServerLimit` | `ns.cloud.getServerLimit` |
| `ns.getPurchasedServers` | `ns.cloud.getServerNames` |
| `ns.getPurchasedServerCost` | `ns.cloud.getServerCost` |
| `ns.purchaseServer` | `ns.cloud.purchaseServer` |
| `ns.getPurchasedServerUpgradeCost` | `ns.cloud.getServerUpgradeCost` |
| `ns.upgradePurchasedServer` | `ns.cloud.upgradeServer` |
| `ns.getPurchasedServerMaxRam` | `ns.cloud.getRamLimit` |

`ns.scan()` may return IPs. Do not treat a missing `"darkweb"` string as “no TOR.”

---

## Core Modules

### `startup.js`
**Central orchestration script** that launches and monitors all other modules.

- **Function**: Boots all core systems with intelligent RAM-aware sequencing
- **Window Position**: Top-left (10, 10)
- **Features**:
  - Module health monitoring
  - PID tracking
  - Auto-restart on crash detection
  - Completion detection (e.g., darkweb goals)

---

### `hydra.js` v13.8
**Primary hacking engine** - Distributed attack coordinator.

- **Function**: Manages hack/grow/weaken operations across the rooted network
- **Window Position**: Top-left (10, 10)
- **Key Features**:
  - Ranks targets by $/s at min security (`ns.formulas.hacking` when Formulas.exe is owned)
  - Prefers money targets with max ≥ `$100m` (drops n00dles when real hosts exist); if none are rooted and hackable, falls back to any money server so post-augment Hack 1 still farms XP
  - Lists up to 16 money targets; stacked HWGW only on the top **4** primed HACK hosts
  - Picks the largest steal (90%→20%) that packs onto real per-host free RAM
  - Skips new batches when the fleet is ≥92% used (counts as `SKIP`, not a failed `BATCH`)
  - Stacks a weaken-time pipeline when RAM remains
  - Deploys onto `home` first so extra cores and free home RAM get used
  - Preps with available RAM instead of 50-thread drips
  - Footer shows `MODE: FORMULAS` when Formulas.exe is present

**Display Columns**:
- `TARGET`: Server hostname
- `CASH (Avail / Max)`: Fixed-width money (`1.000m` / `10.00m` / `100.0m`) plus padded percent
- `SEC+`: Security level above minimum
- `ACT`: Current action (HACK/GROW/WEAK)

---

### `manager.js` v5.3
**Hacknet node fleet optimizer** with priority-aware budgeting.

- **Function**: Manages home RAM, Hacknet node purchases, and node upgrades
- **Window Position**: Center-top (635, 10)
- **Budget Logic**:
  - Protects base threshold: `(RAM × 150k) + (Cores × 5M)`
  - Reserves funds for next darkweb program
  - Doubles home RAM whenever cash covers the upgrade plus the next darkweb program; needs Singularity (SF-4)
  - Allocates 10% of surplus for Hacknet while home RAM is maxed or too expensive this tick
- **Displays**:
  - Active node count
  - Combined production rate
  - Home RAM and next doubling cost (`MAXED` or `NEED SF-4`)
  - Current priority goal (next program to purchase)

---

### `pserv.js` v3.8
**Cloud server fleet manager** with synchronized budgeting.

- **Function**: Purchases and upgrades cloud servers (Daemon-X series) via `ns.cloud`
- **Window Position**: Center-bottom (635, 750)
- **Strategy**:
  - Buys 8GB servers until `ns.cloud.getServerLimit()` is reached
  - Upgrades lowest-RAM server when fleet is full, up to `ns.cloud.getRamLimit()`
  - Spends 25% of surplus (cash above the safety floor) on fleet upgrades
  - Syncs priority threshold with darkweb goals
- **Displays**:
  - Fleet status (current/max servers)
  - Minimum server RAM
  - Total fleet RAM
  - Budget availability

---

### `darkweb.js` v4.3
**Darkweb purchasing agent** - Auto-buys port openers and critical programs.

- **Function**: Buys TOR and programs via singularity when available, otherwise terminal injection
- **Window Position**: Center-middle (635, 400)
- **TOR detection**: `ns.serverExists("darkweb")` and hostname checks (not `scan("home").includes("darkweb")`, which fails when scan returns IPs)
- **TOR purchase command**: `buy TOR router` (not `buy Tor`)
- **Programs**: `home; connect darkweb; buy <file>; home`
- **Purchase Priority**:
  1. Tor Router ($200k)
  2. BruteSSH.exe ($500k)
  3. FTPCrack.exe ($1.5M)
  4. relaySMTP.exe ($5M)
  5. HTTPWorm.exe ($30M)
  6. SQLInject.exe ($250M)
  7. ServerProfiler.exe ($500k)
  8. DeepscanV1.exe ($500k)
  9. DeepscanV2.exe ($25M)
  10. AutoLink.exe ($1M)
  11. Formulas.exe ($5B)

**Safety Floor**: Maintains $100M + program cost reserve before purchasing.

**Auto-shutdown**: Closes window and exits when all programs are owned.

---

### `rundark.js`
**Darknet worm** - Probes nearby dnet hosts, cracks known `modelId`s, reallocates RAM, and loots caches.

- **Function**: `run rundark.js` from a rooted darknet host (usually after TOR). Copies `openRam.js` / `runCache.js` onto each cracked neighbor.
- **Password handling**: Empty string is valid (ZeroLogon). If a model cannot produce a password, that host is skipped instead of `exec`ing with `undefined`.
- **Supported models**: ZeroLogon, FreshInstall_1.0, DeskMemo_3.1, CloudBlare(tm), OctantVoxel, Factori-Os, PHP 5.4, DeepGreen, BellaCuore, Laika4, NIL, Pr0verFl0
- **DeepGreen**: Numeric only. Probe `000…`/`111…`/… to count each digit from the exact-match hint, then permute the collected digits.

---

### `scanner.js` v4.0
**Network reconnaissance dashboard** - Real-time target intel.

- **Function**: Displays money servers you can currently hack (not the full network graph)
- **Window Position**: Right-side (1145, 10)
- **Hidden**: `home`, `Daemon-*` / `pserv-*`, hosts with `$0` max money, and hosts above your hacking level
- **Display Columns**:
  - `TARGET`: Server name with root status indicator
  - `HACK`: Required hacking level
  - `RAM`: Server max RAM
  - `NOW $`: Current money available
  - `MAX $`: Maximum server capacity
- **Color Coding**:
  - Green `[+]`: Rooted and ready
  - Yellow `[!]`: Not yet rooted but accessible

---

### `contractor.js` v3.7
**Coding contract hunter** with intelligent skill filtering.

- **Function**: Scans network for contracts and attempts solutions
- **Window Position**: Right-bottom (1145, 570)
- **Supported Contract Types** (25 total):
  - Array/Graph algorithms
  - Stock trading optimizations
  - Compression (RLE, LZ)
  - Hamming codes
  - Path finding
  - Math expressions
  - IP generation
- **Skill Filtering**: Skips contracts that require higher hacking levels
- **Statistics**:
  - Total solved
  - Currently skipped (awaiting skill)
  - Last activity log

---

## Utility Scripts

### `sys_recon.js` v1.1
**Hardware diagnostics** - System-wide resource inventory.

- Displays Home, Hacknet, and cloud server stats
- Shows total network RAM and CPU cores
- Real-time monitoring of infrastructure capacity

---

### `sys_load.js` v1.1
**Resource utilization monitor** - Active task analysis.

- Network-wide RAM usage percentage
- Per-script RAM allocation breakdown
- Load balancing insights

---

### `dashboard.js` v66.0
**Tactical overview** - High-level operation status.

- Strategy indicator (EXP vs SAT farming)
- Income/XP rates
- Top 10 target status with timing predictions
- Action status (HACK/GROW/WEAK) with ETAs

---

## Helper Scripts

Hydra deploys `worker.js` (1.75GB) to rooted hosts for timed HWGW batches. Fallback singles if worker is missing:

- `worker.js`: Combined hack/grow/weaken with optional delay
- `simple_hack.js` / `simple_grow.js` / `simple_weaken.js`: Single-function fallbacks

**RAM Cost**: 1.75GB each

---

## Architecture

### Priority Budget System

All resource managers (manager.js, pserv.js) use synchronized priority budgeting:

1. **Calculate Safety Floor**:
   ```
   threshold = (Home RAM × 150k) + (Home Cores × 5M) + Next Program Cost
   ```

2. **Determine Surplus**:
   ```
   surplus = Current Funds - threshold
   ```

3. **Allocate Budget**:
   ```
   manager.js  Hacknet: surplus × 0.10
   pserv.js    Fleet:   surplus × 0.25
   ```

This ensures darkweb purchases are never blocked by premature resource spending.

---

### Target Selection Algorithm

Hydra ranks rooted, hackable servers with max money ≥ `$100m` by expected $/s on a **primed** server (min security, max money). If that set is empty (fresh install, Hack 1, no 2-port hosts yet), it ranks **any** rooted money server the same way so n00dles/foodnstuff still get attacked. With Formulas.exe:

```
score = (maxMoney × 0.20 × hackChance) / (weakenTime / 1000)
```

Without Formulas.exe it falls back to `maxMoney × 0.20 / cycleTime`.

It then takes targets in score order until estimated batch RAM would exceed **85%** of network RAM (cap **16**). Stacked HWGW runs only on the top **4** primed HACK hosts. Growth rate and min-sec are **not** extra multipliers (that was ranking n00dles over billion-dollar hosts). Once a `$100m+` host is rooted and within hacking level, tutorial boxes are dropped again.

---

### Action Logic

For each target, Hydra determines action based on:

| Condition | Action | Color |
|-----------|--------|-------|
| Security > Min + 3 | WEAKEN | Red |
| Money < Max × 0.9 | GROW | Yellow |
| Ready to hack | HACK | Green |

---

## Window Layout (In Progress)

This is still a work in progress and may not arrange themselves as shown and may require some manual movement and adjustments.

When launched via `startup.js`, modules should ideally arrange in this layout:

```
┌─────────────────┬─────────────────┬─────────────────┐
│  hydra.js       │  manager.js     │  scanner.js     │
│  (10, 10)       │  (635, 10)      │  (1145, 10)     │
│                 │                 │                 │
│                 ├─────────────────┤                 │
│                 │  darkweb.js     │                 │
│                 │  (635, 400)     ├─────────────────┤
│                 │                 │  contractor.js  │
│                 ├─────────────────┤  (1145, 570)    │
│                 │  pserv.js       │                 │
│                 │  (635, 750)     │                 │
└─────────────────┴─────────────────┴─────────────────┘
```

---

## Version History

| Script | Version | Last Update | Key Changes |
|--------|---------|-------------|-------------|
| hydra.js | 13.8 | 2026-12-01 | Top-4 primed HWGW, pack 90→20% steal, skip full-fleet retries |
| rundark.js | - | 2026-12-08 | Crack DeepGreen/NIL/Factori-Os/Pr0verFl0; skip undefined passwords |
| pserv.js | 3.8 | 2026-12-01 | Fleet upgrade budget is 25% of surplus (was 10%) |
| manager.js | 5.4 | 2026-11-29 | Buys home RAM as soon as cash covers the upgrade + next program |
| darkweb.js | 4.3 | 2026-11-28 | TOR hostname detection; `buy TOR router`; singularity fallback |
| scanner.js | 4.0 | 2026-01-27 | Added Current Money column |
| contractor.js | 3.7 | - | Intelligent skill-based filtering |
| sys_recon.js | 1.1 | 2026-11-28 | Migrated cloud fleet listing to `ns.cloud` |
| sys_load.js | 1.1 | - | Resource utilization tracking |
| dashboard.js | 66.0 | - | Top-lock scroll fix |

---

## Performance Considerations

- **RAM Usage**: Core modules use ~15-20GB combined
- **Update Frequency**: 
  - Hydra: 500ms (critical path)
  - Manager/Pserv: 1-2s (resource allocation)
  - Scanner: 200ms (recon)
  - Contractor: 1s (contract scanning)
- **Scalability**: Handles 100+ servers efficiently
- **Thread Optimization**: Maximizes available RAM on each server

---

## Troubleshooting

### Modules Not Starting
**Symptom**: Startup shows "WAITING" status
**Solution**: Free up RAM on home server (reduce manual scripts)

### Darkweb Keeps Buying TOR
**Symptom**: Terminal spam `buy Tor` / `Unrecognized item: tor` even though you own TOR
**Solution**: Use current `darkweb.js`. TOR is detected via `ns.serverExists("darkweb")`, not a raw scan string. Manual buy is `buy TOR router`.

### Scanner Only Shows ~18 Targets
**Symptom**: Recon list looks short
**Solution**: Scanner hides `home`, cloud servers, `$0` hosts, and anything above your hacking level. Later money servers appear as skill rises.

### Hydra Idle After Augment Install
**Symptom**: Empty target list, `INCOME: 0`, `ACTIVE: 0/8000` at Hack 1
**Solution**: Use current `hydra.js`. v13.8 farms n00dles-class servers until a `$100m+` host is rooted and hackable.

### Low Income Despite Many Targets
**Symptom**: Income stagnant with multiple active targets
**Solution**: Increase network RAM (buy more cloud servers or upgrade existing)

### Contracts Showing "SKIPPED"
**Symptom**: Contractor not solving available contracts
**Solution**: Normal behavior—some contracts require higher hacking skill

---

## Advanced Configuration

### Adjusting Reserved RAM
In `hydra.js`, modify:
```javascript
const RESERVE_RAM = 128; // Home RAM left free for other modules
```

### Changing Target Scaling
In `hydra.js`, modify:
```javascript
const MIN_MONEY = 1e8;            // Prefer these; fall back if none are hackable
const TARGET_RAM_FRACTION = 0.85; // Share of network RAM for HWGW batches
const MAX_TARGETS = 16;           // Hard cap on the money-target list
const MAX_PRIMED_BATCHES = 4;     // Stacked HWGW only on the best primed hosts
const RAM_FULL_FRACTION = 0.92;   // Skip new HWGW above this utilization
```

### Budget Allocation Rate
Hacknet (`manager.js`) uses 10% of surplus; the cloud fleet (`pserv.js`) uses 25%:
```javascript
let displayBudget = (surplus > 0) ? surplus * 0.10 : 0; // manager.js Hacknet
let budget = (surplus > 0) ? surplus * 0.25 : 0;        // pserv.js fleet
```

---

## Credits

**Architecture**: Hydra Framework  
**Version**: Production Release v13.x  
**Game**: Bitburner v3.0.0  
**License**: Open Source

---

## Support

For bugs, suggestions, or contributions, consult your in-game logs or modify the scripts directly. All modules include detailed inline documentation and standardized border/print functions for easy customization.

**Happy Hacking!**

---

*"In chaos, we find order. In distribution, we find power."*  
— The Hydra Doctrine