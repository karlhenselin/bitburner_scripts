/** @param {NS} ns **/
export async function main(ns) {
    ns.disableLog("ALL"); 
    ns.ui.openTail();
    const WIDTH = 48; 
    const spinner = ["|", "/", "-", "\\"];
    let tick = 0;

    // --- SELF-POSITIONING ---
    // Snaps this Monitor window to Bottom-Center
    ns.ui.moveTail(625, 780); 
    ns.ui.resizeTail(472, 215 + (6 * 26)); // Auto-fit height

    // --- LAYOUT GRID ---
    // Coordinates extracted from your screenshot
    const modules = [
        // COLUMN 1: TACTICAL OPS (Left)
        { name: "hydra.js",      x: 0,    y: 0    }, // Top-Left (Main)
        { name: "contractor.js", x: 0,    y: 780  }, // Bottom-Left (Solvers)

        // COLUMN 2: RECON & MONITOR (Center)
        { name: "scanner.js",    x: 625,  y: 0    }, // Top-Center (Targets)
        // Note: startup.js sits here at y:780

        // COLUMN 3: LOGISTICS (Right)
        { name: "darkweb.js",    x: 1250, y: 0, completionCheck: "Formulas.exe" }, // Top-Right
        { name: "manager.js",    x: 1250, y: 260  }, // Mid-Right
        { name: "pserv.js",      x: 1250, y: 520  }  // Bot-Right
    ];

    while (true) {
        ns.clearLog(); 
        const bLine = (l="┌", r="┐") => ns.print(l + "─".repeat(WIDTH - 2) + r);
        const pRow = (c1, c2, c3) => {
            let line = `│ ${String(c1).padEnd(13)} | ${String(c2).padEnd(8)} | ${String(c3)}`;
            ns.print(line + " ".repeat(Math.max(0, WIDTH - line.length - 1)) + "│");
        };

        bLine(); ns.print(`│ HYDRA BOTNET MONITOR v1.6 [${spinner[tick % 4]}]`.padEnd(WIDTH-1) + "│");
        bLine("├", "┤"); pRow("MODULE", "STATUS", "DIAGNOSTICS"); bLine("├", "┤");

        for (let mod of modules) {
            let status = "OFFLINE", diag = "Idle";
            let isRunning = ns.scriptRunning(mod.name, "home");

            if (mod.completionCheck && ns.fileExists(mod.completionCheck, "home")) {
                status = "FINISHED"; diag = "Upgraded";
            } else if (isRunning) {
                status = "ONLINE"; diag = "Active";
            } else if (!ns.fileExists(mod.name)) {
                status = "MISSING"; diag = "Not Found";
            } else {
                let cost = ns.getScriptRam(mod.name);
                let free = ns.getServerMaxRam("home") - ns.getServerUsedRam("home");
                if (cost > free) {
                    status = "WAITING"; diag = `${ns.format.ram(cost)} RAM`;
                } else {
                    let pid = ns.run(mod.name);
                    if (pid !== 0) {
                        status = "BOOTING"; diag = `PID: ${pid}`;
                        await ns.sleep(150); 
                        // SNAP TO GRID
                        ns.ui.moveTail(mod.x, mod.y, pid);
                    } else { status = "CRASHED"; diag = "Error"; }
                }
            }
            pRow(mod.name, status, diag);
        }

        bLine("├", "┤"); ns.print(`│ Last Update: ${new Date().toLocaleTimeString().padEnd(WIDTH - 16)}│`);
        bLine("└", "┘"); 
        tick++; await ns.sleep(2000); 
    }
}