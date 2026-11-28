/** * @file pserv.js
 * @version 3.7
 * @description PRIVATE SERVER FLEET MANAGER
 * * Update: Added Current Funds and Fleet Status tracking.
 * * Update: Scaled priority threshold for Darkweb sync.
 */

/** @param {NS} ns **/
export async function main(ns) {
    ns.disableLog("ALL");
    ns.ui.openTail();
    
    const CHAR_WIDTH = 50;
    const WINDOW_WIDTH = 488;
    const WINDOW_HEIGHT = 370;
    const limit = ns.cloud.getServerLimit(); 
    const prefix = "Daemon-"; 
    const spinner = ["|", "/", "-", "\\"];
    let tick = 0;

    const progs = [
        { name: "BruteSSH.exe", cost: 500000 },
        { name: "FTPCrack.exe", cost: 1500000 },
        { name: "relaySMTP.exe", cost: 5000000 },
        { name: "HTTPWorm.exe", cost: 30000000 },
        { name: "SQLInject.exe", cost: 250000000 }
    ];

    while (true) {
        // --- 1. ABSOLUTE TOP GAP FLUSH ---
        ns.clearLog(); 

        let money = ns.getServerMoneyAvailable("home");
        let homeStats = ns.getServer("home");
        
        // Priority Sync: Find next program cost to protect funds
        let nextCost = 0;
        let goalName = "ALL OWNED";
        for (let p of progs) {
            if (!ns.fileExists(p.name, "home")) { 
                nextCost = p.cost; 
                goalName = p.name;
                break; 
            }
        }

        // Dynamic Threshold = Base (RAM/Cores) + Priority Program Cost 
        let threshold = (homeStats.maxRam * 150000) + (homeStats.cpuCores * 5000000) + nextCost;
        let surplus = money - threshold;
        let budget = (surplus > 0) ? surplus * 0.10 : 0; // [cite: 126]

        let currentServers = ns.cloud.getServerNames();
        let totalPservRam = 0;
        let minRam = Infinity;

        for (let server of currentServers) {
            let r = ns.getServerMaxRam(server);
            totalPservRam += r;
            if (r < minRam) minRam = r;
        }
        if (currentServers.length === 0) minRam = 0;

        // --- 2. RENDER ---
        let spinChar = spinner[tick % spinner.length];

        printBorder(ns, CHAR_WIDTH);
        printLine(ns, `FLEET MANAGER v3.7 [${spinChar}]`, "", "", CHAR_WIDTH);
        printBorder(ns, CHAR_WIDTH, "├", "┤");
        
        printLine(ns, "Current Funds:", `$${ns.format.number(money)}`, "", CHAR_WIDTH);
        printLine(ns, "Priority Goal:", goalName, "", CHAR_WIDTH);
        printLine(ns, "Safety Floor:", `$${ns.format.number(threshold)}`, "", CHAR_WIDTH);
        printBorder(ns, CHAR_WIDTH, "├", "┤");

        printLine(ns, "Fleet Status:", `${currentServers.length} / ${limit}`, "", CHAR_WIDTH); // 
        printLine(ns, "Min Server RAM:", ns.format.ram(minRam), "", CHAR_WIDTH);
        printLine(ns, "Total Fleet RAM:", ns.format.ram(totalPservRam), "", CHAR_WIDTH);
        printBorder(ns, CHAR_WIDTH, "├", "┤");

        let statusText = budget > 0 ? "UPGRADING" : "HOLDING"; // [cite: 132]
        let statusColor = budget > 0 ? "\u001b[32m" : "\u001b[33m"; // [cite: 132, 134]
        let detailText = budget > 0 ? `(Budget: $${ns.format.number(budget)})` : `(Saving for tool/floor)`;

        printLine(ns, "STATUS:", statusText, statusColor, CHAR_WIDTH);
        printLine(ns, detailText, "", "", CHAR_WIDTH);
            
        // --- 3. PURCHASING LOGIC ---
        if (budget > 0) {
            if (currentServers.length < limit) {
                if (ns.cloud.getServerCost(8) < budget) { // [cite: 136]
                    let i = 1; while (ns.serverExists(prefix + i)) i++;
                    ns.cloud.purchaseServer(prefix + i, 8); // [cite: 137]
                }
            } else {
                for (let server of currentServers) {
                    let currentRam = ns.getServerMaxRam(server);
                    if (currentRam === minRam) { // [cite: 138]
                        let nextTier = currentRam * 2; // [cite: 138]
                        if (nextTier <= ns.cloud.getRamLimit() && ns.cloud.getServerUpgradeCost(server, nextTier) < budget) {
                            ns.cloud.upgradeServer(server, nextTier); // [cite: 139]
                            break; 
                        }
                    }
                }
            }
        }
        
        printBorder(ns, CHAR_WIDTH, "└", "┘");
        ns.ui.resizeTail(WINDOW_WIDTH, WINDOW_HEIGHT);
        tick++;
        await ns.sleep(2000); // [cite: 141]
    }
}

function printLine(ns, left, right, colorCode = "", width) {
    let lStr = String(left); 
    let rStr = String(right);
    let padding = (width - 4) - lStr.length - rStr.length;
    ns.print(`│ ${lStr}${" ".repeat(Math.max(1, padding))}${colorCode}${rStr}\u001b[0m │`);
}

function printBorder(ns, width, left = "┌", right = "┐") { 
    ns.print(`${left}${"─".repeat(width - 2)}${right}`); 
}