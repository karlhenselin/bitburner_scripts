/** @param {NS} ns */
export async function main(ns) {
    let files = ns.ls(ns.getHostname());
    let done = ns.args
  
    for (let index in files) {
      if (ns.getHostname() != "home" && !files[index].endsWith(".cache") && !files[index].endsWith(".js") && !files[index].endsWith(".exe")) {
        ns.tprint("Delivered ", files[index], " from ", ns.getHostname());
        ns.scp(files[index], "home")
      }
      else if (files[index].endsWith(".cache")) {
        ns.dnet.openCache(files[index]);
      }
    }
    ns.exec("rundark.js", ns.getHostname(), 1, ...done)      
  
  }