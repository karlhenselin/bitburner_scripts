/** @param {NS} ns */
export async function main(ns) {
    let done = [...ns.args];
    let nearbyDarknetServers = ns.dnet.probe();
    ns.tprint("Running on ", ns.getHostname());
  
    for (const hostname of nearbyDarknetServers) {
      if (!done.includes(hostname)) {
        done.push(hostname);
        ns.tprint(hostname);
        let loginResult;
        let details = ns.dnet.getServerDetails(hostname);
        let pw;
        ns.tprint(details.modelId, " found for ", hostname);
  
        if (details.modelId == "ZeroLogon") {
          pw = "";
          loginResult = await ns.dnet.authenticate(hostname, pw);
        } else if (details.modelId == "FreshInstall_1.0") {
          if (details.passwordLength == 4) {
            pw = "0000";
          } else if (details.passwordLength == 5) {
            pw = details.passwordFormat == "numeric" ? "12345" : "admin";
          } else {
            pw = "password";
          }
          loginResult = await ns.dnet.authenticate(hostname, pw);
        } else if (details.modelId == "DeskMemo_3.1") {
          pw = details.passwordHint.substring(details.passwordHint.lastIndexOf(" ") + 1);
          loginResult = await ns.dnet.authenticate(hostname, pw);
        } else if (details.modelId == "CloudBlare(tm)") {
          pw = details.data.replaceAll(/[^0-9]+/g, "");
          loginResult = await ns.dnet.authenticate(hostname, pw);
        } else if (details.modelId == "OctantVoxel") {
          let parts = details.data.split(",");
          pw = parseInt(parts[1], parts[0]).toString();
          ns.tprint(pw, " is the pw I think for ", details.modelId, " ", parts);
          loginResult = await ns.dnet.authenticate(hostname, pw);
        } else if (details.modelId == "Factori-Os") {
          const solved = await solveFactoriOs(ns, hostname, details);
          if (solved) {
            pw = solved.pw;
            loginResult = solved.loginResult;
          }
        } else if (details.modelId == "PHP 5.4") {
          const myArray = [details.data[0], details.data[1], details.data[2]];
          let code = 0;
          let combos = uniquePermutations(myArray);
          while (code != 200 && combos.length > 0) {
            let combo = combos.pop();
            pw = combo.join("");
            loginResult = await ns.dnet.authenticate(hostname, pw);
            code = loginResult.code;
          }
        } else if (details.modelId == "DeepGreen") {
          const solved = await solveDeepGreen(ns, hostname, details);
          if (solved) {
            pw = solved.pw;
            loginResult = solved.loginResult;
          }
        } else if (details.modelId == "BellaCuore") {
          const solved = await solveBellaCuore(ns, hostname, details);
          if (solved) {
            pw = solved.pw;
            loginResult = solved.loginResult;
          }
        } else if (details.modelId == "Laika4") {
          switch (details.passwordLength) {
            case 3:
              pw = "max";
              break;
            case 4:
              pw = "fido";
              break;
            case 5:
              pw = "rover";
              break;
            default:
              ns.tprint(details.modelId, " is not supported with length ", details.passwordLength);
          }
          if (pw == undefined) {
            return;
          }
          loginResult = await ns.dnet.authenticate(hostname, pw);
          if (loginResult.code == 401) {
            if (details.passwordLength == 4) {
              pw = "spot";
            }
            else {
              return;
            }
            loginResult = await ns.dnet.authenticate(hostname, pw);
          }
  
        } else if (details.modelId == "NIL") {
          const solved = await solveNIL(ns, hostname, details);
          if (solved) {
            pw = solved.pw;
            loginResult = solved.loginResult;
          }
        } else if (details.modelId == "Pr0verFl0") {
          const solved = await solvePr0verFl0(ns, hostname, details);
          if (solved) {
            pw = solved.pw;
            loginResult = solved.loginResult;
          }
        } else {
          ns.tprint(details.modelId, " is not supported yet.");
          continue;
        }
  
        ns.tprint("login result on ", hostname, " was ", JSON.stringify(loginResult));
        if (pw === undefined) {
          ns.tprint("No password for ", hostname, "; stopping.");
          continue;
        }
        if (loginResult && (loginResult.success || loginResult.code === 200)) {
          ns.scp(["rundark.js", "openRam.js", "runCache.js"], hostname);
          ns.exec("openRam.js", hostname, 1, pw, ...done);
        }
      }
    }
  
  
    /**
     * Exploits the buffer overflow on "Pr0verFl0" servers by sending 2x `passwordLength`
     * characters so the overflow overwrites `passwordExpected` with matching bytes.
     * Returns { pw, loginResult } on success, or null if invalid length.
     */
    async function solvePr0verFl0(ns, host, details) {
      const length = details.passwordLength;
      if (!length || length <= 0) {
        ns.tprint(`Unsupported Pr0verFl0 config on ${host} (Length: ${length})`);
        return null;
      }
  
      // Fill the input buffer (length bytes) + overwrite passwordExpected (length bytes)
      const payload = "A".repeat(length * 2);
      const loginResult = await ns.dnet.authenticate(host, payload);
  
      return { pw: payload, loginResult };
    }
  
  
    /**
    * Cracks "DeepGreen" servers using authRes.data ("exact,misplaced"), with rate-limit handling.
    * Returns { pw, loginResult } on success, or null if unsupported/failed.
    */
    async function solveDeepGreen(ns, host, details) {
      const length = details.passwordLength;
      if (!length || details.passwordFormat !== "numeric") {
        ns.tprint(`Unsupported DeepGreen config on ${host} (Format: ${details.passwordFormat}, Length: ${length})`);
        return null;
      }
  
      const foundDigits = [];
  
      // 1. Probe 000..., 111..., up to 999...
      for (let digit = 0; digit <= 9; digit++) {
        if (foundDigits.length === length) break;
  
        const guess = String(digit).repeat(length);
        let authRes = await ns.dnet.authenticate(host, guess);
  
        if (authRes.code === 200 || authRes.success) {
          return { pw: guess, loginResult: authRes };
        }
  
        // If rate-limited ("Unauthorized" with no data/hint), wait briefly and retry once
        if ((authRes.data === undefined || authRes.data === null) && (!authRes.message || !authRes.message.includes("Hint:"))) {
          await ns.sleep(1500);
          authRes = await ns.dnet.authenticate(host, guess);
          if (authRes.code === 200 || authRes.success) {
            return { pw: guess, loginResult: authRes };
          }
        }
  
        // Verify we actually received hint feedback
        if ((authRes.data === undefined || authRes.data === null) && (!authRes.message || !authRes.message.includes("Hint:"))) {
          ns.tprint(`DEBUG [DeepGreen ${host}] Blocked/No hint on guess=${guess} | res=${JSON.stringify(authRes)}`);
          return null;
        }
  
        // Parse exact match count from authRes.data ("exact,misplaced") or fallback to message
        let exactMatches = 0;
        if (authRes.data !== undefined && authRes.data !== null) {
          const parts = Array.isArray(authRes.data)
            ? authRes.data
            : String(authRes.data).split(",");
          exactMatches = parseInt(parts[0], 10) || 0;
        } else {
          const match = authRes.message.match(/(\d+)/);
          exactMatches = match ? parseInt(match[1], 10) : 0;
        }
  
        for (let i = 0; i < exactMatches; i++) {
          foundDigits.push(String(digit));
        }
  
        // Avoid tripping rapid-request rate limits
        await ns.sleep(250);
      }
  
      if (foundDigits.length !== length) {
        ns.tprint(`ERROR: Found ${foundDigits.length}/${length} digits (${foundDigits.join(",")}) for ${host}.`);
        return null;
      }
  
      // 2. Permute collected digits and test each unique candidate
      const candidates = uniquePermutations(foundDigits);
      for (const combo of candidates) {
        const candidatePw = combo.join("");
        await ns.sleep(250);
        const res = await ns.dnet.authenticate(host, candidatePw);
        if (res.code === 200 || res.success) {
          return { pw: candidatePw, loginResult: res };
        }
      }
  
      return null;
    }
  
  
  
    /**
     * Reads Heartbleed logs to find the Hint message matching our last password attempt.
     */
    async function getLatestHint(ns, host, attemptedPassword) {
      const hb = await ns.dnet.heartbleed(host, { peek: false, logsToCapture: 10 });
      if (!hb || !hb.logs) return null;
  
      for (let i = hb.logs.length - 1; i >= 0; i--) {
        try {
          const entry = JSON.parse(hb.logs[i]);
          if (entry.passwordAttempted === attemptedPassword && entry.message) {
            return entry.message;
          }
        } catch {
          if (hb.logs[i].includes("Hint:")) {
            return hb.logs[i];
          }
        }
      }
      return null;
    }
  
  
    /**
    * Converts a Roman numeral in details.data to a decimal digit string and authenticates.
    * Returns { pw, loginResult } on success, or null on invalid data.
    */
    async function solveBellaCuore(ns, host, details) {
      if (!details.data || typeof details.data !== "string") {
        ns.tprint(`ERROR: Missing or invalid Roman numeral data for ${host}: ${details.data}`);
        return null;
      }
  
      const roman = details.data.trim().toUpperCase();
      const values = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };
      let total = 0;
  
      for (let i = 0; i < roman.length; i++) {
        const current = values[roman[i]];
        const next = values[roman[i + 1]];
  
        if (!current) {
          ns.tprint(`ERROR: Unexpected Roman numeral character "${roman[i]}" on ${host}`);
          return null;
        }
  
        // Subtract if a smaller numeral precedes a larger one (e.g., IV = 4, IX = 9)
        if (next && current < next) {
          total -= current;
        } else {
          total += current;
        }
      }
  
      const pw = total.toString();
      const loginResult = await ns.dnet.authenticate(host, pw);
      return { pw, loginResult };
    }
  
    /**
   * Finds the prime factorization of the password on "Factori-Os" servers by probing prime powers.
   * Returns { pw, loginResult } on success, or null if unsupported/failed.
   */
    async function solveFactoriOs(ns, host, details) {
      const length = details.passwordLength;
      if (!length || details.passwordFormat !== "numeric") {
        ns.tprint(`Unsupported Factori-Os config on ${host} (Format: ${details.passwordFormat}, Length: ${length})`);
        return null;
      }
  
      // Upper bound for a password of `length` digits (e.g., length 2 -> max 99, length 3 -> max 999)
      const maxVal = Math.pow(10, length) - 1;
      const minVal = length > 1 ? Math.pow(10, length - 1) : 1;
  
      // Generate all primes up to maxVal using Sieve of Eratosthenes
      const primes = getPrimesUpTo(maxVal);
      let product = 1;
  
      for (const p of primes) {
        // Stop if multiplying by the next prime would exceed the maximum possible password
        if (product * p > maxVal) break;
  
        let power = p;
        while (product * power <= maxVal) {
          const guess = power.toString();
          const res = await ns.dnet.authenticate(host, guess);
  
          // Lucky hit: the prime power itself IS the password (e.g., "4" or "17")
          if (res.code === 200 || res.success) {
            return { pw: guess, loginResult: res };
          }
  
          // Check if divisible via response data or Heartbleed logs
          const isDivisible = await checkDivisible(ns, host, guess, res);
          if (isDivisible) {
            product *= p;
            power *= p; // Test next power (e.g., 2 -> 4 -> 8) for repeated factors
          } else {
            break; // Not divisible by this power, move to next prime
          }
        }
  
        // Optional early exit: if product already has the right number of digits AND
        // multiplying by even the smallest remaining prime would exceed maxVal
        if (product >= minVal && product * p > maxVal) {
          break;
        }
      }
  
      const finalPw = product.toString();
      const finalRes = await ns.dnet.authenticate(host, finalPw);
      return { pw: finalPw, loginResult: finalRes };
    }
  
    /**
     * Checks whether the server reported that the password is divisible by `guess`.
     */
    async function checkDivisible(ns, host, guess, authRes) {
      if (authRes.data === true || (authRes.message && authRes.message.includes("IS divisible"))) {
        return true;
      }
      if (authRes.data === false || (authRes.message && authRes.message.includes("not divisible"))) {
        return false;
      }
  
      // Fallback to Heartbleed logs if data/message wasn't directly on authRes
      const hb = await ns.dnet.heartbleed(host, { peek: false, logsToCapture: 10 });
      if (hb && hb.logs) {
        for (let i = hb.logs.length - 1; i >= 0; i--) {
          try {
            const entry = JSON.parse(hb.logs[i]);
            if (entry.passwordAttempted === guess) {
              return entry.data === true || (entry.message && entry.message.includes("IS divisible"));
            }
          } catch {
            if (hb.logs[i].includes(`divisible by '${guess}'`)) {
              return hb.logs[i].includes("IS divisible");
            }
          }
        }
      }
      return false;
    }
  
    /**
     * Cracks "NIL" servers by probing uniform digits ("00000".."99999") and locking in
     * every index where the feedback reports "yes".
     * Returns { pw, loginResult } on success, or null if unsupported/failed.
     */
    async function solveNIL(ns, host, details) {
      const length = details.passwordLength;
      if (!length || details.passwordFormat !== "numeric") {
        ns.tprint(`Unsupported NIL config on ${host} (Format: ${details.passwordFormat}, Length: ${length})`);
        return null;
      }
  
      const solvedDigits = new Array(length).fill(null);
      let foundCount = 0;
  
      for (let digit = 0; digit <= 9; digit++) {
        if (foundCount === length) break;
  
        const char = String(digit);
        const guess = char.repeat(length);
        const res = await ns.dnet.authenticate(host, guess);
  
        // Lucky hit: all digits were identical
        if (res.code === 200 || res.success) {
          return { pw: guess, loginResult: res };
        }
  
        // 1. Check res.data directly, otherwise inspect Heartbleed logs
        let rawData = res.data;
        if (rawData === undefined || rawData === null || rawData === "") {
          rawData = await getNilFeedbackFromLogs(ns, host, guess);
        }
  
        if (!rawData) {
          // Print Heartbleed logs on failure to see why 22222 returned plain "Unauthorized"
          const hb = await ns.dnet.heartbleed(host, { peek: true, logsToCapture: 5 });
          ns.tprint(`DEBUG [NIL ${host}] guess=${guess} | res=${JSON.stringify(res)} | logs=${JSON.stringify(hb?.logs)}`);
          ns.tprint(`ERROR: No positional feedback returned for NIL server ${host} on guess ${guess}.`);
          return null;
        }
  
        const slots = Array.isArray(rawData)
          ? rawData.map((s) => String(s).trim().toLowerCase())
          : String(rawData).split(",").map((s) => s.trim().toLowerCase());
  
        for (let i = 0; i < length; i++) {
          if (slots[i] === "yes" && solvedDigits[i] === null) {
            solvedDigits[i] = char;
            foundCount++;
          }
        }
  
        // Brief pause in case NIL enforces a request cooldown
        await ns.sleep(200);
      }
  
      if (foundCount !== length) {
        ns.tprint(`ERROR: Only resolved ${foundCount}/${length} positions for NIL server ${host}.`);
        return null;
      }
  
      const finalPw = solvedDigits.join("");
      const finalRes = await ns.dnet.authenticate(host, finalPw);
      return { pw: finalPw, loginResult: finalRes };
    }
  
    /**
     * Fallback reader if `res.data` is not populated directly on `authenticate()`.
     */
    async function getNilFeedbackFromLogs(ns, host, guess) {
      const hb = await ns.dnet.heartbleed(host, { peek: false, logsToCapture: 10 });
      if (!hb || !hb.logs) return null;
  
      for (let i = hb.logs.length - 1; i >= 0; i--) {
        try {
          const entry = JSON.parse(hb.logs[i]);
          if (entry.passwordAttempted === guess && entry.data) {
            return entry.data;
          }
        } catch {
          if (hb.logs[i].includes("yes")) {
            return hb.logs[i];
          }
        }
      }
      return null;
    }
  
  
  
    /**
     * Generates all prime numbers up to `max`.
     */
    function getPrimesUpTo(max) {
      const sieve = new Array(max + 1).fill(true);
      sieve[0] = false;
      sieve[1] = false;
      for (let i = 2; i * i <= max; i++) {
        if (sieve[i]) {
          for (let j = i * i; j <= max; j += i) {
            sieve[j] = false;
          }
        }
      }
      const primes = [];
      for (let i = 2; i <= max; i++) {
        if (sieve[i]) primes.push(i);
      }
      return primes;
    }
  
  
    /**
     * Deduplicated permutation generator (avoids testing duplicate passwords when digits repeat).
     */
    function uniquePermutations(arr) {
      const result = [];
      const sorted = [...arr].sort();
      const used = new Array(sorted.length).fill(false);
  
      function permute(current) {
        if (current.length === sorted.length) {
          result.push([...current]);
          return;
        }
        for (let i = 0; i < sorted.length; i++) {
          if (used[i]) continue;
          if (i > 0 && sorted[i] === sorted[i - 1] && !used[i - 1]) continue;
  
          used[i] = true;
          current.push(sorted[i]);
          permute(current);
          current.pop();
          used[i] = false;
        }
      }
  
      permute([]);
      return result;
    }
  }
  