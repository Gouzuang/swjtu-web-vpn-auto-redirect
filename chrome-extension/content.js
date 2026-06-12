(function () {
  var VPN_HOST = "vpn.swjtu.edu.cn";
  var loc = window.location;
  var hostname = loc.hostname;

  if (!hostname.endsWith("." + VPN_HOST) && hostname !== VPN_HOST) return;

  var prefix = hostname.split("." + VPN_HOST)[0];
  if (!prefix) return;

  var suffix;
  if (prefix.endsWith("-p")) suffix = "-p";
  else if (prefix.endsWith("-s")) suffix = "-s";
  else return;

  var raw = prefix.slice(0, -suffix.length);
  if (!raw) return;

  var originalDomain;
  if (suffix === "-p") {
    var parts = raw.split("-");
    if (parts.length < 5) return;
    var ip = parts.slice(0, 4).join(".");
    if (!/^\d{1,3}(\.\d{1,3}){3}$/.test(ip)) return;
    var port = parts.slice(4).join("-");
    originalDomain = ip + (port ? ":" + port : "");
  } else {
    originalDomain = raw.replace(/-/g, ".");
  }

  var path = loc.pathname + loc.search;
  var originalUrl = loc.protocol + "//" + originalDomain + path;

  var toast = document.createElement("div");
  toast.id = "swjtu-vpn-toast";
  toast.innerHTML =
    '<div class="swjtu-vpn-toast-inner">' +
    '<span class="swjtu-vpn-toast-msg">已重定向到 Web VPN</span>' +
    '<button class="swjtu-vpn-toast-undo" id="swjtu-vpn-undo">撤销并关闭</button>' +
    '<button class="swjtu-vpn-toast-close" id="swjtu-vpn-close">&times;</button>' +
    '<div class="swjtu-vpn-toast-bar"></div>' +
    "</div>";

  var style = document.createElement("style");
  style.textContent =
    "#swjtu-vpn-toast{position:fixed;top:20px;left:50%;transform:translateX(-50%);z-index:2147483647;font-family:system-ui,-apple-system,sans-serif;animation:swjtu-vpn-slide-in .3s ease}" +
    ".swjtu-vpn-toast-inner{background:linear-gradient(135deg,#1a73e8,#0d47a1);color:#fff;padding:16px 24px;border-radius:12px;box-shadow:0 8px 32px rgba(0,0,0,.3);display:flex;align-items:center;gap:16px;position:relative;overflow:hidden;min-width:400px}" +
    ".swjtu-vpn-toast-msg{font-size:16px;font-weight:600}" +
    ".swjtu-vpn-toast-undo{background:rgba(255,255,255,.2);border:1px solid rgba(255,255,255,.5);color:#fff;padding:8px 20px;border-radius:6px;cursor:pointer;font-size:14px;font-weight:500;white-space:nowrap;transition:background .15s}" +
    ".swjtu-vpn-toast-undo:hover{background:rgba(255,255,255,.4)}" +
    ".swjtu-vpn-toast-close{background:none;border:none;color:rgba(255,255,255,.7);font-size:22px;cursor:pointer;padding:0 0 0 4px;line-height:1;transition:color .15s}" +
    ".swjtu-vpn-toast-close:hover{color:#fff}" +
    ".swjtu-vpn-toast-bar{position:absolute;bottom:0;left:0;height:4px;background:rgba(255,255,255,.5);width:100%;animation:swjtu-vpn-shrink 10s linear forwards}" +
    "@keyframes swjtu-vpn-slide-in{from{opacity:0;transform:translateX(-50%) translateY(-30px)}to{opacity:1;transform:translateX(-50%) translateY(0)}}" +
    "@keyframes swjtu-vpn-shrink{from{width:100%}to{width:0}}";

  document.head.appendChild(style);
  document.body.appendChild(toast);

  var undoBtn = document.getElementById("swjtu-vpn-undo");
  var closeBtn = document.getElementById("swjtu-vpn-close");
  var dismissed = false;

  function dismiss() {
    if (dismissed) return;
    dismissed = true;
    toast.style.animation = "swjtu-vpn-slide-in .2s ease reverse";
    setTimeout(function () { toast.remove(); }, 200);
  }

  undoBtn.addEventListener("click", function () {
    if (dismissed) return;
    dismissed = true;
    chrome.storage.sync.set({ mode: "off" });
    window.location.href = originalUrl;
  });

  closeBtn.addEventListener("click", dismiss);
  setTimeout(dismiss, 10000);
})();
