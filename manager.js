/** @param {NS} ns **/
export async function main(ns) {
    ns.disableLog("ALL");
    ns.ui.openTail();
    const CHAR_WIDTH = 50;
    const WINDOW_WIDTH = 485;
    const WINDOW_HEIGHT = 370;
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
        let server = ns.getServer("home");
        let currentNodes = ns.hacknet.numNodes();
        
        // Calculate Total Combined Production
        let totalProduction = 0;
        for (let i = 0; i < currentNodes; i++) {
            totalProduction += ns.hacknet.getNodeStats(i).production; // [cite: 183]
        }
        
        // Priority Sync: Find next program cost
        let nextCost = 0;
        let goalName = "ALL OWNED";
        for (let p of progs) {
            if (!ns.fileExists(p.name, "home")) { 
                nextCost = p.cost; 
                goalName = p.name;
                break; 
            }
        }
        
        // Dynamic Threshold: Base + Next Program Cost [cite: 57, 184]
        let threshold = (server.maxRam * 150000) + (server.cpuCores * 5000000) + nextCost; 
        let surplus = money - threshold;
        let displayBudget = (surplus > 0) ? surplus * 0.10 : 0; // [cite: 185]
        let workingBudget = displayBudget;

        // --- 2. RENDER ---
        let spinChar = spinner[tick % spinner.length];
        printBorder(ns, CHAR_WIDTH);
        printLine(ns, `RESOURCE MANAGER v5.2 [${spinChar}]`, "", "", CHAR_WIDTH);
        printBorder(ns, CHAR_WIDTH, "├", "┤");

        printLine(ns, "Current Funds:", `$${ns.format.number(money)}`, "", CHAR_WIDTH);
        printLine(ns, "Priority Goal:", goalName, "", CHAR_WIDTH);
        printLine(ns, "Goal Cost:", `$${ns.format.number(nextCost)}`, "", CHAR_WIDTH);
        printBorder(ns, CHAR_WIDTH, "├", "┤");

        // Combined Node Status
        printLine(ns, "Active Nodes:", currentNodes, "", CHAR_WIDTH); // [cite: 193]
        printLine(ns, "Combined Production:", `$${ns.format.number(totalProduction)}/s`, "", CHAR_WIDTH); // [cite: 193]
        printLine(ns, "Total Safety Floor:", `$${ns.format.number(threshold)}`, "", CHAR_WIDTH); // [cite: 194]
        printBorder(ns, CHAR_WIDTH, "├", "┤");

        let statusText = displayBudget > 0 ? "OPTIMIZING" : "PROTECTING";
        let statusColor = displayBudget > 0 ? "\u001b[32m" : "\u001b[33m"; // [cite: 197]
        printLine(ns, "STATUS:", statusText, statusColor, CHAR_WIDTH);
        printLine(ns, `Available Budget: $${ns.format.number(displayBudget)}`, "", "", CHAR_WIDTH);
        
        printBorder(ns, CHAR_WIDTH, "└", "┘");

        // --- 3. AUTOMATION ---
        if (workingBudget > 0) {
            if (currentNodes < 20 && ns.hacknet.getPurchaseNodeCost() < workingBudget) {
                ns.hacknet.purchaseNode(); // [cite: 187]
            }
            for (let i = 0; i < currentNodes; i++) {
                if (ns.hacknet.getLevelUpgradeCost(i, 1) < workingBudget) ns.hacknet.upgradeLevel(i, 1); // [cite: 188]
                if (ns.hacknet.getRamUpgradeCost(i, 1) < workingBudget) ns.hacknet.upgradeRam(i, 1); // [cite: 189]
                if (ns.hacknet.getCoreUpgradeCost(i, 1) < workingBudget) ns.hacknet.upgradeCore(i, 1); // [cite: 190]
            }
        }

        ns.ui.resizeTail(WINDOW_WIDTH, WINDOW_HEIGHT); 
        tick++;
        await ns.sleep(1000); 
    }
}

function printLine(ns, left, right, colorCode = "", width) {
    let lStr = String(left); 
    let rStr = String(right);
    let padding = (width - 4) - lStr.length - rStr.length; // [cite: 200]
    ns.print(`│ ${lStr}${" ".repeat(Math.max(1, padding))}${colorCode}${rStr}\u001b[0m │`);
}

function printBorder(ns, width, left = "┌", right = "┐") { 
    ns.print(`${left}${"─".repeat(width - 2)}${right}`); // [cite: 201]
}