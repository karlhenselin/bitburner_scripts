# Hydra Botnet Manager
### Automated Distributed Hacking Suite for Bitburner v3.0.0

---

## Overview

The **Hydra Botnet Manager** is a comprehensive automation framework for Bitburner that manages all aspects of your hacking operation—from network reconnaissance and resource allocation to contract solving and darkweb purchases. This suite features intelligent priority-based fund management, real-time dashboards, and automated scaling.

---

## Features

- **Automated Network Exploitation**: Scan, root, and deploy scripts across all reachable servers
- **Dynamic Target Selection**: Prioritizes targets based on hacking level and available network resources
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

### `hydra.js` v12.2
**Primary hacking engine** - Distributed attack coordinator.

- **Function**: Manages hack/grow/weaken operations across entire network
- **Window Position**: Top-left (10, 10)
- **Key Features**:
  - Automatic target prioritization by max money
  - Dynamic scaling (1 target per 512GB RAM)
  - Real-time security/money monitoring
  - Idle server support routing
  - Income/XP tracking

**Display Columns**:
- `TARGET`: Server hostname
- `CASH (Avail / Max)`: Current/max money with percentage
- `SEC+`: Security level above minimum
- `ACT`: Current action (HACK/GROW/WEAK)

---

### `manager.js` v5.2
**Hacknet node fleet optimizer** with priority-aware budgeting.

- **Function**: Manages Hacknet node purchases and upgrades
- **Window Position**: Center-top (635, 10)
- **Budget Logic**:
  - Protects base threshold: `(RAM × 150k) + (Cores × 5M)`
  - Reserves funds for next darkweb program
  - Allocates 10% of surplus for node upgrades
- **Displays**:
  - Active node count
  - Combined production rate
  - Current priority goal (next program to purchase)

---

### `pserv.js` v3.7
**Cloud server fleet manager** with synchronized budgeting.

- **Function**: Purchases and upgrades cloud servers (Daemon-X series) via `ns.cloud`
- **Window Position**: Center-bottom (635, 750)
- **Strategy**:
  - Buys 8GB servers until `ns.cloud.getServerLimit()` is reached
  - Upgrades lowest-RAM server when fleet is full, up to `ns.cloud.getRamLimit()`
  - Syncs priority threshold with darkweb goals
- **Displays**:
  - Fleet status (current/max servers)
  - Minimum server RAM
  - Total fleet RAM
  - Budget availability

---

### `darkweb.js` v4.3
**Darkweb purchasing agent** - Auto-buys port openers and critical programs.

- **Function**: Terminal injection for automated darkweb purchases
- **Window Position**: Center-middle (635, 400)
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

### `scanner.js` v4.0
**Network reconnaissance dashboard** - Real-time target intel.

- **Function**: Displays all hackable servers with current status
- **Window Position**: Right-side (1145, 10)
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

These minimal scripts are deployed to compromised servers for distributed operations:

- `simple_hack.js`: Single-function hack execution
- `simple_grow.js`: Single-function grow execution
- `simple_weaken.js`: Single-function weaken execution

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
   budget = surplus > 0 ? surplus × 0.10 : 0
   ```

This ensures darkweb purchases are never blocked by premature resource spending.

---

### Target Selection Algorithm

Hydra uses adaptive target scaling:

```
Max Targets = floor(Total Network RAM / 512GB)
```

Targets are prioritized by:
1. Max money capacity (descending)
2. Security level (prioritize weakening)
3. Money percentage (grow if <90%)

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
| hydra.js | 12.2 | 2026-01-28 | Compacted CASH column, fixed TARGET alignment |
| pserv.js | 3.7 | 2026-11-28 | Migrated purchased-server APIs to Bitburner 3.0 `ns.cloud` |
| manager.js | 5.2 | - | Combined production display, priority sync |
| darkweb.js | 4.3 | - | Consolidated status line, progress tracking |
| scanner.js | 4.0 | 2026-01-27 | Added Current Money column |
| contractor.js | 3.7 | - | Intelligent skill-based filtering |
| sys_recon.js | 1.1 | 2026-11-28 | Migrated cloud fleet listing to `ns.cloud` |
| sys_load.js | 1.1 | - | Resource utilization tracking |
| dashboard.js | 66.0 | - | Top-lock scroll fix |

---

## Performance Considerations

- **RAM Usage**: Core modules use ~15-20GB combined
- **Update Frequency**: 
  - Hydra: 200ms (critical path)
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

### Darkweb Not Purchasing
**Symptom**: Funds available but no purchase
**Solution**: Check terminal for errors; may need manual Tor Router purchase first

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
const reserveRam = 32; // Change this value
```

### Changing Target Scaling
In `hydra.js`, modify:
```javascript
const ramPerTarget = 512; // Increase for fewer targets, decrease for more
```

### Budget Allocation Rate
In `manager.js` and `pserv.js`, modify:
```javascript
let budget = (surplus > 0) ? surplus * 0.10 : 0; // Change 0.10 to adjust percentage
```

---

## Credits

**Architecture**: Hydra Framework  
**Version**: Production Release v12.x  
**Game**: Bitburner v3.0.0  
**License**: Open Source

---

## Support

For bugs, suggestions, or contributions, consult your in-game logs or modify the scripts directly. All modules include detailed inline documentation and standardized border/print functions for easy customization.

**Happy Hacking!**

---

*"In chaos, we find order. In distribution, we find power."*  
— The Hydra Doctrine