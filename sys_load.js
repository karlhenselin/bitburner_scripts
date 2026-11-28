/** @param {NS} ns **/
export async function main(ns) {
    ns.disableLog("ALL");
    ns.ui.openTail();
    const CHAR_WIDTH = 50;
    const WINDOW_WIDTH = 500;
    const spinner = ["|", "/", "-", "\\"];
    let tick = 0;

    while (true) {
        ns.clearLog(); // Absolute Top Flush

        let servers = ["home"];
        for (let i = 0; i < servers.length; i++) {
            let scanResults = ns.scan(servers[i]);
            for (let s of scanResults) if (!servers.includes(s)) servers.push(s);
        }

        let totalRam = 0, usedRam = 0, tasks = new Map();
        for (let s of servers) {
            if (ns.hasRootAccess(s)) {
                totalRam += ns.getServerMaxRam(s);
                usedRam += ns.getServerUsedRam(s);
                for (let p of ns.ps(s)) {
                    let cost = ns.getScriptRam(p.filename, s) * p.threads;
                    tasks.set(p.filename, (tasks.get(p.filename) || 0) + cost);
                }
            }
        }

        let sorted = [...tasks.entries()].sort((a, b) => b[1] - a[1]);
        let usagePct = (usedRam / totalRam) * 100;
        
        printBorder(ns, CHAR_WIDTH);
        printLine(ns, `RESOURCE UTILIZATION v1.1 [${spinner[tick%4]}]`, "", "", CHAR_WIDTH);
        printBorder(ns, CHAR_WIDTH, "├", "┤");
        printLine(ns, "NETWORK LOAD:", `${usagePct.toFixed(1)}%`, usagePct > 90 ? "\u001b[31m" : "\u001b[32m", CHAR_WIDTH);
        printBorder(ns, CHAR_WIDTH, "├", "┤");
        printLine(ns, "ACTIVE TASKS", "RAM ALLOCATED", "\u001b[36m", CHAR_WIDTH);
        
        for (let [name, ram] of sorted) {
            printLine(ns, name, ns.format.ram(ram), "", CHAR_WIDTH);
        }

        printBorder(ns, CHAR_WIDTH, "└", "┘");
        ns.ui.resizeTail(WINDOW_WIDTH, 180 + (sorted.length * 25));
        tick++;
        await ns.sleep(1000);
    }
}
// Use same printLine and printBorder functions as manager.js
function printLine(ns, l, r, c, w) { let pad = (w - 4) - String(l).length - String(r).length; ns.print(`│ ${l}${" ".repeat(Math.max(1, pad))}${c}${r}\u001b[0m │`); }
function printBorder(ns, w, l = "┌", r = "┐") { ns.print(`${l}${"─".repeat(w - 2)}${r}`); }
