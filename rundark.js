/** @param {NS} ns */
export async function main(ns) {
    let done = ns.args
    let nearbyDarknetServers = ns.dnet.probe();
    ns.tprint("Running on ", ns.getHostname())
  
    for (const hostname of nearbyDarknetServers) {
      if (!done.includes(hostname)) {
        done.push(hostname);
        ns.tprint(hostname);
        let loginResult;
        let details = ns.dnet.getServerDetails(hostname)
        let pw;
        ns.tprint(details.modelId, " found for ", hostname)
        if (details.modelId == "ZeroLogon") {
          pw = "";
          loginResult = await ns.dnet.authenticate(hostname, pw)
        }
        else if (details.modelId == "FreshInstall_1.0") {
          if (details.passwordLength == 4) {
            pw = "0000";
          } else if (details.passwordLength == 5) {
            pw = details.passwordFormat == "numeric" ? "12345" : "admin";
          } else {
            pw = "password";
          }
          loginResult = await ns.dnet.authenticate(hostname, pw)
        } else if (details.modelId == "DeskMemo_3.1") {
          pw = details.passwordHint.substring(details.passwordHint.lastIndexOf(" ") + 1)
          loginResult = await ns.dnet.authenticate(hostname, pw)
        } else if (details.modelId == "CloudBlare(tm)") {
          pw = details.data.replaceAll(/[^0-9]+/g, "");
          loginResult = await ns.dnet.authenticate(hostname, pw)
        } else if (details.modelId == "OctantVoxel") {
          //Data:  9,313
          let parts = details.data.split(",");
          pw = parseInt(parts[1], parts[0]).toString();
          ns.tprint(pw, " is the pw I think for ", details.modelId, " ", parts)
          loginResult = await ns.dnet.authenticate(hostname, pw)
        } else if (details.modelId == "Factori-Os") {
          let factors = [1];
          let primes = [2, 3, 5, 7, 11, 13, 17,]
          let answer = 1;
          //while(code != 200){
  
          for (let i in factors) {
            answer = answer * factors[i];
          }
          pw = answer.toString();
          loginResult = await ns.dnet.authenticate(hostname, pw)
          let code = loginResult.code;
          ns.tprint(loginResult.message);
          // }
        } else if (details.modelId == "PHP 5.4") {
          const myArray = [details.data[0], details.data[1], details.data[2]];
          let code = 0;
          let combos = uniquePermutations(myArray);
          while (code != 200 && combos.length > 0) {
            let combo = combos.pop();
            pw = combo[0].toString() + combo[1].toString() + combo[2].toString();
            loginResult = await ns.dnet.authenticate(hostname, pw)
            code = loginResult.code;
          }
        } else {
          ns.tprint(details.modelId, " is not supported yet.")
          return;
        }
  
        ns.tprint("login result on ", hostname, " was ", loginResult)
        if (pw === undefined) {
          ns.tprint("No password for ", hostname, "; stopping.");
          return;
        }
        if (loginResult && loginResult.success) {
          ns.scp(["rundark.js", "openRam.js", "runCache.js"], hostname);
          ns.exec("openRam.js", hostname, 1, pw, ...done)
        }
  
      }
    }

     async function solveDeepGreen(ns, host) {
        const details = ns.dnet.getServerDetails(host);
      
        if (details.modelId !== "DeepGreen") {
          ns.print(`WARN: Expected modelId "DeepGreen", got "${details.modelId}".`);
        }
      
        // 1. Validate format and length
        const length = details.passwordLength;
        if (!length || details.passwordFormat !== "numeric") {
          ns.tprint(`Unsupported DeepGreen configuration on ${host} (Format: ${details.passwordFormat}, Length: ${length})`);
          return false;
        }
      
        const foundDigits = [];
      
        // 2. Probe digits 0-9 using repeated strings ("000...", "111...")
        for (let digit = 0; digit <= 9; digit++) {
          // Stop early once we have collected all required digits
          if (foundDigits.length === length) break;
      
          const guess = String(digit).repeat(length);
          const authRes = await ns.dnet.authenticate(host, guess);
      
          // Lucky edge case: all digits were the same
          if (authRes.code === 200 || authRes.success) {
            return true;
          }
      
          // 3. Extract the hint from Heartbleed logs
          const hintMsg = await getLatestHint(ns, host, guess);
          if (!hintMsg) {
            ns.tprint(`ERROR: Could not retrieve Heartbleed hint for ${host}. Check Charisma level.`);
            return false;
          }
      
          // Parse: "Hint: X symbols are match exactly, and Y symbols match but are in the wrong place."
          const match = hintMsg.match(/Hint:\s*(\d+)\s*symbols/i);
          if (match) {
            const exactMatches = parseInt(match[1], 10);
            for (let i = 0; i < exactMatches; i++) {
              foundDigits.push(String(digit));
            }
          }
        }
      
        if (foundDigits.length !== length) {
          ns.tprint(`ERROR: Found ${foundDigits.length}/${length} digits for ${host}.`);
          return false;
        }
      
        // 4. Generate unique permutations and test them
        const candidates = uniquePermutations(foundDigits);
        for (const password of candidates) {
          const res = await ns.dnet.authenticate(host, password);
          if (res.code === 200 || res.success) {
            return true;
          }
        }
      
        return false;
      }
      
      /**
       * Reads Heartbleed logs to find the response matching our last password attempt.
       */
      async function getLatestHint(ns, host, attemptedPassword) {
        const hb = await ns.dnet.heartbleed(host, { peek: false, logsToCapture: 10 });
        if (!hb || !hb.logs) return null;
      
        // Search newest logs first
        for (let i = hb.logs.length - 1; i >= 0; i--) {
          try {
            const entry = JSON.parse(hb.logs[i]);
            if (entry.passwordAttempted === attemptedPassword && entry.message) {
              return entry.message;
            }
          } catch {
            // Fallback if log entry is raw text instead of JSON
            if (hb.logs[i].includes("Hint:")) {
              return hb.logs[i];
            }
          }
        }
        return null;
      }

    function uniquePermutations(arr) {
      const result = [];
      const used = new Array(arr.length).fill(false);
      function permute(current) {
        if (current.length === arr.length) {
          result.push([...current]);
          return;
        }
        for (let i = 0; i < arr.length; i++) {
          if (!used[i]) {
            used[i] = true;
            current.push(arr[i]);
            permute(current);
            current.pop();
            used[i] = false;
          }
        }
      }
      permute([]);
      return result;
    }
  
  }