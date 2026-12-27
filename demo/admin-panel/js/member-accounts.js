/**
 * Member accounts for the static TownHall site — FRONT-END DEMO ONLY.
 *
 * This static site has no server, so there is no real authentication and
 * no e-mail is ever sent:
 *   - Accounts created on register.html live only in this browser's
 *     localStorage ("townhall.memberAccounts.v1"). They do not exist for
 *     other visitors, other browsers, or other devices, and clearing
 *     site data deletes them.
 *   - Passwords are never stored in plain text: each account keeps a
 *     random salt plus the SHA-256 hash of "salt:password". That is
 *     still only a demo — anyone with access to this browser profile
 *     can read or replace the stored records, so never reuse a real
 *     password here. Real accounts (server-side hashing, sessions and
 *     role checks) live in the Next.js app.
 *   - The member session is a localStorage flag
 *     ("townhall.memberSession.v1"); the public pages are not actually
 *     protected by it.
 *   - Password reset (forgot-password.html) simulates the e-mailed code
 *     locally: a 6-digit code is generated in the browser, stored
 *     hashed with a 15-minute expiry, and shown on screen because no
 *     e-mail can be sent. A real reset must e-mail a token and answer
 *     identically whether or not the address has an account.
 *
 * Demo accounts (also shown on the login pages; no preset password
 * is shipped — any non-empty password is accepted for these two
 * front-end-demo identities, because there is no server account to
 * protect and the public pages are not protected by the session flag):
 *   member@townhall.local  -> member login (login.html)
 *   admin@townhall.local   -> admin login only
 *                                          (admin/login.html); it is
 *                                          recognised here only so the
 *                                          member login can point
 *                                          administrators to the right
 *                                          page. Registered members and
 *                                          the demo member are denied
 *                                          on the admin login.
 * Resetting the demo member's password stores a browser-local override
 * ("townhall.demoMemberPassword.v1") which must then match; clearing
 * site data restores the any-password demo behaviour. The demo admin
 * identity cannot be reset here. Never deploy this demo as a real site.
 */
(function () {
  "use strict";

  var ACCOUNTS_KEY = "townhall.memberAccounts.v1";
  var SESSION_KEY = "townhall.memberSession.v1";
  var RESETS_KEY = "townhall.passwordResets.v1";
  var DEMO_MEMBER_PASSWORD_KEY = "townhall.demoMemberPassword.v1";
  var DEMO_MEMBER_EMAIL_KEY = "townhall.demoMemberEmail.v1";
  var DEMO_MEMBER_NAME_KEY = "townhall.demoMemberName.v1";
  var RESET_TTL_MS = 15 * 60 * 1000;
  var RESET_MAX_ATTEMPTS = 5;

  /* No preset demo passwords: the fill value below is only what the
     demo buttons type into the form; any non-empty password works
     for the demo identities (unless a browser-local reset override
     was set for the demo member). */
  var DEMO_FILL = "demo";
  var DEMO_MEMBER = {
    name: "Demo Member",
    email: "member@townhall.local",
    role: "member"
  };
  var DEMO_ADMIN = {
    name: "Demo Admin",
    email: "admin@townhall.local",
    role: "admin"
  };

  /* The demo member's e-mail/name can be changed in Account Settings;
     the change is a browser-local override, like the password reset
     override. Clearing site data restores the defaults above. */
  function demoMemberEmail() {
    var override = readJson(DEMO_MEMBER_EMAIL_KEY, null);
    return override && isValidEmail(override.email)
      ? normalizeEmail(override.email)
      : DEMO_MEMBER.email;
  }
  function demoMemberName() {
    var override = readJson(DEMO_MEMBER_NAME_KEY, null);
    return override && override.name ? String(override.name) : DEMO_MEMBER.name;
  }

  /* ---------------------------------------------------------------- */
  /* SHA-256 (pure JS, synchronous). crypto.subtle is async and is     */
  /* unavailable in insecure contexts, so the demo hashes locally.     */
  /* Verified against the standard "abc" / "" test vectors.           */
  /* ---------------------------------------------------------------- */
  var SHA256_K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ];

  function sha256Hex(message) {
    function rotr(x, n) { return (x >>> n) | (x << (32 - n)); }

    /* UTF-8 bytes */
    var utf8 = unescape(encodeURIComponent(String(message)));
    var bytes = [];
    var i;
    for (i = 0; i < utf8.length; i++) bytes.push(utf8.charCodeAt(i) & 0xff);

    var bitLength = bytes.length * 8;
    bytes.push(0x80);
    while (bytes.length % 64 !== 56) bytes.push(0);
    /* 64-bit big-endian bit length (messages here are tiny) */
    for (i = 7; i >= 0; i--) {
      bytes.push(Math.floor(bitLength / Math.pow(2, i * 8)) & 0xff);
    }

    var h = [
      0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
      0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19
    ];
    var w = new Array(64);

    for (var block = 0; block < bytes.length; block += 64) {
      var t;
      for (t = 0; t < 16; t++) {
        var o = block + t * 4;
        w[t] = ((bytes[o] << 24) | (bytes[o + 1] << 16) |
                (bytes[o + 2] << 8) | bytes[o + 3]) >>> 0;
      }
      for (t = 16; t < 64; t++) {
        var s0 = (rotr(w[t - 15], 7) ^ rotr(w[t - 15], 18) ^ (w[t - 15] >>> 3)) >>> 0;
        var s1 = (rotr(w[t - 2], 17) ^ rotr(w[t - 2], 19) ^ (w[t - 2] >>> 10)) >>> 0;
        w[t] = (w[t - 16] + s0 + w[t - 7] + s1) >>> 0;
      }

      var a = h[0], b = h[1], c = h[2], d = h[3];
      var e = h[4], f = h[5], g = h[6], hh = h[7];
      for (t = 0; t < 64; t++) {
        var sum1 = (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) >>> 0;
        var ch = ((e & f) ^ (~e & g)) >>> 0;
        var temp1 = (hh + sum1 + ch + SHA256_K[t] + w[t]) >>> 0;
        var sum0 = (rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) >>> 0;
        var maj = ((a & b) ^ (a & c) ^ (b & c)) >>> 0;
        var temp2 = (sum0 + maj) >>> 0;
        hh = g; g = f; f = e;
        e = (d + temp1) >>> 0;
        d = c; c = b; b = a;
        a = (temp1 + temp2) >>> 0;
      }
      h[0] = (h[0] + a) >>> 0; h[1] = (h[1] + b) >>> 0;
      h[2] = (h[2] + c) >>> 0; h[3] = (h[3] + d) >>> 0;
      h[4] = (h[4] + e) >>> 0; h[5] = (h[5] + f) >>> 0;
      h[6] = (h[6] + g) >>> 0; h[7] = (h[7] + hh) >>> 0;
    }

    return h.map(function (word) {
      return ("00000000" + word.toString(16)).slice(-8);
    }).join("");
  }

  /* ---------------------------------------------------------------- */
  /* Helpers                                                          */
  /* ---------------------------------------------------------------- */
  function normalizeEmail(email) {
    return String(email || "").trim().toLowerCase();
  }

  function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizeEmail(email));
  }

  function randomHex(byteCount) {
    var out = "";
    var values = null;
    try {
      if (window.crypto && window.crypto.getRandomValues) {
        values = new Uint8Array(byteCount);
        window.crypto.getRandomValues(values);
      }
    } catch (err) { values = null; }
    for (var i = 0; i < byteCount; i++) {
      var byte = values ? values[i] : Math.floor(Math.random() * 256);
      out += ("0" + byte.toString(16)).slice(-2);
    }
    return out;
  }

  function hashWithSalt(salt, secret) {
    return sha256Hex(salt + ":" + String(secret));
  }

  function readJson(key, fallback) {
    try {
      var parsed = JSON.parse(window.localStorage.getItem(key) || "null");
      return parsed === null || parsed === undefined ? fallback : parsed;
    } catch (err) {
      return fallback;
    }
  }

  function writeJson(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (err) {
      return false;
    }
  }

  /* ---------------------------------------------------------------- */
  /* Registered (browser-local) accounts                              */
  /* ---------------------------------------------------------------- */
  function loadAccounts() {
    var accounts = readJson(ACCOUNTS_KEY, []);
    return Array.isArray(accounts) ? accounts : [];
  }

  function findAccount(email) {
    var wanted = normalizeEmail(email);
    var accounts = loadAccounts();
    for (var i = 0; i < accounts.length; i++) {
      if (accounts[i] && normalizeEmail(accounts[i].email) === wanted) {
        return accounts[i];
      }
    }
    return null;
  }

  function isReservedEmail(email) {
    var wanted = normalizeEmail(email);
    return wanted === DEMO_MEMBER.email || wanted === demoMemberEmail() ||
      wanted === DEMO_ADMIN.email;
  }

  function emailTaken(email) {
    return isReservedEmail(email) || !!findAccount(email);
  }

  function publicAccount(account, source) {
    return {
      name: account.name,
      email: normalizeEmail(account.email),
      role: "member",
      source: source
    };
  }

  function createAccount(details) {
    var name = String(details.name || "").trim().replace(/\s+/g, " ");
    var email = normalizeEmail(details.email);
    if (emailTaken(email)) return { ok: false, error: "duplicate" };

    var salt = randomHex(16);
    var account = {
      id: "member-" + randomHex(8),
      name: name,
      email: email,
      role: "member",
      salt: salt,
      passwordHash: hashWithSalt(salt, details.password),
      hashAlgorithm: "SHA-256 (salted, browser-local demo)",
      createdAt: Date.now()
    };
    var accounts = loadAccounts();
    accounts.push(account);
    if (!writeJson(ACCOUNTS_KEY, accounts)) {
      return { ok: false, error: "storage" };
    }
    return { ok: true, account: publicAccount(account, "registered") };
  }

  /* ---------------------------------------------------------------- */
  /* Credential checks                                                */
  /* ---------------------------------------------------------------- */
  function demoMemberPasswordMatches(password) {
    var override = readJson(DEMO_MEMBER_PASSWORD_KEY, null);
    if (override && override.salt && override.passwordHash) {
      return hashWithSalt(override.salt, password) === override.passwordHash;
    }
    return String(password || "").length > 0;
  }

  /**
   * Member credential check shared by login.html and admin/login.html.
   * Returns { ok: true, account } for a registered member or the demo
   * member, { ok: false, reason: "admin" } for the demo administrator
   * (so the member login can redirect them), otherwise
   * { ok: false, reason: "invalid" } — unknown e-mail and wrong
   * password are deliberately indistinguishable.
   */
  function adminLiveBlock(email) {
    var live = readJson("townhall.adminLive.v1", {});
    var overrides = ((live.members || {}).overrides) || {};
    var deactivation = ((live.security || {}).deactivation) || {};
    var names = Object.keys(deactivation).filter(function (n) {
      return deactivation[n] === "approved" &&
        (n.toLowerCase().replace(/[^a-z]+/g, ".") + "@example.com") === email;
    });
    if (names.length) return "deactivated";
    var o = overrides[email];
    if (o && o.status === "suspended") return "suspended";
    return null;
  }
  function verifyMemberCredentials(email, password) {
    var wanted = normalizeEmail(email);
    var blocked = adminLiveBlock(wanted);
    if (blocked) return { ok: false, reason: blocked };
    if (wanted === DEMO_ADMIN.email && String(password || "").length > 0) {
      return { ok: false, reason: "admin" };
    }
    if (wanted === demoMemberEmail()) {
      return demoMemberPasswordMatches(password)
        ? { ok: true, account: publicAccount(
            { name: demoMemberName(), email: demoMemberEmail() }, "demo") }
        : { ok: false, reason: "invalid" };
    }
    var account = findAccount(wanted);
    if (account && account.salt &&
        hashWithSalt(account.salt, password) === account.passwordHash) {
      return { ok: true, account: publicAccount(account, "registered") };
    }
    /* Members added in admin/members.html sign in with the password
       set there via Change Password (SHA-256 record, this browser). */
    var live = readJson("townhall.adminLive.v1", {});
    var added = ((live.members || {}).added || []).filter(function (m) {
      return normalizeEmail(m.email) === wanted && m.status !== "suspended";
    })[0];
    var passwordRecords = readJson("townhall.memberPasswords.v1", {});
    var record = passwordRecords[wanted];
    if (added && record && record.hash && sha256Hex(String(password)) === record.hash) {
      return { ok: true, account: publicAccount(
        { name: added.name, email: added.email }, "registered") };
    }
    return { ok: false, reason: "invalid" };
  }

  /* ---------------------------------------------------------------- */
  /* Member session flag                                              */
  /* ---------------------------------------------------------------- */
  function createSession(account, remember) {
    var now = Date.now();
    var session = {
      name: account.name,
      email: normalizeEmail(account.email),
      role: "member",
      signedInAt: now,
      /* Matches the login page tooltip: 30 days / 1 day. */
      expiresAt: now + (remember ? 30 : 1) * 24 * 60 * 60 * 1000
    };
    return writeJson(SESSION_KEY, session) ? session : null;
  }

  function readSession() {
    var session = readJson(SESSION_KEY, null);
    if (!session || session.role !== "member" ||
        typeof session.email !== "string") return null;
    if (typeof session.expiresAt === "number" &&
        session.expiresAt <= Date.now()) {
      clearSession();
      return null;
    }
    return session;
  }

  function clearSession() {
    try { window.localStorage.removeItem(SESSION_KEY); } catch (err) { /* ignore */ }
  }

  /* ---------------------------------------------------------------- */
  /* Password reset (simulated locally — no e-mail is sent)           */
  /* ---------------------------------------------------------------- */
  function loadResets() {
    var resets = readJson(RESETS_KEY, {});
    return resets && typeof resets === "object" && !Array.isArray(resets)
      ? resets : {};
  }

  /**
   * Always "succeeds" and returns a code, whether or not the address
   * has a browser-local account, so step 1 of the demo flow does not
   * reveal which addresses are registered. In this demo the code is
   * shown on screen (no e-mail exists); a real site must e-mail it.
   * Only the salted hash of the code is stored, for 15 minutes.
   */
  function requestPasswordReset(email) {
    var wanted = normalizeEmail(email);
    var code = String(Math.floor(100000 + Math.random() * 900000));
    try {
      if (window.crypto && window.crypto.getRandomValues) {
        var values = new Uint32Array(1);
        window.crypto.getRandomValues(values);
        code = String(100000 + (values[0] % 900000));
      }
    } catch (err) { /* keep the Math.random code */ }

    var salt = randomHex(16);
    var resets = loadResets();
    var expiresAt = Date.now() + RESET_TTL_MS;
    resets[wanted] = {
      salt: salt,
      codeHash: hashWithSalt(salt, code),
      expiresAt: expiresAt,
      attempts: 0,
      requestedAt: Date.now()
    };
    if (!writeJson(RESETS_KEY, resets)) return { ok: false, error: "storage" };
    return { ok: true, code: code, expiresAt: expiresAt };
  }

  /**
   * Redeem a reset code. Works for locally registered members and the
   * demo member (browser-local override). Unknown addresses and the
   * demo administrator get the same generic "invalid" result as a
   * wrong code; codes expire after 15 minutes, allow 5 attempts, and
   * are single-use.
   */
  function resetPassword(email, code, newPassword) {
    var wanted = normalizeEmail(email);
    var resets = loadResets();
    var record = resets[wanted];
    if (!record || !record.salt) return { ok: false, error: "invalid" };

    if (typeof record.expiresAt === "number" && record.expiresAt <= Date.now()) {
      delete resets[wanted];
      writeJson(RESETS_KEY, resets);
      return { ok: false, error: "expired" };
    }
    if ((record.attempts || 0) >= RESET_MAX_ATTEMPTS) {
      delete resets[wanted];
      writeJson(RESETS_KEY, resets);
      return { ok: false, error: "attempts" };
    }
    if (hashWithSalt(record.salt, String(code || "").trim()) !== record.codeHash) {
      record.attempts = (record.attempts || 0) + 1;
      resets[wanted] = record;
      writeJson(RESETS_KEY, resets);
      return { ok: false, error: "invalid" };
    }

    /* Code is correct. Only a member account can actually be reset. */
    var isDemoMember = wanted === demoMemberEmail();
    var account = isDemoMember ? null : findAccount(wanted);
    if (!isDemoMember && !account) {
      /* Unknown address / demo admin: same generic failure, and the
         code is consumed so it cannot be probed further. */
      delete resets[wanted];
      writeJson(RESETS_KEY, resets);
      return { ok: false, error: "invalid" };
    }

    var salt = randomHex(16);
    var stored;
    if (isDemoMember) {
      stored = writeJson(DEMO_MEMBER_PASSWORD_KEY, {
        salt: salt,
        passwordHash: hashWithSalt(salt, newPassword),
        hashAlgorithm: "SHA-256 (salted, browser-local demo)",
        updatedAt: Date.now()
      });
    } else {
      var accounts = loadAccounts();
      for (var i = 0; i < accounts.length; i++) {
        if (normalizeEmail(accounts[i].email) === wanted) {
          accounts[i].salt = salt;
          accounts[i].passwordHash = hashWithSalt(salt, newPassword);
          accounts[i].hashAlgorithm = "SHA-256 (salted, browser-local demo)";
          accounts[i].passwordUpdatedAt = Date.now();
        }
      }
      stored = writeJson(ACCOUNTS_KEY, accounts);
    }
    if (!stored) return { ok: false, error: "storage" };

    delete resets[wanted];
    writeJson(RESETS_KEY, resets);
    /* A reset signs out any existing member session for that account. */
    var session = readSession();
    if (session && normalizeEmail(session.email) === wanted) clearSession();
    return { ok: true, email: wanted };
  }

  /* ---------------------------------------------------------------- */
  /* Account Settings: change password / e-mail / name / username     */
  /* (browser-local demo accounts only — see header note)             */
  /* ---------------------------------------------------------------- */
  function usernameTaken(username, exceptEmail) {
    var wanted = String(username || "").trim().toLowerCase();
    if (!wanted) return false;
    if (["admin", "administrator", "townhall", "webhostingcoop"].indexOf(wanted) !== -1) {
      return true;
    }
    var accounts = loadAccounts();
    for (var i = 0; i < accounts.length; i++) {
      if (accounts[i] && accounts[i].username &&
          String(accounts[i].username).toLowerCase() === wanted &&
          normalizeEmail(accounts[i].email) !== normalizeEmail(exceptEmail)) {
        return true;
      }
    }
    return false;
  }

  /**
   * Verify the current password for the signed-in account and replace
   * it, so the next sign-in needs the new password. Works for locally
   * registered members and the demo member (browser-local override).
   */
  function changePassword(email, currentPassword, newPassword) {
    var wanted = normalizeEmail(email);
    var check = verifyMemberCredentials(wanted, currentPassword);
    if (!check.ok) return { ok: false, error: "current" };
    var salt = randomHex(16);
    var stored;
    if (wanted === demoMemberEmail()) {
      stored = writeJson(DEMO_MEMBER_PASSWORD_KEY, {
        salt: salt,
        passwordHash: hashWithSalt(salt, newPassword),
        hashAlgorithm: "SHA-256 (salted, browser-local demo)",
        updatedAt: Date.now()
      });
    } else {
      var accounts = loadAccounts();
      accounts.forEach(function (account) {
        if (normalizeEmail(account.email) === wanted) {
          account.salt = salt;
          account.passwordHash = hashWithSalt(salt, newPassword);
          account.hashAlgorithm = "SHA-256 (salted, browser-local demo)";
          account.passwordUpdatedAt = Date.now();
        }
      });
      stored = writeJson(ACCOUNTS_KEY, accounts);
    }
    return stored ? { ok: true } : { ok: false, error: "storage" };
  }

  /**
   * Apply Account Settings identity changes (e-mail, display name,
   * username) to the signed-in browser-local account and its session,
   * so signing in with the new e-mail works. E-mail and username must
   * not belong to another stored account (or a reserved address).
   */
  function updateAccountIdentity(currentEmail, details) {
    var current = normalizeEmail(currentEmail);
    var email = normalizeEmail(details.email || current);
    var name = String(details.name || "").trim().replace(/\s+/g, " ");
    var username = String(details.username || "").trim();
    if (!isValidEmail(email)) return { ok: false, error: "email-invalid" };
    if (email !== current && emailTaken(email)) {
      return { ok: false, error: "email-taken" };
    }
    if (username && usernameTaken(username, current)) {
      return { ok: false, error: "username-taken" };
    }
    var isDemo = current === demoMemberEmail();
    var account = isDemo ? null : findAccount(current);
    if (!isDemo && !account) return { ok: false, error: "unknown" };

    if (isDemo) {
      if (email !== current &&
          !writeJson(DEMO_MEMBER_EMAIL_KEY, { email: email, updatedAt: Date.now() })) {
        return { ok: false, error: "storage" };
      }
      if (name && !writeJson(DEMO_MEMBER_NAME_KEY, { name: name, updatedAt: Date.now() })) {
        return { ok: false, error: "storage" };
      }
    } else {
      var accounts = loadAccounts();
      accounts.forEach(function (record) {
        if (normalizeEmail(record.email) === current) {
          record.email = email;
          if (name) record.name = name;
          if (username) record.username = username;
          record.updatedAt = Date.now();
        }
      });
      if (!writeJson(ACCOUNTS_KEY, accounts)) {
        return { ok: false, error: "storage" };
      }
    }
    var session = readSession();
    if (session && normalizeEmail(session.email) === current) {
      session.email = email;
      if (name) session.name = name;
      if (username) session.username = username;
      writeJson(SESSION_KEY, session);
    }
    return { ok: true, email: email, name: name, username: username };
  }

  window.TownhallMemberAccounts = {
    ACCOUNTS_KEY: ACCOUNTS_KEY,
    SESSION_KEY: SESSION_KEY,
    RESETS_KEY: RESETS_KEY,
    DEMO_MEMBER: { name: DEMO_MEMBER.name, email: DEMO_MEMBER.email },
    DEMO_FILL: DEMO_FILL,
    DEMO_ADMIN_EMAIL: DEMO_ADMIN.email,
    normalizeEmail: normalizeEmail,
    isValidEmail: isValidEmail,
    emailTaken: emailTaken,
    createAccount: createAccount,
    verifyMemberCredentials: verifyMemberCredentials,
    createSession: createSession,
    readSession: readSession,
    clearSession: clearSession,
    requestPasswordReset: requestPasswordReset,
    resetPassword: resetPassword,
    demoMemberEmail: demoMemberEmail,
    usernameTaken: usernameTaken,
    changePassword: changePassword,
    updateAccountIdentity: updateAccountIdentity,
    hashSecret: hashWithSalt,
    randomHex: randomHex,
    /* Exposed for verification of the hash implementation. */
    _sha256Hex: sha256Hex
  };
})();
