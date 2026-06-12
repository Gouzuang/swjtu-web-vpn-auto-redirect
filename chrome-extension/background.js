const VPN_HOST = "vpn.swjtu.edu.cn";

const DEFAULT_WHITELIST = [
  "lib.swjtu.edu.cn",
  "mail.swjtu.edu.cn",
  "one.swjtu.edu.cn",
];

const DEFAULT_BLACKLIST = [
  "*.vpn.swjtu.edu.cn",
  "vpn.swjtu.edu.cn",
];

const PROTECTED_BLACKLIST = ["*.vpn.swjtu.edu.cn", "vpn.swjtu.edu.cn"];

function matchDomain(hostname, pattern) {
  if (pattern.startsWith("*.")) {
    var suffix = pattern.slice(1);
    return hostname.endsWith(suffix) && hostname.length > suffix.length;
  }
  return hostname === pattern || hostname.endsWith("." + pattern);
}

function matchesAny(hostname, patterns) {
  for (var i = 0; i < patterns.length; i++) {
    if (matchDomain(hostname, patterns[i])) return true;
  }
  return false;
}

function isVpnUrl(url) {
  try {
    var h = new URL(url).hostname;
    return h.endsWith("." + VPN_HOST) || h === VPN_HOST;
  } catch {
    return false;
  }
}

function isIpUrl(url) {
  try {
    return /^\d{1,3}(\.\d{1,3}){3}$/.test(new URL(url).hostname);
  } catch {
    return false;
  }
}

function toVpnUrl(url) {
  try {
    var parsed = new URL(url);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
    var hostname = parsed.hostname;
    var port = parsed.port;
    var path = parsed.pathname + parsed.search;
    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(hostname)) {
      return "http://" + hostname.replace(/\./g, "-") + (port ? "-" + port : "") + "-p." + VPN_HOST + ":8118" + path;
    }
    return "http://" + hostname.replace(/\./g, "-") + "-s." + VPN_HOST + ":8118" + path;
  } catch {
    return null;
  }
}

function fromVpnUrl(url) {
  try {
    var parsed = new URL(url);
    if (!parsed.hostname.endsWith("." + VPN_HOST)) return null;
    var prefix = parsed.hostname.split("." + VPN_HOST)[0];
    if (!prefix) return null;
    var path = parsed.pathname + parsed.search;
    if (prefix.endsWith("-p")) {
      var raw = prefix.slice(0, -2);
      var parts = raw.split("-");
      if (parts.length < 5) return null;
      var ip = parts.slice(0, 4).join(".");
      if (!/^\d{1,3}(\.\d{1,3}){3}$/.test(ip)) return null;
      var port = parts.slice(4).join("-");
      return "http://" + ip + (port ? ":" + port : "") + path;
    }
    if (prefix.endsWith("-s")) {
      var raw2 = prefix.slice(0, -2);
      if (!raw2) return null;
      return "http://" + raw2.replace(/-/g, ".") + path;
    }
    return null;
  } catch {
    return null;
  }
}

async function getConfig() {
  var result = await chrome.storage.sync.get(["mode", "whitelist", "blacklist", "swjtuWildcard"]);
  return {
    mode: result.mode ?? "on",
    whitelist: result.whitelist ?? DEFAULT_WHITELIST,
    blacklist: result.blacklist ?? DEFAULT_BLACKLIST,
    swjtuWildcard: result.swjtuWildcard ?? true,
  };
}

function shouldRedirect(url, config, mode) {
  try {
    var parsed = new URL(url);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
    if (parsed.hostname.endsWith("." + VPN_HOST) || parsed.hostname === VPN_HOST) return null;

    if (mode === "on") {
      if (isIpUrl(url)) return null;
      var inWhitelist = matchesAny(parsed.hostname, config.whitelist);
      var inSwjtu = config.swjtuWildcard && matchDomain(parsed.hostname, "*.swjtu.edu.cn");
      if (!inWhitelist && !inSwjtu) return null;
      if (matchesAny(parsed.hostname, config.blacklist)) return null;
      return toVpnUrl(url);
    }

    if (mode === "reverse") {
      var orig = fromVpnUrl(url);
      if (!orig) return null;
      if (isIpUrl(orig)) return orig;
      var origHost = new URL(orig).hostname;
      var inWl = matchesAny(origHost, config.whitelist);
      var inSw = config.swjtuWildcard && matchDomain(origHost, "*.swjtu.edu.cn");
      if (!inWl && !inSw) return null;
      if (matchesAny(origHost, config.blacklist)) return null;
      return orig;
    }

    return null;
  } catch {
    return null;
  }
}

chrome.webNavigation.onBeforeNavigate.addListener(
  async function (details) {
    if (details.frameId !== 0) return;
    var config = await getConfig();
    if (config.mode === "off") return;
    var redirectUrl = shouldRedirect(details.url, config, config.mode);
    if (redirectUrl) {
      chrome.tabs.update(details.tabId, { url: redirectUrl });
    }
  },
  { url: [{ schemes: ["http", "https"] }] }
);

chrome.runtime.onMessage.addListener(function (msg, sender, sendResponse) {
  if (msg.type === "oneTimeVpn") {
    chrome.tabs.query({ active: true, currentWindow: true }, function (tabs) {
      var tab = tabs[0];
      if (!tab || !tab.url) return;
      if (isVpnUrl(tab.url)) {
        sendResponse({ alreadyVpn: true });
        return;
      }
      var vpnUrl = toVpnUrl(tab.url);
      if (vpnUrl) {
        chrome.tabs.update(tab.id, { url: vpnUrl });
        sendResponse({ ok: true });
      }
    });
    return true;
  }
});

chrome.runtime.onInstalled.addListener(async function (details) {
  if (details.reason === "install") {
    await chrome.storage.sync.set({
      mode: "on",
      whitelist: DEFAULT_WHITELIST,
      blacklist: DEFAULT_BLACKLIST,
      swjtuWildcard: true,
    });
  }
  if (details.reason === "update") {
    var result = await chrome.storage.sync.get(["enabled", "mode", "domains"]);
    if (result.enabled === false && !result.mode) {
      await chrome.storage.sync.set({ mode: "off" });
    } else if (!result.mode) {
      await chrome.storage.sync.set({ mode: "on" });
    }
    if (result.domains && !result.whitelist) {
      await chrome.storage.sync.set({ whitelist: result.domains });
    }
    await chrome.storage.sync.remove(["enabled", "domains"]);
  }
});
