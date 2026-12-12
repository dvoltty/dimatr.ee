(function () {
  "use strict";
  const SITE_KEY = (location.pathname.split("/").filter(Boolean)[0] || location.host).replace(/[^a-z0-9_-]/gi, "_");
  const IS_DVOLTTY_STUDIO = location.pathname.split("/").filter(Boolean)[0] === "dvoltty-creative-studio";
  const CONSENT_KEY = "site_cookie_consent_v1_" + SITE_KEY;
  const readConsent = () => {
    try {
      const match = document.cookie.match(new RegExp("(?:^|; )" + CONSENT_KEY + "=([^;]+)"));
      if (match) return JSON.parse(decodeURIComponent(match[1]));
      const value = localStorage.getItem(CONSENT_KEY);
      return value ? JSON.parse(value) : null;
    } catch (_) { return null; }
  };
  const saveConsent = value => {
    const packed = encodeURIComponent(JSON.stringify({ ...value, updatedAt: new Date().toISOString() }));
    try {
      const parts = location.pathname.split("/").filter(Boolean);
      const cookiePath = "/" + (parts[0] || "") + (parts.length ? "/" : "");
      document.cookie = CONSENT_KEY + "=" + packed + "; Max-Age=" + (180 * 24 * 60 * 60) + "; Path=" + cookiePath + "; SameSite=Lax; Secure";
    } catch (_) {}
    try { localStorage.setItem(CONSENT_KEY, packed); } catch (_) {}
  };

  let installPrompt = null;
  const isStandalone = () => window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
  window.addEventListener("beforeinstallprompt", event => {
    event.preventDefault();
    installPrompt = event;
    const card = document.getElementById("site-install-app");
    const action = document.getElementById("site-install-action");
    if (card && !isStandalone()) { card.hidden = false; if (action) action.textContent = "Install"; }
  });
  window.addEventListener("appinstalled", () => {
    installPrompt = null;
    const card = document.getElementById("site-install-app");
    if (card) card.hidden = true;
  });

  const boot = () => {
    if (!document.body || document.getElementById("site-install-app")) return;
    const ui = [
      "<section id='site-cookie-banner' role='dialog' aria-label='Cookie preferences' aria-live='polite'><h2>We use cookies</h2><p>We use essential storage to make this website work and, only with your permission, optional analytics or marketing cookies. You can change your choice at any time.</p><div class='site-cookie-actions'><button type='button' class='site-cookie-accept' id='site-cookie-accept'>Accept all</button><button type='button' class='site-cookie-reject' id='site-cookie-reject'>Reject optional</button><button type='button' id='site-cookie-customise'>Cookie settings</button></div></section>",
      "<button type='button' id='site-cookie-settings'>Cookie settings</button>",
      "<div id='site-cookie-modal' hidden><div class='site-cookie-panel' role='dialog' aria-modal='true' aria-labelledby='site-cookie-title'><h2 id='site-cookie-title'>Cookie settings</h2><p>Choose which optional cookies this website may use. Essential storage is always active for core site features and remembering your choice.</p><div class='site-cookie-option'><span><b>Essential</b><small>Required for security and core site features.</small></span><input type='checkbox' checked disabled aria-label='Essential cookies always active'></div><label class='site-cookie-option'><span><b>Analytics</b><small>Helps us understand website usage.</small></span><input id='site-cookie-analytics' type='checkbox'></label><label class='site-cookie-option'><span><b>Marketing</b><small>Allows relevant campaign and advertising tools.</small></span><input id='site-cookie-marketing' type='checkbox'></label><div class='site-cookie-modal-actions'><button type='button' id='site-cookie-cancel'>Cancel</button><button type='button' class='site-cookie-save' id='site-cookie-save'>Save preferences</button></div></div></div>",
      "<aside id='site-install-app' role='dialog' aria-label='Install this website as an app' aria-live='polite' hidden><div class='site-install-copy'><strong>Install this app</strong><span>Open this website faster from your home screen.</span></div><div class='site-install-actions'><button type='button' id='site-install-action'>Install</button><button type='button' id='site-install-dismiss' aria-label='Dismiss install invitation'>×</button></div></aside>",
    ].join("");
    document.body.insertAdjacentHTML("beforeend", ui);

    const style = document.createElement("style");
    style.textContent = [
      "#site-install-app{position:fixed;z-index:100001;right:18px;bottom:18px;box-sizing:border-box;width:min(350px,calc(100vw - 36px));padding:14px 15px;background:#fff;color:#172033;border:1px solid #dce3ed;border-radius:16px;box-shadow:0 14px 42px #07162d30;font:inherit;display:flex;align-items:center;gap:12px}",
      "#site-install-app[hidden],#site-refresh-button[hidden]{display:none!important}",
      ".site-install-copy{display:flex;flex:1;min-width:0;flex-direction:column;gap:4px}",
      ".site-install-copy strong{font-size:13px;color:#172033}",
      ".site-install-copy span{font-size:11px;line-height:1.45;color:#617087}",
      ".site-install-actions{display:flex;align-items:center;gap:5px}",
      "#site-install-action{border:0;border-radius:9px;padding:9px 12px;background:#174ea6;color:#fff;font:inherit;font-size:12px;font-weight:700;cursor:pointer}",
      "#site-refresh-button{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:100002;border:0;border-radius:999px;padding:13px 30px;background:#174ea6;color:#fff;box-shadow:0 14px 42px #07162d45;font:inherit;font-size:14px;font-weight:800;cursor:pointer}",
      "#site-refresh-button:disabled{opacity:.65;cursor:wait}",
      "#site-install-dismiss{border:0;background:transparent;color:#66758b;font-size:20px;line-height:1;padding:5px;cursor:pointer}",
      "#site-cookie-banner,#site-cookie-settings,#site-cookie-modal{font-family:inherit;box-sizing:border-box}",
      "@media(max-width:600px){#site-install-app{right:10px;width:calc(100vw - 20px);bottom:10px;padding:12px}#site-refresh-button{max-width:calc(100vw - 32px)}}"
    ].join("");
    document.head.appendChild(style);

    const $ = id => document.getElementById(id);
    const banner = $("site-cookie-banner"), modal = $("site-cookie-modal"), install = $("site-install-app");
    if (!readConsent()) banner.classList.add("is-visible");
    const openSettings = () => {
      const consent = readConsent() || {};
      $("site-cookie-analytics").checked = !!consent.analytics;
      $("site-cookie-marketing").checked = !!consent.marketing;
      modal.hidden = false;
    };
    const closeSettings = () => { modal.hidden = true; };
    const commit = value => {
      saveConsent({ essential: true, analytics: !!value.analytics, marketing: !!value.marketing });
      banner.classList.remove("is-visible"); closeSettings();
    };
    $("site-cookie-accept").addEventListener("click", () => commit({ analytics: true, marketing: true }));
    $("site-cookie-reject").addEventListener("click", () => commit({ analytics: false, marketing: false }));
    $("site-cookie-customise").addEventListener("click", openSettings);
    $("site-cookie-settings").addEventListener("click", openSettings);
    $("site-cookie-cancel").addEventListener("click", closeSettings);
    $("site-cookie-save").addEventListener("click", () => commit({
      analytics: $("site-cookie-analytics").checked, marketing: $("site-cookie-marketing").checked
    }));
    modal.addEventListener("click", event => { if (event.target === modal) closeSettings(); });

    const refresh = document.createElement("button");
    refresh.type = "button"; refresh.id = "site-refresh-button";
    refresh.setAttribute("aria-label", "Refresh this page"); refresh.title = "Refresh this page";
    refresh.textContent = "Refresh";
    refresh.hidden = true;
    document.body.appendChild(refresh);
    refresh.addEventListener("click", () => { refresh.disabled = true; window.location.reload(); });

    if (!isStandalone()) {
      install.hidden = false;
      $("site-install-action").textContent = installPrompt ? "Install" : "How to install";
    } else install.hidden = true;
    $("site-install-dismiss").addEventListener("click", () => { install.hidden = true; });
    $("site-install-action").addEventListener("click", async () => {
      if (isStandalone()) { install.hidden = true; return; }
      if (installPrompt) {
        const promptEvent = installPrompt; installPrompt = null;
        try {
          await promptEvent.prompt();
          const choice = await promptEvent.userChoice;
          if (choice && choice.outcome === "accepted") install.hidden = true;
          else $("site-install-action").textContent = "How to install";
        } catch (_) { $("site-install-action").textContent = "How to install"; }
        return;
      }
      const ua = navigator.userAgent || "";
      if (/iphone|ipad|ipod/i.test(ua)) {
        alert("To install this website on your iPhone or iPad, open it in Safari, tap the Share button, then choose Add to Home Screen.");
      } else if (/android/i.test(ua)) {
        alert("Open your browser menu and choose Install app or Add to Home screen. If the option is missing, this browser may not currently support installation for this site.");
      } else {
        alert("Open your browser menu and choose Install app or Create shortcut. If that option is missing, check that you are using a supported browser and that the website is available over HTTPS.");
      }
    });

    let updateWorker = null, reloadAfterUpdate = false;
    const showUpdate = worker => { updateWorker = worker || null; refresh.hidden = IS_DVOLTTY_STUDIO; };
    refresh.addEventListener("click", () => {
      refresh.disabled = true; reloadAfterUpdate = true;
      if (updateWorker) updateWorker.postMessage({ type: "SKIP_WAITING" });
      else window.location.reload();
    });
    if (!IS_DVOLTTY_STUDIO && "serviceWorker" in navigator && location.protocol === "https:") {
      navigator.serviceWorker.register("./sw.js", { scope: "./" }).then(registration => {
        const checkWaiting = () => { if (registration.waiting) showUpdate(registration.waiting); };
        checkWaiting();
        registration.addEventListener("updatefound", () => {
          const worker = registration.installing;
          if (worker) worker.addEventListener("statechange", () => {
            if (worker.state === "installed" && navigator.serviceWorker.controller) checkWaiting();
          });
        });
        let pageFingerprint = null;
        const fingerprint = value => { let hash = 2166136261; for (let i=0;i<value.length;i++) hash=Math.imul(hash^value.charCodeAt(i),16777619); return (hash>>>0).toString(16); };
        const checkForUpdates = () => {
          if (document.visibilityState !== "visible") return;
          registration.update().then(checkWaiting).catch(() => {});
          fetch("./index.html?__site_update_check="+Date.now(),{cache:"no-store"}).then(x=>x.ok?x.text():"").then(content=>{
            if(!content)return; const next=fingerprint(content);
            if(pageFingerprint===null)pageFingerprint=next;
            else if(next!==pageFingerprint)showUpdate(registration.waiting||null);
          }).catch(()=>{});
        };
        checkForUpdates(); window.setInterval(checkForUpdates,300000);
        document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")checkForUpdates();});
      }).catch(()=>{});
      navigator.serviceWorker.addEventListener("controllerchange",()=>{if(reloadAfterUpdate)window.location.reload();});
    }
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot, { once: true });
  else boot();
})();