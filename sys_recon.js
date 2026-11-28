/**
 * @file sys_recon.js
 * @version 1.1
 * @description FIXED REAL-TIME HARDWARE DIAGNOSTICS
 */

/** @param {NS} ns **/
export async function main(ns) {
    ns.disableLog("ALL");
    ns.ui.openTail();
    
    const CHAR_WIDTH = 50;
    const WINDOW_WIDTH = 500;
    const spinner = ["|", "/", "-", "\\"];
    let tick = 0;

    while (true) {
        // --- 1. ABSOLUTE TOP GAP FLUSH ---
        ns.clearLog();

        // --- 2. DATA AGGREGATION ---
        const home = ns.getServer("home");
        const homeRam = home.maxRam;
        const homeCores = home.cpuCores;

        let hnNodes = ns.hacknet.numNodes();
        let hnRam = 0;
        let hnCores = 0;
        
        for (let i = 0; i < hnNodes; i++) {
            let stats = ns.hacknet.getNodeStats(i);
            hnRam += stats.ram;   // Fixed property access
            hnCores += stats.cores; // Fixed property access
        }

        const pservs = ns.cloud.getServerNames();
        let pRam = 0;
        for (let s of pservs) {
            pRam += ns.getServerMaxRam(s);
        }

        const totalRam = homeRam + hnRam + pRam;
        const totalCores = homeCores + hnCores;

        // --- 3. RENDER ---
        let spinChar = spinner[tick % spinner.length];
        printBorder(ns, CHAR_WIDTH);
        printLine(ns, `SYSTEM DIAGNOSTICS v1.1 [${spinChar}]`, "", "", CHAR_WIDTH);
        printBorder(ns, CHAR_WIDTH, "├", "┤");

        printLine(ns, ">>> HOME SYSTEM", "", "\u001b[36m", CHAR_WIDTH);
        printLine(ns, "RAM:", ns.format.ram(homeRam), "", CHAR_WIDTH);
        printLine(ns, "CPU Cores:", homeCores, "", CHAR_WIDTH);
        printBorder(ns, CHAR_WIDTH, "├", "┤");

        printLine(ns, ">>> HACKNET FLEET", "", "\u001b[36m", CHAR_WIDTH);
        printLine(ns, "Active Nodes:", hnNodes, "", CHAR_WIDTH);
        printLine(ns, "Total HN RAM:", ns.format.ram(hnRam), "", CHAR_WIDTH);
        printLine(ns, "Total HN Cores:", hnCores, "", CHAR_WIDTH);
        printBorder(ns, CHAR_WIDTH, "├", "┤");

        printLine(ns, ">>> PURCHASED FLEET", "", "\u001b[36m", CHAR_WIDTH);
        printLine(ns, "Servers:", `${pservs.length} / ${ns.cloud.getServerLimit()}`, "", CHAR_WIDTH);
        printLine(ns, "Fleet RAM:", ns.format.ram(pRam), "", CHAR_WIDTH);
        printBorder(ns, CHAR_WIDTH, "├", "┤");

        printLine(ns, "NETWORK TOTAL RAM:", ns.format.ram(totalRam), "\u001b[32m", CHAR_WIDTH);
        printLine(ns, "NETWORK TOTAL CORES:", totalCores, "\u001b[32m", CHAR_WIDTH);
        printBorder(ns, CHAR_WIDTH, "└", "┘");

        ns.ui.resizeTail(WINDOW_WIDTH, 480);
        tick++;
        await ns.sleep(1000);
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