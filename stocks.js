/**
 * @file stock_hydra.js
 * @version 1.7
 * @description AUTOMATED STOCK TRADING & PORTFOLIO MANAGER
 * * New: Stop-Loss Logic, Recovery Mode (Auto-Rebuild), Bankruptcy Protection.
 */

/** @param {NS} ns **/
export async function main(ns) {
  ns.disableLog("ALL");
  ns.ui.openTail();

  // =========================================================
  // --- CONFIGURATION ---------------------------------------
  // =========================================================
  
  // 1. FUNDS & STRATEGY
  const INITIAL_FUND = 1000000000;   // 1b Start (Baseline for recovery)
  let targetTradeFunds = INITIAL_FUND; 
  
  const STANDARD_REINVEST = 0.10;    // Normal: Keep 10%, Take 90%
  const RECOVERY_REINVEST = 1.00;    // Recovery: Keep 100% until baseline reached
  
  const BUY_THRESHOLD = 0.60;
  const SELL_THRESHOLD = 0.50;
  const SHORT_THRESHOLD = 0.40;
  const COVER_THRESHOLD = 0.50;
  
  // SAFETY NETS
  const STOP_LOSS_PCT = 0.10;        // SELL if investment loses 10% value
  const MIN_RESERVE = 50000000;      // 50m Minimum. Stop buying if funds drop below this.

  const COMMISSION = 100000;
  const SAVE_FILE = "stock_stats.txt";

  // 2. WINDOW SIZE
  const WINDOW_WIDTH = 800; 
  const WINDOW_HEIGHT = 0; 

  // 3. COLUMN WIDTHS
  const C = {
    SYM: 5,
    TYPE: 5,
    SHARE: 8,
    AVG: 8,
    CURR: 8,
    FCST: 8,
    STAT: 6,
    PROF: 10
  };
  
  // =========================================================

  const TOTAL_BORDER_CHARS = Object.values(C).reduce((a, b) => a + b, 0) + (Object.keys(C).length - 1) * 3 + 4;

  let canShort = true;
  let lifetimeProfit = 0;

  if (ns.fileExists(SAVE_FILE)) {
      try { lifetimeProfit = JSON.parse(ns.read(SAVE_FILE)).lifetime; } catch(e) { lifetimeProfit = 0; }
  }

  const spinner = ["|", "/", "-", "\\"];
  let tick = 0;
  let sessionProfit = 0;

  while (true) {
    const symbols = ns.stock.getSymbols();
    let portfolioValue = 0;
    let activePositions = [];
    
    // Determine Reinvestment Mode
    let isRecovery = targetTradeFunds < INITIAL_FUND;
    let currentReinvestRate = isRecovery ? RECOVERY_REINVEST : STANDARD_REINVEST;

    // --- MARKET SCAN & EXECUTION ---
    for (const sym of symbols) {
      const forecast = ns.stock.getForecast(sym);
      const [shares, avgPx, sharesShort, avgPxShort] = ns.stock.getPosition(sym);
      const bidPrice = ns.stock.getBidPrice(sym);
      const askPrice = ns.stock.getAskPrice(sym);
      const maxShares = ns.stock.getMaxShares(sym);

      let status = "IDLE";
      let posType = "---";
      let profit = 0;
      let costBasis = 0;
      let currentValue = 0;

      // LONG POSITIONS
      if (shares > 0) {
        posType = "LONG";
        costBasis = shares * avgPx;
        currentValue = shares * bidPrice;
        profit = currentValue - costBasis;
        portfolioValue += currentValue;
        
        let pctChange = (currentValue - costBasis) / costBasis;

        // STOP LOSS TRIGGER
        if (pctChange <= -STOP_LOSS_PCT) {
             sellLong(sym, shares, avgPx, "STOP");
             status = "STOP";
        }
        else if (forecast <= SELL_THRESHOLD) {
             sellLong(sym, shares, avgPx, "EXIT");
             status = "EXIT";
        } 
        else if (forecast >= BUY_THRESHOLD && shares < maxShares) {
             if (buyStock(ns, sym, askPrice, maxShares - shares, "LONG")) status = "BUY+";
             else status = "HOLD";
        } 
        else status = "HOLD";
      } 
      
      // SHORT POSITIONS
      else if (sharesShort > 0) {
        posType = "SHRT";
        costBasis = sharesShort * avgPxShort;
        // Logic for short value: You profit if price goes down. 
        // Value = Initial Liability + (Profit/Loss). 
        // Simpler way: Profit = (AvgSell - CurrBuy) * Shares.
        profit = (avgPxShort - askPrice) * sharesShort;
        portfolioValue += sharesShort * (avgPxShort + (avgPxShort - askPrice)); // Estimated cash value
        
        // Short ROI is tricky, roughly: profit / initial_liability
        let pctChange = profit / costBasis;

        // STOP LOSS TRIGGER
        if (pctChange <= -STOP_LOSS_PCT) {
             sellShort(sym, sharesShort, avgPxShort, "STOP");
             status = "STOP";
        }
        else if (forecast >= COVER_THRESHOLD) {
             sellShort(sym, sharesShort, avgPxShort, "EXIT");
             status = "EXIT";
        }
        else if (canShort && forecast <= SHORT_THRESHOLD && sharesShort < maxShares) {
             if (buyStock(ns, sym, bidPrice, maxShares - sharesShort, "SHORT")) status = "SHT+";
             else status = "HOLD";
        }
        else status = "HOLD";
      }

      // NEW ENTRIES (Only if funds are healthy)
      else if (targetTradeFunds > MIN_RESERVE) {
        if (forecast >= BUY_THRESHOLD) {
          if (buyStock(ns, sym, askPrice, maxShares, "LONG")) status = "BUY";
        } 
        else if (canShort && forecast <= SHORT_THRESHOLD) {
          if (buyStock(ns, sym, bidPrice, maxShares, "SHORT")) status = "SHORT";
        }
      }

      if (shares > 0 || sharesShort > 0 || status.includes("BUY") || status.includes("SHORT") || status === "EXIT" || status === "STOP") {
        activePositions.push({ sym, shares, sharesShort, avgPx, avgPxShort, bidPrice, askPrice, forecast, status, posType, profit });
      }
    }

    // --- RENDER UI ---
    ns.clearLog();
    let spinChar = spinner[tick % spinner.length];
    
    // Status Tags
    let modeStr = canShort ? "ALL" : "LNG"; 
    let recovStr = isRecovery ? "\u001b[33m[REBUILD]\u001b[0m" : "\u001b[32m[NORMAL]\u001b[0m"; // Yellow REBUILD or Green NORMAL
    if (targetTradeFunds <= MIN_RESERVE) recovStr = "\u001b[31m[LOW FUNDS]\u001b[0m";

    printBorder(ns, TOTAL_BORDER_CHARS);
    printTitle(ns, `HYDRA v1.7 [${spinChar}] FUND: ${ns.format.number(targetTradeFunds)} [${modeStr}] ${recovStr}`, TOTAL_BORDER_CHARS);
    printBorder(ns, TOTAL_BORDER_CHARS, "├", "┤");
    
    printRow(ns, C, "SYM", "TYPE", "SHARES", "AVG", "CURR", "FCST", "STAT", "PROFIT", "");
    printBorder(ns, TOTAL_BORDER_CHARS, "├", "┤");

    for (let p of activePositions) {
      if (p.status === "EXIT" || p.status === "STOP") continue; 
      
      let sharesDisplay = p.posType === "LONG" ? p.shares : p.sharesShort;
      let avgPxDisplay = p.posType === "LONG" ? p.avgPx : p.avgPxShort;
      let currPxDisplay = p.posType === "LONG" ? p.bidPrice : p.askPrice;
      
      let color = p.profit >= 0 ? "\u001b[32m" : "\u001b[31m";
      let trend = p.forecast >= 0.5 ? "▲" : "▼";

      printRow(ns, C,
        p.sym, 
        p.posType,
        ns.format.number(sharesDisplay, 1), 
        ns.format.number(avgPxDisplay, 1), 
        ns.format.number(currPxDisplay, 1), 
        `${trend} ${p.forecast.toFixed(2)}`,
        p.status,
        ns.format.number(p.profit), 
        color
      );
    }

    printBorder(ns, TOTAL_BORDER_CHARS, "├", "┤");
    printTitle(ns, `PORTFOLIO: ${ns.format.number(portfolioValue)} | ASSETS: ${ns.format.number(targetTradeFunds + portfolioValue)}`, TOTAL_BORDER_CHARS);
    printTitle(ns, `SESSION:   ${ns.format.number(sessionProfit)}`, TOTAL_BORDER_CHARS);
    printTitle(ns, `LIFETIME:  ${ns.format.number(lifetimeProfit)}`, TOTAL_BORDER_CHARS);
    printBorder(ns, TOTAL_BORDER_CHARS, "└", "┘");

    let finalHeight = WINDOW_HEIGHT > 0 ? WINDOW_HEIGHT : (11 + activePositions.length) * 23 + 40;
    ns.ui.resizeTail(WINDOW_WIDTH, finalHeight);

    tick++;
    await ns.sleep(200); 
  
    // --- FUNCTIONS ---
    function sellLong(sym, shares, avg, type) {
        const salePrice = ns.stock.sellStock(sym, shares);
        const p = (salePrice - avg) * shares - (2 * COMMISSION);
        processProfit(ns, p);
    }

    function sellShort(sym, shares, avg, type) {
        const salePrice = ns.stock.sellShort(sym, shares);
        const p = (avg - salePrice) * shares - (2 * COMMISSION);
        processProfit(ns, p);
    }
    
    function buyStock(ns, sym, price, amountNeeded, type) {
        const cash = Math.min(ns.getServerMoneyAvailable("home"), targetTradeFunds);
        const affordable = Math.floor((cash - COMMISSION) / price);
        const amount = Math.min(amountNeeded, affordable);

        if (amount <= 0) return false;

        if (type === "LONG") {
            return ns.stock.buyStock(sym, amount) > 0 && 
                   (targetTradeFunds -= (amount * price + COMMISSION));
        } else {
            try {
                return ns.stock.buyShort(sym, amount) > 0 && 
                       (targetTradeFunds -= (amount * price + COMMISSION));
            } catch (e) { canShort = false; return false; }
        }
    }

    function processProfit(ns, amount) {
        sessionProfit += amount;
        lifetimeProfit += amount;
        
        // Dynamic Reinvestment Logic
        if (amount > 0) {
             targetTradeFunds += (amount * currentReinvestRate);
        } else {
             targetTradeFunds += amount; // Full loss deducted from funds
        }
        
        ns.write(SAVE_FILE, JSON.stringify({lifetime: lifetimeProfit}), "w");
    }
  }
}

// --- LAYOUT ENGINE ---
function printBorder(ns, width, left = "┌", right = "┐") {
  ns.print(left + "─".repeat(width - 2) + right);
}
function printTitle(ns, title, width) {
  let tStr = String(title);
  // Remove ANSI codes for length calculation
  let visibleLen = tStr.replace(/\u001b\[.*?m/g, "").length;
  let padding = (width - 4) - visibleLen;
  ns.print(`│ ` + tStr + " ".repeat(Math.max(0, padding)) + ` │`);
}
function printRow(ns, C, c1, c2, c3, c4, c5, c6, c7, c8, color) {
  let s1 = String(c1).padEnd(C.SYM);
  let s2 = String(c2).padEnd(C.TYPE);
  let s3 = String(c3).padEnd(C.SHARE);
  let s4 = String(c4).padEnd(C.AVG);
  let s5 = String(c5).padEnd(C.CURR);
  let s6 = String(c6).padEnd(C.FCST);
  let s7 = String(c7).padEnd(C.STAT);
  let s8 = String(c8).padEnd(C.PROF);
  let row = `│ ${s1} | ${s2} | ${s3} | ${s4} | ${s5} | ${s6} | ${s7} | `;
  if (color) ns.print(row + `${color}${s8}\u001b[0m │`);
  else ns.print(row + `${s8} │`);
}