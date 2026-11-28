/** * @file liquidate.js
 * @description PANIC BUTTON: Sells all assets immediately for Augmentation installation.
 */
/** @param {NS} ns **/
export async function main(ns) {
    // 1. STOP THE TRADING BOT
    // Change "stocks.js" to whatever you named your main script if different.
    ns.scriptKill("stock_hydra.js", "home"); 
    ns.scriptKill("stocks.js", "home"); 

    const symbols = ns.stock.getSymbols();
    const SAVE_FILE = "stock_stats.txt";
    let liquidationProfit = 0;
    
    ns.tprint("========================================");
    ns.tprint("⚠ INITIATING PORTFOLIO LIQUIDATION ⚠");
    ns.tprint("========================================");

    for (const sym of symbols) {
        const [shares, avgPx, sharesShort, avgPxShort] = ns.stock.getPosition(sym);
        
        // SELL LONG
        if (shares > 0) {
            const salePrice = ns.stock.sellStock(sym, shares);
            const profit = (salePrice - avgPx) * shares - 200000; // 100k buy + 100k sell commission
            liquidationProfit += profit;
            ns.tprint(`[SOLD] ${sym}: ${ns.format.number(shares)} shares (Profit: ${ns.format.number(profit)})`);
        }
        
        // SELL SHORT
        if (sharesShort > 0) {
            const salePrice = ns.stock.sellShort(sym, sharesShort);
            const profit = (avgPxShort - salePrice) * sharesShort - 200000;
            liquidationProfit += profit;
            ns.tprint(`[COVER] ${sym}: ${ns.format.number(sharesShort)} shares (Profit: ${ns.format.number(profit)})`);
        }
    }

    // 2. UPDATE LIFETIME STATS
    let lifetimeProfit = 0;
    if (ns.fileExists(SAVE_FILE)) {
        try {
            lifetimeProfit = JSON.parse(ns.read(SAVE_FILE)).lifetime;
        } catch(e) { }
    }
    
    lifetimeProfit += liquidationProfit;
    ns.write(SAVE_FILE, JSON.stringify({lifetime: lifetimeProfit}), "w");

    // 3. FINAL REPORT
    const totalCash = ns.getServerMoneyAvailable("home");
    ns.tprint("----------------------------------------");
    ns.tprint(`LIQUIDATION PROFIT: ${ns.format.number(liquidationProfit)}`);
    ns.tprint(`LIFETIME PROFIT:    ${ns.format.number(lifetimeProfit)}`);
    ns.tprint(`TOTAL CASH ON HAND: ${ns.format.number(totalCash)}`);
    ns.tprint("========================================");
    ns.tprint("READY FOR AUGMENTATION INSTALL.");
}