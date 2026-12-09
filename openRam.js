/** @param {NS} ns */
export async function main(ns) {
    const done = ns.args.slice(1);
    const host = ns.getHostname();
    ns.tprint("openRam on ", host);

    let code = 200;
    while (code == 200) {
      let r = await ns.dnet.memoryReallocation(host);
      code = r.code;
    }

    ns.exec("runCache.js", host, 1, ...done);
  }
