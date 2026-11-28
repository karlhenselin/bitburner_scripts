/**
 * @file scanner.js
 * @version 4.0
 * @description TARGET RECON DASHBOARD
 * * Added "Current Money" column.
 * * Fixed column alignment to match border width (63 chars).
 * * @date 2026-01-27
 */

/** @param {NS} ns **/
export async function main(ns) {
    ns.disableLog("ALL");
    ns.ui.openTail();
    
    // LAYOUT CONFIG
    const WINDOW_WIDTH = 615; // Matches your "Perfect" size
    const CHAR_WIDTH = 63;    // Matches the internal text width of Hydra
    
    const spinner = ["|", "/", "-", "\\"];
    let tick = 0;

    while(true) {
        let servers = ["home"];
        for (let i = 0; i < servers.length; i++) {
            let scanned = ns.scan(servers[i]);
            for (let j = 0; j < scanned.length; j++) if (!servers.includes(scanned[j])) servers.push(scanned[j]);
        }
        servers.sort((a, b) => ns.getServerRequiredHackingLevel(a) - ns.getServerRequiredHackingLevel(b));

        ns.clearLog();
        let spinChar = spinner[tick % spinner.length];
        
        // Header
        printBorder(ns, CHAR_WIDTH);
        printTitle(ns, `TARGET LIST v1.2 [${spinChar}]`, CHAR_WIDTH);
        printBorder(ns, CHAR_WIDTH, "├", "┤");
        
        // Column Headers (Updated with NOW $)
        printRow(ns, "TARGET", "HACK", "RAM", "NOW $", "MAX $", "", CHAR_WIDTH);
        printBorder(ns, CHAR_WIDTH, "├", "┤");

        let visibleRows = 0;
        let visibleCount = 0;
        let readyCount = 0;

        for (let s of servers) {
            if (s.includes("pserv-") || s.includes("Daemon-")) continue; 
            if (s === "home") continue;

            let hack = ns.getServerRequiredHackingLevel(s);
            let maxRam = ns.getServerMaxRam(s);
            let maxMoneyVal = ns.getServerMaxMoney(s);
            let currMoneyVal = ns.getServerMoneyAvailable(s); // NEW
            let playerHack = ns.getHackingLevel();

            if (maxMoneyVal === 0) continue;
            if (hack > playerHack) continue;

            let rooted = ns.hasRootAccess(s);
            let maxMoneyStr = ns.format.number(maxMoneyVal);
            let currMoneyStr = ns.format.number(currMoneyVal); // NEW
            
            let prefix = "[!]"; 
            let color = "\u001b[33m"; // Yellow

            if (rooted) { prefix = "[+]"; color = "\u001b[32m"; } // Green
            else { readyCount++; }
            visibleCount++;
            visibleRows++;

            let targetStr = `${prefix} ${s}`;
            
            // Render Row
            printRow(ns, targetStr, hack, maxRam + "G", currMoneyStr, maxMoneyStr, color, CHAR_WIDTH);
        }
        
        // Footer
        printBorder(ns, CHAR_WIDTH, "├", "┤");
        printTitle(ns, `TARGETS: ${visibleCount} | NEEDS ROOT: ${readyCount}`, CHAR_WIDTH);
        printBorder(ns, CHAR_WIDTH, "└", "┘");
        
        // Auto-Resize
        let totalLines = 9 + visibleRows;
        ns.ui.resizeTail(WINDOW_WIDTH, (totalLines * 23) + 36);

        tick++;
        await ns.sleep(200); 
    }
}

// --- LAYOUT ENGINE ---
function printBorder(ns, width, left="┌", right="┐") { 
    ns.print(left + "─".repeat(width - 2) + right); 
}

function printTitle(ns, title, width) {
    let tStr = String(title);
    let padding = (width - 4) - tStr.length;
    ns.print(`│ ` + tStr + " ".repeat(Math.max(0, padding)) + ` │`);
}

function printRow(ns, c1, c2, c3, c4, c5, color, width) {
    // LAYOUT MATH:
    // Target(21) + Hack(4) + Ram(4) + Now(9) + Max(9) = 47 chars
    // Separators " | " (3 chars * 4) = 12 chars
    // Borders "│ " (2) + " │" (2) = 4 chars
    // TOTAL: 47 + 12 + 4 = 63 CHARS (Matches Header!)
    
    let s1 = String(c1).padEnd(21);
    let s2 = String(c2).padEnd(4);
    let s3 = String(c3).padEnd(4);
    let s4 = String(c4).padEnd(9);
    let s5 = String(c5).padEnd(9);
    
    if (color) {
        // Color only applies to the Target Name column
        ns.print(`│ ${color}${s1}\u001b[0m | ${s2} | ${s3} | ${s4} | ${s5} │`);
    } else {
        ns.print(`│ ${s1} | ${s2} | ${s3} | ${s4} | ${s5} │`);
    }
}