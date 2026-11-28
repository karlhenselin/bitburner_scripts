/** @param {NS} ns **/
export async function main(ns) {
  ns.disableLog("ALL"); 
  ns.ui.openTail();
  
  const CHAR_WIDTH = 50;
  const WINDOW_WIDTH = 485;
  const WINDOW_HEIGHT = 319;
  const spinner = ["|", "/", "-", "\\"];
  let tick = 0;

  const baseThreshold = 100000000; 

  const programs = [
    { name: "BruteSSH.exe", cost: 5e5 },
    { name: "FTPCrack.exe", cost: 1.5e6 },
    { name: "relaySMTP.exe", cost: 5e6 },
    { name: "HTTPWorm.exe", cost: 3e7 },
    { name: "SQLInject.exe", cost: 2.5e8 },
    { name: "ServerProfiler.exe", cost: 5e5 },
    { name: "DeepscanV1.exe", cost: 5e5 },
    { name: "DeepscanV2.exe", cost: 2.5e7 },
    { name: "AutoLink.exe", cost: 1e6 },
    { name: "Formulas.exe", cost: 5e9 }
  ];

  while (true) {
    ns.clearLog(); // Absolute top gap flush

    let money = ns.getServerMoneyAvailable("home");
    let nextTarget = "COMPLETED";
    let targetCost = 0;
    let ownedCount = 0;
    let hasTor = ns.scan("home").includes("darkweb");

    for (let p of programs) {
      if (ns.fileExists(p.name, "home")) {
        ownedCount++;
      } else if (nextTarget === "COMPLETED") {
        nextTarget = p.name;
        targetCost = p.cost;
      }
    }

    if (!hasTor) {
      nextTarget = "Tor Router";
      targetCost = 2e5;
    }

    let totalNeeded = baseThreshold + targetCost;
    let spinChar = spinner[tick % 4];

    // --- RENDER ---
    printBorder(ns, CHAR_WIDTH);
    printLine(ns, `DARKWEB ADVISOR v4.3 [${spinChar}]`, "", "", CHAR_WIDTH);
    printBorder(ns, CHAR_WIDTH, "├", "┤");
    printLine(ns, "Current Funds:", `$${ns.format.number(money)}`, "", CHAR_WIDTH);
    printLine(ns, "Priority Floor:", `$${ns.format.number(totalNeeded)}`, "", CHAR_WIDTH);
    printBorder(ns, CHAR_WIDTH, "├", "┤");

    if (nextTarget !== "COMPLETED") {
      printLine(ns, "GOAL:", nextTarget, "", CHAR_WIDTH);
      printLine(ns, "COST:", `$${ns.format.number(targetCost)}`, "", CHAR_WIDTH);
      printBorder(ns, CHAR_WIDTH, "├", "┤");

      if (money >= totalNeeded) {
        printLine(ns, "ACTION:", "BUYING...", "\u001B[32m", CHAR_WIDTH);
        // Progress tracked even during purchase phase
        printLine(ns, "STATUS:", `Ready | Progress: ${ownedCount}/10`, "", CHAR_WIDTH);
      } else {
        printLine(ns, "ACTION:", "SAVING", "\u001B[33m", CHAR_WIDTH);
        // CONSOLIDATED LINE: Need and Progress combined
        let needStr = `$${ns.format.number(totalNeeded - money)}`;
        printLine(ns, `Need: ${needStr}`, `Prog: ${ownedCount}/10`, "", CHAR_WIDTH);
      }
      
      if (money >= totalNeeded) {
        let cmd = nextTarget === "Tor Router" ? "buy Tor" : `buy ${nextTarget}`;
        if (injectTerminalCommand(cmd)) {
          ns.toast(`Purchased ${nextTarget}`, "success");
          await ns.sleep(2000); 
        }
      }
    } else {
      printLine(ns, "ALL 10 PROGRAMS OWNED", "", "\u001B[32m", CHAR_WIDTH);
      printLine(ns, "CLOSING INTERFACE...", "", "\u001B[31m", CHAR_WIDTH);
      printBorder(ns, CHAR_WIDTH, "└", "┘");
      
      await ns.sleep(5000); 
      ns.ui.closeTail(); 
      ns.exit();         
    }

    printBorder(ns, CHAR_WIDTH, "└", "┘");
    ns.ui.resizeTail(WINDOW_WIDTH, WINDOW_HEIGHT);
    tick++;
    await ns.sleep(2000); 
  }
}

function injectTerminalCommand(command) {
  const tIn = document.getElementById("terminal-input");
  if (!tIn) return false;
  const handler = Object.keys(tIn).find(k => k.startsWith("__reactProps"));
  tIn.value = command;
  tIn[handler].onChange({ target: tIn });
  tIn[handler].onKeyDown({ key: 'Enter', keyCode: 13, which: 13, preventDefault: () => null });
  return true;
}

function printLine(ns, l, r, c, w) {
  let lStr = String(l), rStr = String(r);
  let pad = (w - 4) - lStr.length - rStr.length;
  ns.print(`│ ${lStr}${" ".repeat(Math.max(1, pad))}${c}${rStr}\u001b[0m │`);
}

function printBorder(ns, w, l = "┌", r = "┐") {
  ns.print(`${l}${"─".repeat(w - 2)}${r}`);
}