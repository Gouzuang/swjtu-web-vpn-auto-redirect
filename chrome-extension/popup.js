var DEFAULT_WHITELIST = ["lib.swjtu.edu.cn", "mail.swjtu.edu.cn", "one.swjtu.edu.cn"];
var DEFAULT_BLACKLIST = ["*.vpn.swjtu.edu.cn", "vpn.swjtu.edu.cn"];
var PROTECTED = ["*.vpn.swjtu.edu.cn", "vpn.swjtu.edu.cn"];

var mode = "on";
var whitelist = [];
var blacklist = [];
var swjtuWildcard = true;
var wlSelected = new Set();
var blSelected = new Set();
var importTarget = null;

var modeBtns = document.querySelectorAll(".mode-btn");
var btnVpnOnce = document.getElementById("btn-vpn-once");
var swjtuCb = document.getElementById("swjtu-wildcard");
var whitelistEl = document.getElementById("whitelist-el");
var blacklistEl = document.getElementById("blacklist-el");
var newWhitelist = document.getElementById("new-whitelist");
var newBlacklist = document.getElementById("new-blacklist");
var btnWlAdd = document.getElementById("btn-wl-add");
var btnBlAdd = document.getElementById("btn-bl-add");
var btnWlImport = document.getElementById("btn-wl-import");
var btnBlImport = document.getElementById("btn-bl-import");
var wlBatch = document.getElementById("wl-batch");
var blBatch = document.getElementById("bl-batch");
var wlCount = document.getElementById("wl-count");
var blCount = document.getElementById("bl-count");
var toastPopup = document.getElementById("toast-popup");
var importOverlay = document.getElementById("import-overlay");
var importTitle = document.getElementById("import-title");
var importText = document.getElementById("import-text");
var btnImportCancel = document.getElementById("btn-import-cancel");
var btnImportConfirm = document.getElementById("btn-import-confirm");

function save() {
  chrome.storage.sync.set({ mode: mode, whitelist: whitelist, blacklist: blacklist, swjtuWildcard: swjtuWildcard });
}

function showToast(msg, type) {
  toastPopup.textContent = msg;
  toastPopup.className = "toast-popup show " + (type || "info");
  setTimeout(function () { toastPopup.className = "toast-popup"; }, 2000);
}

function renderList(container, items, selected, protectedItems) {
  container.innerHTML = "";
  if (items.length === 0) {
    container.innerHTML = '<div class="empty-hint">暂无规则</div>';
    return;
  }
  items.forEach(function (d) {
    var isProtected = protectedItems.indexOf(d) >= 0;
    var item = document.createElement("div");
    item.className = "item";

    var cb = document.createElement("input");
    cb.type = "checkbox";
    cb.checked = selected.has(d);
    cb.disabled = isProtected;
    cb.onchange = function () {
      if (cb.checked) selected.add(d); else selected.delete(d);
      render();
    };

    var span = document.createElement("span");
    span.textContent = d;

    var delBtn = document.createElement("button");
    delBtn.className = "del-btn";
    if (isProtected) {
      delBtn.textContent = "🔒";
      delBtn.disabled = true;
      delBtn.title = "不可删除";
    } else {
      delBtn.textContent = "删除";
      delBtn.onclick = function () { removeItem(d); };
    }

    item.appendChild(cb);
    item.appendChild(span);
    item.appendChild(delBtn);
    container.appendChild(item);
  });
}

function renderBatch(bar, countEl, selected, items) {
  var selectable = items.filter(function (d) { return PROTECTED.indexOf(d) < 0; });
  bar.style.display = selected.size > 0 ? "flex" : "none";
  countEl.textContent = selected.size > 0 ? "已选 " + selected.size + " 项" : "";
}

function render() {
  modeBtns.forEach(function (btn) {
    btn.className = "mode-btn";
    if (btn.dataset.mode === mode) btn.classList.add("active-" + mode);
  });
  swjtuCb.checked = swjtuWildcard;
  renderList(whitelistEl, whitelist, wlSelected, []);
  renderList(blacklistEl, blacklist, blSelected, PROTECTED);
  renderBatch(wlBatch, wlCount, wlSelected, whitelist);
  renderBatch(blBatch, blCount, blSelected, blacklist);
}

function addWhitelist() {
  var d = newWhitelist.value.trim().toLowerCase();
  if (!d || whitelist.indexOf(d) >= 0) return;
  whitelist.push(d);
  newWhitelist.value = "";
  save(); render();
}

function addBlacklist() {
  var d = newBlacklist.value.trim().toLowerCase();
  if (!d || blacklist.indexOf(d) >= 0) return;
  blacklist.push(d);
  newBlacklist.value = "";
  save(); render();
}

function removeItem(d) {
  if (whitelist.indexOf(d) >= 0) {
    whitelist = whitelist.filter(function (x) { return x !== d; });
    wlSelected.delete(d);
  }
  if (blacklist.indexOf(d) >= 0) {
    if (PROTECTED.indexOf(d) >= 0) return;
    blacklist = blacklist.filter(function (x) { return x !== d; });
    blSelected.delete(d);
  }
  save(); render();
}

function parseDomains(text) {
  return text.split(/[\n,\s]+/).map(function (s) { return s.trim().toLowerCase(); }).filter(function (s) { return s.length > 0; });
}

function openImport(target) {
  importTarget = target;
  importTitle.textContent = target === "whitelist" ? "批量导入白名单" : "批量导入黑名单";
  importText.value = "";
  importOverlay.classList.add("show");
  importText.focus();
}

function confirmImport() {
  var parsed = parseDomains(importText.value);
  var list = importTarget === "whitelist" ? whitelist : blacklist;
  var added = 0;
  parsed.forEach(function (d) {
    if (list.indexOf(d) < 0) { list.push(d); added++; }
  });
  if (importTarget === "whitelist") whitelist = list; else blacklist = list;
  if (added > 0) { save(); render(); }
  importOverlay.classList.remove("show");
  showToast("已导入 " + added + " 条规则");
}

modeBtns.forEach(function (btn) {
  btn.addEventListener("click", function () { mode = btn.dataset.mode; save(); render(); });
});

btnVpnOnce.addEventListener("click", function () {
  chrome.runtime.sendMessage({ type: "oneTimeVpn" }, function (resp) {
    if (resp && resp.alreadyVpn) {
      showToast("当前页面已在 VPN 中", "warn");
    } else {
      window.close();
    }
  });
});

swjtuCb.addEventListener("change", function () { swjtuWildcard = swjtuCb.checked; save(); render(); });

btnWlAdd.addEventListener("click", addWhitelist);
newWhitelist.addEventListener("keydown", function (e) { if (e.key === "Enter") addWhitelist(); });
btnBlAdd.addEventListener("click", addBlacklist);
newBlacklist.addEventListener("keydown", function (e) { if (e.key === "Enter") addBlacklist(); });

btnWlImport.addEventListener("click", function () { openImport("whitelist"); });
btnBlImport.addEventListener("click", function () { openImport("blacklist"); });

document.getElementById("btn-wl-sel-all").addEventListener("click", function () { whitelist.forEach(function (d) { wlSelected.add(d); }); render(); });
document.getElementById("btn-wl-sel-none").addEventListener("click", function () { wlSelected.clear(); render(); });
document.getElementById("btn-wl-del-sel").addEventListener("click", function () { whitelist = whitelist.filter(function (d) { return !wlSelected.has(d); }); wlSelected.clear(); save(); render(); });
document.getElementById("btn-bl-sel-all").addEventListener("click", function () { blacklist.forEach(function (d) { if (PROTECTED.indexOf(d) < 0) blSelected.add(d); }); render(); });
document.getElementById("btn-bl-sel-none").addEventListener("click", function () { blSelected.clear(); render(); });
document.getElementById("btn-bl-del-sel").addEventListener("click", function () { blacklist = blacklist.filter(function (d) { return !blSelected.has(d) || PROTECTED.indexOf(d) >= 0; }); blSelected.clear(); save(); render(); });

btnImportCancel.addEventListener("click", function () { importOverlay.classList.remove("show"); });
importOverlay.addEventListener("click", function (e) { if (e.target === importOverlay) importOverlay.classList.remove("show"); });
btnImportConfirm.addEventListener("click", confirmImport);

chrome.storage.sync.get(["mode", "whitelist", "blacklist", "swjtuWildcard"], function (result) {
  mode = result.mode ?? "on";
  whitelist = result.whitelist ?? DEFAULT_WHITELIST;
  blacklist = result.blacklist ?? DEFAULT_BLACKLIST;
  swjtuWildcard = result.swjtuWildcard ?? true;
  render();
});
