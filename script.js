/* ==========================================================================
   MINECRAFTHANGOUT ADMIN APP — NATIVE-FEEL SCRIPT (script.js)
   Firebase v10.12.2 Modular SDK | Android & iOS Ready (Capacitor Compatible)
   2s Splash | Swipe Drawer | Slide-up Uploads | Global Account Sync | 20 Features
   ========================================================================== */

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getAuth,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  EmailAuthProvider,
  reauthenticateWithCredential,
  verifyBeforeUpdateEmail,
  updatePassword
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  getFirestore,
  doc,
  setDoc,
  getDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  collection,
  onSnapshot,
  query,
  orderBy,
  limit
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

/* ==========================================================================
   1. FIREBASE CONFIG & CONSTANTS
   ========================================================================== */
const firebaseConfig = {
  apiKey: "AIzaSyBfjZJPbDuH8Zay_kCufHherIGZQO-3h7s",
  authDomain: "minecrafthangout.firebaseapp.com",
  projectId: "minecrafthangout",
  storageBucket: "minecrafthangout.firebasestorage.app",
  messagingSenderId: "562545041004",
  appId: "1:562545041004:web:aaac70c33a5edd64530249",
  measurementId: "G-R6KRHR54SH"
};

const PRIMARY_ADMIN_EMAILS = [
  "rehan18122006@gmail.com",
  "mirzarehanbaig18122006@gmail.com"
];

const VIEW_TITLES = {
  home: "Dashboard",
  profile: "Profile",
  pngs: "PNGs",
  mods: "Mods",
  products: "Products",
  community: "Community Post",
  socials: "Socials",
  settings: "Settings",
  users: "Users Manager",
  customize: "Customize",
  features: "User Features",
  sitecontrol: "Site Control",
  logs: "Activity Logs",
  dataprivacy: "Data & Privacy"
};

const USER_FEATURES_META = [
  { key: "compactCards", label: "1. Compact Card Mode", desc: "Tighter grid spacing", hasDefault: true, defaultVal: false },
  { key: "reduceMotion", label: "2. Reduce Animations", desc: "Faster transitions", hasDefault: true, defaultVal: false },
  { key: "highContrast", label: "3. High Contrast Text", desc: "Boost text clarity", hasDefault: true, defaultVal: false },
  { key: "largeFont", label: "4. Large Font Size", desc: "Bigger readable scale", hasDefault: true, defaultVal: false },
  { key: "showAuthor", label: "5. Show Author Names", desc: "Show uploader names", hasDefault: true, defaultVal: true },
  { key: "dataSaver", label: "6. Image Data Saver", desc: "Hide hero/bg images", hasDefault: true, defaultVal: false },
  { key: "newTabLinks", label: "7. Links in New Tab", desc: "Keep site open", hasDefault: true, defaultVal: true },
  { key: "showScrollTop", label: "8. Scroll-to-Top Arrow", desc: "Floating top button", hasDefault: true, defaultVal: true },
  { key: "enableNotifs", label: "9. Notification Bell", desc: "Red dot alerts", hasDefault: true, defaultVal: true },
  { key: "soundFx", label: "10. UI Click Sounds", desc: "Tap audio effects", hasDefault: true, defaultVal: false },
  { key: "haptics", label: "11. Mobile Haptics", desc: "Tap vibration", hasDefault: true, defaultVal: true },
  { key: "showXpBar", label: "12. Show XP Bar", desc: "Profile level card", hasDefault: true, defaultVal: true },
  { key: "xpToasts", label: "13. XP Popup Toasts", desc: "+XP notifications", hasDefault: true, defaultVal: true },
  { key: "searchHistory", label: "14. Recent Searches", desc: "Save last 5 searches", hasDefault: true, defaultVal: true },
  { key: "cardDiscount", label: "15. Card Discount %", desc: "Show -XX% badge", hasDefault: true, defaultVal: false },
  { key: "autoCloseNav", label: "16. Auto-Close Menu", desc: "Close after tap", hasDefault: true, defaultVal: true },
  { key: "analyticsOptOut", label: "17. Privacy Mode", desc: "Pause tracking toggle", hasDefault: true, defaultVal: false },
  { key: "exportMyData", label: "18. Export My Data", desc: "User JSON button", hasDefault: false, defaultVal: true },
  { key: "clearLocalCache", label: "19. Clear Cache Btn", desc: "Clear local cache", hasDefault: false, defaultVal: true },
  { key: "resetAllSettings", label: "20. Reset Settings Btn", desc: "Restore defaults", hasDefault: false, defaultVal: true }
];

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

/* ==========================================================================
   2. SAFE ICONS, TOAST, ESCAPE & THEME HELPERS
   ========================================================================== */
function refreshIcons() {
  try {
    if (window.lucide && typeof window.lucide.createIcons === "function") {
      window.lucide.createIcons();
    }
  } catch {}
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => ({
    "&": "&", "<": "<", ">": ">", '"': "", "": ""
  }[ch]));
}

function isSafeImgSrc(src) {
  const clean = String(src || "").trim();
  return clean.startsWith("https://") || clean.startsWith("http://") || clean.startsWith("data:image/");
}

function ensureRupee(raw) {
  const clean = String(raw ?? "").trim();
  if (!clean) return "";
  if (/^[₹$€£]/.test(clean)) return clean;
  if (/^\d/.test(clean)) return `₹${clean}`;
  return clean;
}

function formatNum(n) {
  return Number(n || 0).toLocaleString("en-IN");
}

function formatRelative(iso) {
  if (!iso) return "Just now";
  const sec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (sec < 60) return "Just now";
  if (sec < 3600) return `${Math.floor(sec / 60)}m ago`;
  if (sec < 86400) return `${Math.floor(sec / 3600)}h ago`;
  return `${Math.floor(sec / 86400)}d ago`;
}

let toastTimer = null;
function showToast(msg) {
  const el = document.getElementById("appToast");
  if (!el) return;
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
}

function showMsg(el, text, isOk = false) {
  if (!el) return;
  el.textContent = text;
  el.className = `app-status-msg ${isOk ? "success" : ""}`;
  el.classList.remove("hidden");
}

// Block context menu (long-press copy/save) outside inputs
document.addEventListener("contextmenu", (e) => {
  if (!e.target.closest("input, textarea, select")) {
    e.preventDefault();
  }
});

// Appearance (Light / Dark / Use System)
const sysPref = window.matchMedia("(prefers-color-scheme: dark)");
function applyThemeMode(mode) {
  const chosen = ["light", "dark", "system"].includes(mode) ? mode : "dark";
  localStorage.setItem("mh_app_theme_mode", chosen);
  const effective = chosen === "system" ? (sysPref.matches ? "dark" : "light") : chosen;
  document.documentElement.setAttribute("data-theme", effective);
  document.getElementById("dotLight")?.classList.toggle("selected", chosen === "light");
  document.getElementById("dotDark")?.classList.toggle("selected", chosen === "dark");
  document.getElementById("dotSystem")?.classList.toggle("selected", chosen === "system");
}
sysPref.addEventListener?.("change", () => {
  if (localStorage.getItem("mh_app_theme_mode") === "system") applyThemeMode("system");
});
applyThemeMode(localStorage.getItem("mh_app_theme_mode") || "dark");

document.querySelectorAll("[data-theme-set]").forEach((btn) => {
  btn.addEventListener("click", () => {
    applyThemeMode(btn.dataset.themeSet);
    showToast(`Theme: ${btn.dataset.themeSet === "system" ? "System" : btn.dataset.themeSet}`);
  });
});

/* ==========================================================================
   3. GLOBAL STATE
   ========================================================================== */
let currentAdmin = null;
let adminProfile = null;
let extraAdminEmails = [];
let listenersStarted = false;
let currentView = "home";
let activeUploadType = "png";
let pendingUploadImgDataUrl = "";

let allMods = [];
let allUploads = [];
let allProducts = [];
let allPolls = [];
let allUsers = [];
let allLogs = [];
let allSocialLinks = [];
let siteDailyList = [];
let socialDailyList = [];
let siteTotals = {};
let socialTotals = {};
let siteConfig = {};
let customizeConfig = {};
let featuresControl = {
  enabled: USER_FEATURES_META.reduce((a, f) => { a[f.key] = true; return a; }, {}),
  defaults: USER_FEATURES_META.reduce((a, f) => { if (f.hasDefault) a[f.key] = f.defaultVal; return a; }, {})
};

/* ==========================================================================
   4. 2-SECOND SPLASH SCREEN + AUTH GATE
   ========================================================================== */
let splashDone = false;
let authChecked = false;

function revealAfterSplash() {
  if (!splashDone || !authChecked) return;
  const splash = document.getElementById("splashScreen");
  splash?.classList.add("fade-out");
  setTimeout(() => splash?.classList.add("hidden"), 380);

  if (currentAdmin) {
    document.getElementById("loginScreen")?.classList.add("hidden");
    document.getElementById("appShell")?.classList.remove("hidden");
  } else {
    document.getElementById("appShell")?.classList.add("hidden");
    document.getElementById("loginScreen")?.classList.remove("hidden");
  }
  refreshIcons();
}

setTimeout(() => {
  splashDone = true;
  revealAfterSplash();
}, 2000);

function isAuthorizedAdmin(email) {
  const lower = String(email || "").trim().toLowerCase();
  return PRIMARY_ADMIN_EMAILS.includes(lower) || extraAdminEmails.includes(lower);
}

async function loadExtraAdmins() {
  try {
    const snap = await getDoc(doc(db, "site_config", "admin_access"));
    extraAdminEmails = (snap.exists() && Array.isArray(snap.data().emails))
      ? snap.data().emails.map((e) => String(e || "").trim().toLowerCase()).filter(Boolean)
      : [];
  } catch {
    extraAdminEmails = [];
  }
}

// Login eye toggle
document.getElementById("loginEyeBtn")?.addEventListener("click", () => {
  const inp = document.getElementById("loginPassword");
  if (inp) inp.type = inp.type === "password" ? "text" : "password";
});

// Password eye toggles inside Settings modals
document.querySelectorAll("[data-eye]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const target = document.getElementById(btn.dataset.eye);
    if (target) target.type = target.type === "password" ? "text" : "password";
  });
});

document.getElementById("appLoginForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const email = document.getElementById("loginEmail").value.trim().toLowerCase();
  const pass = document.getElementById("loginPassword").value;
  const errEl = document.getElementById("loginErrorMsg");
  const btn = document.getElementById("loginSubmitBtn");
  const label = document.getElementById("loginBtnLabel");

  errEl.classList.add("hidden");
  btn.disabled = true;
  label.textContent = "Signing in...";

  try {
    await signInWithEmailAndPassword(auth, email, pass);
    await loadExtraAdmins();
    if (!isAuthorizedAdmin(email)) {
      await signOut(auth).catch(() => {});
      showMsg(errEl, "Not an authorized admin email.");
    }
  } catch (err) {
    showMsg(errEl, err.message || "Sign in failed.");
  } finally {
    btn.disabled = false;
    label.textContent = "Sign In";
  }
});

onAuthStateChanged(auth, async (user) => {
  if (user) {
    await loadExtraAdmins();
    if (isAuthorizedAdmin(user.email)) {
      currentAdmin = user;
      try {
        const snap = await getDoc(doc(db, "users", user.uid));
        adminProfile = snap.exists()
          ? snap.data()
          : { displayName: "Rehan", username: "admin", email: user.email, bio: "", avatar: "" };
      } catch {
        adminProfile = { displayName: "Rehan", username: "admin", email: user.email, bio: "", avatar: "" };
      }
      renderAccountUI();
      if (!listenersStarted) {
        startListeners();
        listenersStarted = true;
      }
    } else {
      currentAdmin = null;
      await signOut(auth).catch(() => {});
    }
  } else {
    currentAdmin = null;
  }
  authChecked = true;
  revealAfterSplash();
});

/* ==========================================================================
   5. NAVIGATION, HOME-ONLY MENU DRAWER & LEFT-TO-RIGHT SWIPE
   ========================================================================== */
function setDrawerOpen(open) {
  document.body.classList.toggle("drawer-open", Boolean(open));
}

function goView(viewName) {
  if (!VIEW_TITLES[viewName]) viewName = "home";
  currentView = viewName;

  document.querySelectorAll(".app-view").forEach((v) => {
    v.classList.toggle("active", v.id === `view-${viewName}`);
  });

  document.querySelectorAll("[data-bnav]").forEach((b) => {
    b.classList.toggle("active", b.dataset.bnav === viewName);
  });

  document.querySelectorAll(".drawer-item[data-view]").forEach((d) => {
    d.classList.toggle("active", d.dataset.view === viewName);
  });

  // Top-left Menu Bar button visible ONLY on Home
  const isHome = viewName === "home";
  const isSettingsSub = ["users", "customize", "features", "sitecontrol", "logs", "dataprivacy"].includes(viewName);
  document.getElementById("menuToggleBtn")?.classList.toggle("hidden", !isHome);
  document.getElementById("backToHomeBtn")?.classList.toggle("hidden", isHome || viewName === "settings");
  document.getElementById("topbarTitle").textContent = VIEW_TITLES[viewName];

  // Store back destination for Settings sub-views
  const backBtn = document.getElementById("backToHomeBtn");
  if (backBtn) backBtn.dataset.backTarget = isSettingsSub ? "settings" : "home";

  setDrawerOpen(false);
  document.getElementById("appMain")?.scrollTo({ top: 0, behavior: "auto" });
  refreshIcons();
}

document.querySelectorAll("[data-bnav]").forEach((btn) => {
  btn.addEventListener("click", () => goView(btn.dataset.bnav));
});

document.querySelectorAll(".drawer-item[data-view]").forEach((btn) => {
  btn.addEventListener("click", () => goView(btn.dataset.view));
});

document.querySelectorAll("[data-open-sub]").forEach((btn) => {
  btn.addEventListener("click", () => goView(btn.dataset.openSub));
});

document.getElementById("profGoManageBtn")?.addEventListener("click", () => goView("settings"));
document.getElementById("menuToggleBtn")?.addEventListener("click", () => setDrawerOpen(true));
document.getElementById("drawerBackdrop")?.addEventListener("click", () => setDrawerOpen(false));
document.getElementById("backToHomeBtn")?.addEventListener("click", (e) => {
  goView(e.currentTarget.dataset.backTarget || "home");
});

// Left-to-right swipe opens drawer ONLY on Home (never on Settings)
(function setupSwipeDrawer() {
  let sx = 0, sy = 0, active = false, wasOpen = false;
  document.addEventListener("touchstart", (e) => {
    if (e.touches.length !== 1) return;
    if (document.querySelector(".modal-backdrop.open, .sheet-backdrop.open")) return;
    wasOpen = document.body.classList.contains("drawer-open");
    if (!wasOpen && currentView !== "home") return;
    const t = e.touches[0];
    if (!wasOpen && t.clientX > 85) return;
    sx = t.clientX; sy = t.clientY; active = true;
  }, { passive: true });

  document.addEventListener("touchend", (e) => {
    if (!active || e.changedTouches.length !== 1) { active = false; return; }
    active = false;
    const t = e.changedTouches[0];
    const dx = t.clientX - sx, dy = t.clientY - sy;
    if (Math.abs(dx) < 55 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
    if (!wasOpen && dx > 0 && currentView === "home") setDrawerOpen(true);
    if (wasOpen && dx < 0) setDrawerOpen(false);
  }, { passive: true });
})();

/* ==========================================================================
   6. MODALS & SLIDE-UP "+ UPLOADS" BOTTOM SHEET
   ========================================================================== */
function openModal(id) {
  document.getElementById(id)?.classList.add("open");
  refreshIcons();
}

function closeModal(id) {
  document.getElementById(id)?.classList.remove("open");
}

document.querySelectorAll("[data-close]").forEach((btn) => {
  btn.addEventListener("click", () => closeModal(btn.dataset.close));
});

document.querySelectorAll(".modal-backdrop").forEach((bd) => {
  bd.addEventListener("click", (e) => {
    if (e.target === bd) closeModal(bd.id);
  });
});

// Slide-up Uploads Sheet
const sheetBd = document.getElementById("uploadsSheetBackdrop");
document.getElementById("openUploadsSheetBtn")?.addEventListener("click", () => {
  sheetBd?.classList.add("open");
  refreshIcons();
});
sheetBd?.addEventListener("click", (e) => {
  if (e.target === sheetBd) sheetBd.classList.remove("open");
});

document.querySelectorAll("[data-upload-type]").forEach((opt) => {
  opt.addEventListener("click", () => {
    sheetBd?.classList.remove("open");
    openDynamicUpload(opt.dataset.uploadType);
  });
});

function openDynamicUpload(type) {
  activeUploadType = type;
  pendingUploadImgDataUrl = "";
  const titleEl = document.getElementById("uploadModalTitle");
  const fields = document.getElementById("dynamicUploadFields");
  if (!fields) return;

  const titles = {
    png: "Upload Minecraft PNG",
    product: "Upload Product",
    mod: "Upload Mod",
    community: "New Community Post",
    poll: "Create Poll",
    social: "Add Social Link"
  };
  titleEl.textContent = titles[type] || "Upload";

  if (type === "png") {
    fields.innerHTML = `
      <div class="field-group"><label>PNG Title *</label><input type="text" id="duTitle" placeholder="e.g., Diamond Sword" required /></div>
      <div class="field-group"><label>Hidden Hashtags</label><input type="text" id="duTags" placeholder="#sword #diamond" /></div>
      <div class="field-group"><label>Image URL</label><input type="url" id="duImgUrl" placeholder="https://..." /></div>
      <div class="field-group"><label>Or Pick Image File (max 700KB)</label><input type="file" id="duImgFile" accept="image/*" /></div>
    `;
  } else if (type === "product") {
    fields.innerHTML = `
      <div class="field-group"><label>Product Title *</label><input type="text" id="duTitle" required /></div>
      <div class="form-row-2">
        <div class="field-group"><label>MRP Cut (₹)</label><input type="text" id="duOrig" placeholder="₹1999" /></div>
        <div class="field-group"><label>Price (₹) *</label><input type="text" id="duPrice" placeholder="₹699" required /></div>
      </div>
      <div class="field-group"><label>Buy / Affiliate URL *</label><input type="url" id="duUrl" placeholder="https://amazon.in/..." required /></div>
      <div class="field-group"><label>Description</label><textarea id="duDesc" rows="2"></textarea></div>
      <div class="field-group"><label>Hidden Hashtags</label><input type="text" id="duTags" placeholder="#gaming #mouse" /></div>
      <div class="field-group"><label>Image URL</label><input type="url" id="duImgUrl" placeholder="https://..." /></div>
      <div class="field-group"><label>Or Pick Image File</label><input type="file" id="duImgFile" accept="image/*" /></div>
    `;
  } else if (type === "mod") {
    fields.innerHTML = `
      <div class="form-row-2">
        <div class="field-group"><label>Edition</label><select id="duEdition"><option>Bedrock</option><option>Java</option></select></div>
        <div class="field-group"><label>Version *</label><input type="text" id="duVer" placeholder="1.21.4" required /></div>
      </div>
      <div class="field-group"><label>Mod Title *</label><input type="text" id="duTitle" required /></div>
      <div class="field-group"><label>Modrinth URL</label><input type="url" id="duMr" placeholder="https://modrinth.com/..." /></div>
      <div class="field-group"><label>CurseForge URL</label><input type="url" id="duCf" placeholder="https://curseforge.com/..." /></div>
      <div class="field-group"><label>Description</label><input type="text" id="duDesc" /></div>
      <div class="field-group"><label>Hidden Hashtags</label><input type="text" id="duTags" placeholder="#fps #shaders" /></div>
      <div class="field-group"><label>Thumbnail URL</label><input type="url" id="duImgUrl" placeholder="https://..." /></div>
      <div class="field-group"><label>Or Pick Thumbnail File</label><input type="file" id="duImgFile" accept="image/*" /></div>
    `;
  } else if (type === "community") {
    fields.innerHTML = `
      <div class="field-group"><label>Post Title *</label><input type="text" id="duTitle" required /></div>
      <div class="field-group"><label>Description</label><textarea id="duDesc" rows="2"></textarea></div>
      <div class="field-group"><label>Hidden Hashtags</label><input type="text" id="duTags" placeholder="#minecraft #build" /></div>
      <div class="field-group"><label>Photo URL</label><input type="url" id="duImgUrl" placeholder="https://..." /></div>
      <div class="field-group"><label>Or Pick Photo File</label><input type="file" id="duImgFile" accept="image/*" /></div>
    `;
  } else if (type === "poll") {
    fields.innerHTML = `
      <div class="field-group"><label>Question *</label><input type="text" id="duTitle" placeholder="Which mob is better?" required /></div>
      <div class="field-group"><label>Option 1 *</label><input type="text" id="duOpt1" required /></div>
      <div class="field-group"><label>Option 2 *</label><input type="text" id="duOpt2" required /></div>
    `;
  } else if (type === "social") {
    fields.innerHTML = `
      <div class="field-group"><label>Link Title *</label><input type="text" id="duTitle" placeholder="YouTube Channel" required /></div>
      <div class="field-group"><label>URL *</label><input type="text" id="duUrl" placeholder="https://youtube.com/@..." required /></div>
      <div class="field-group"><label>Short Description</label><input type="text" id="duDesc" placeholder="Daily Minecraft videos" /></div>
    `;
  }

  document.getElementById("duImgFile")?.addEventListener("change", (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (!f.type.startsWith("image/") || f.size > 700 * 1024) {
      e.target.value = "";
      return showToast("Image must be under 700KB.");
    }
    const r = new FileReader();
    r.onload = (ev) => { pendingUploadImgDataUrl = ev.target.result; };
    r.readAsDataURL(f);
  });

  openModal("uploadFormModal");
}

document.getElementById("dynamicUploadForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const title = document.getElementById("duTitle")?.value.trim() || "";
  const desc = document.getElementById("duDesc")?.value.trim() || "";
  const tags = document.getElementById("duTags")?.value.trim() || "";
  const img = pendingUploadImgDataUrl || document.getElementById("duImgUrl")?.value.trim() || "";
  const author = adminProfile?.displayName || "Admin";

  try {
    if (activeUploadType === "png") {
      if (!img) return showToast("Add an image URL or file.");
      await addDoc(collection(db, "uploads"), {
        type: "PNG", title, hashtags: tags, thumb: img,
        authorId: currentAdmin.uid, author, isOwner: true, likes: [], comments: [],
        createdAt: new Date().toISOString()
      });
    } else if (activeUploadType === "product") {
      await addDoc(collection(db, "products"), {
        type: "Product", title, description: desc, hashtags: tags,
        originalPrice: ensureRupee(document.getElementById("duOrig")?.value),
        price: ensureRupee(document.getElementById("duPrice")?.value),
        url: document.getElementById("duUrl")?.value.trim() || "",
        thumb: img, likes: [], clicks: 0, createdAt: new Date().toISOString()
      });
    } else if (activeUploadType === "mod") {
      await addDoc(collection(db, "mods"), {
        type: "Mod", edition: document.getElementById("duEdition")?.value || "Bedrock",
        version: document.getElementById("duVer")?.value.trim() || "",
        title, subtitle: desc, hashtags: tags,
        modrinthUrl: document.getElementById("duMr")?.value.trim() || "",
        curseforgeUrl: document.getElementById("duCf")?.value.trim() || "",
        thumb: img, authorId: currentAdmin.uid, author, featured: false,
        views: 0, likes: [], comments: [], createdAt: new Date().toISOString()
      });
    } else if (activeUploadType === "community") {
      if (!img) return showToast("Add a photo URL or file.");
      await addDoc(collection(db, "uploads"), {
        type: "Community", title, description: desc, hashtags: tags, thumb: img,
        authorId: currentAdmin.uid, author, isOwner: true, likes: [], comments: [],
        createdAt: new Date().toISOString()
      });
    } else if (activeUploadType === "poll") {
      await addDoc(collection(db, "polls"), {
        pollType: "text", question: title,
        option1Text: document.getElementById("duOpt1")?.value.trim() || "",
        option2Text: document.getElementById("duOpt2")?.value.trim() || "",
        option1Img: "", option2Img: "", option1Votes: [], option2Votes: [],
        createdAt: new Date().toISOString()
      });
    } else if (activeUploadType === "social") {
      await addDoc(collection(db, "social_links"), {
        title, url: document.getElementById("duUrl")?.value.trim() || "",
        description: desc, icon: "link", visible: true,
        order: allSocialLinks.length, clicks: 0, createdAt: new Date().toISOString()
      });
    }

    await addDoc(collection(db, "admin_logs"), {
      action: `App Upload (${activeUploadType.toUpperCase()})`,
      details: title, admin: author, createdAt: new Date().toISOString()
    });
    closeModal("uploadFormModal");
    showToast("Published live!");
  } catch (err) {
    showToast(err.message || "Upload failed.");
  }
});

/* ==========================================================================
   7. ACCOUNT MANAGEMENT (GLOBAL NAME SYNC, EMAIL, PASSWORD, PHOTO + CROP)
   ========================================================================== */
function renderAccountUI() {
  if (!adminProfile) return;
  const name = adminProfile.displayName || "Rehan";
  const avHtml = isSafeImgSrc(adminProfile.avatar)
    ? `<img src="${escapeHtml(adminProfile.avatar)}" alt="${escapeHtml(name)}" />`
    : escapeHtml(name.charAt(0).toUpperCase());

  document.getElementById("profAvatarBig").innerHTML = avHtml;
  document.getElementById("photoModalPreview").innerHTML = avHtml;
  document.getElementById("profName").textContent = name;
  document.getElementById("profHandle").textContent = `@${adminProfile.username || "admin"}`;
  document.getElementById("profBio").textContent = adminProfile.bio || "MinecraftHangout Admin";

  document.getElementById("setNameVal").textContent = name;
  document.getElementById("setEmailVal").textContent = currentAdmin?.email || "—";
  document.getElementById("modalCurrentEmail").textContent = currentAdmin?.email || "—";
  document.getElementById("newNameInput").value = name;
}

document.getElementById("setOpenNameBtn")?.addEventListener("click", () => {
  document.getElementById("newNameInput").value = adminProfile?.displayName || "";
  openModal("nameModal");
});
document.getElementById("setOpenEmailBtn")?.addEventListener("click", () => {
  document.getElementById("modalCurrentEmail").textContent = currentAdmin?.email || "—";
  openModal("emailModal");
});
document.getElementById("setOpenPassBtn")?.addEventListener("click", () => openModal("passModal"));
document.getElementById("setOpenPhotoBtn")?.addEventListener("click", () => openModal("photoModal"));

// Name change synced across user doc + own PNGs/Mods/Posts
document.getElementById("changeNameForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const newName = document.getElementById("newNameInput").value.trim();
  if (!newName || !currentAdmin) return;
  try {
    await setDoc(doc(db, "users", currentAdmin.uid), { displayName: newName }, { merge: true });
    await setDoc(doc(db, "site_config", "social_profile"), { name: newName }, { merge: true });

    // Sync "uploaded by" author name on admin's existing uploads & mods
    const myUploads = allUploads.filter((u) => u.authorId === currentAdmin.uid);
    for (const u of myUploads) {
      await updateDoc(doc(db, "uploads", u.id), { author: newName }).catch(() => {});
    }
    const myMods = allMods.filter((m) => m.authorId === currentAdmin.uid);
    for (const m of myMods) {
      await updateDoc(doc(db, "mods", m.id), { author: newName }).catch(() => {});
    }

    adminProfile.displayName = newName;
    renderAccountUI();
    closeModal("nameModal");
    showToast("Name updated globally!");
  } catch (err) {
    showToast(err.message);
  }
});

// Firebase Email Change (verifyBeforeUpdateEmail)
document.getElementById("changeEmailForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const curPass = document.getElementById("emailCurPass").value;
  const newEmail = document.getElementById("emailNewInput").value.trim().toLowerCase();
  const msgEl = document.getElementById("emailStatusMsg");
  try {
    const cred = EmailAuthProvider.credential(auth.currentUser.email, curPass);
    await reauthenticateWithCredential(auth.currentUser, cred);
    if (!isAuthorizedAdmin(newEmail)) {
      await setDoc(doc(db, "site_config", "admin_access"), {
        emails: Array.from(new Set([...extraAdminEmails, newEmail]))
      }, { merge: true });
    }
    await verifyBeforeUpdateEmail(auth.currentUser, newEmail);
    showMsg(msgEl, `Verification link sent to ${newEmail}`, true);
    e.target.reset();
  } catch (err) {
    showMsg(msgEl, err.message);
  }
});

// Password Change
document.getElementById("changePassForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const curPass = document.getElementById("passCurInput").value;
  const newPass = document.getElementById("passNewInput").value;
  const msgEl = document.getElementById("passStatusMsg");
  try {
    const cred = EmailAuthProvider.credential(auth.currentUser.email, curPass);
    await reauthenticateWithCredential(auth.currentUser, cred);
    await updatePassword(auth.currentUser, newPass);
    showMsg(msgEl, "Password updated!", true);
    e.target.reset();
  } catch (err) {
    showMsg(msgEl, err.message);
  }
});

// Delete Photo
document.getElementById("deletePhotoBtn")?.addEventListener("click", async () => {
  if (!window.confirm("Remove your profile photo?")) return;
  await setDoc(doc(db, "users", currentAdmin.uid), { avatar: "" }, { merge: true });
  adminProfile.avatar = "";
  renderAccountUI();
  closeModal("photoModal");
  showToast("Profile photo removed.");
});

// Circular Cropper
const cropCanvas = document.getElementById("cropCanvas");
const cropCtx = cropCanvas?.getContext("2d");
const cropZoom = document.getElementById("cropZoom");
let cImg = null, cBase = 1, cScale = 1, cX = 0, cY = 0, cDrag = false, cSX = 0, cSY = 0;

function drawCrop() {
  if (!cImg || !cropCtx) return;
  const w = 240, h = 240, s = cBase * cScale;
  const dw = cImg.naturalWidth * s, dh = cImg.naturalHeight * s;
  cropCtx.clearRect(0, 0, w, h);
  cropCtx.fillStyle = "#0c0e12";
  cropCtx.fillRect(0, 0, w, h);
  cropCtx.drawImage(cImg, (w - dw) / 2 + cX, (h - dh) / 2 + cY, dw, dh);
  cropCtx.save();
  cropCtx.beginPath();
  cropCtx.rect(0, 0, w, h);
  cropCtx.arc(w / 2, h / 2, 114, 0, Math.PI * 2, true);
  cropCtx.fillStyle = "rgba(0,0,0,0.58)";
  cropCtx.fill("evenodd");
  cropCtx.restore();
  cropCtx.beginPath();
  cropCtx.arc(w / 2, h / 2, 114, 0, Math.PI * 2);
  cropCtx.strokeStyle = "#00c2ff";
  cropCtx.lineWidth = 2.5;
  cropCtx.stroke();
}

document.getElementById("photoFileInput")?.addEventListener("change", (e) => {
  const f = e.target.files?.[0];
  if (!f) return;
  const r = new FileReader();
  r.onload = (ev) => {
    const img = new Image();
    img.onload = () => {
      cImg = img;
      cBase = Math.max(240 / img.naturalWidth, 240 / img.naturalHeight);
      cScale = 1; cX = 0; cY = 0;
      if (cropZoom) cropZoom.value = "1";
      closeModal("photoModal");
      openModal("cropModal");
      drawCrop();
    };
    img.src = ev.target.result;
  };
  r.readAsDataURL(f);
});

cropCanvas?.addEventListener("pointerdown", (e) => { cDrag = true; cSX = e.clientX - cX; cSY = e.clientY - cY; });
cropCanvas?.addEventListener("pointermove", (e) => { if (!cDrag) return; cX = e.clientX - cSX; cY = e.clientY - cSY; drawCrop(); });
["pointerup", "pointercancel"].forEach((ev) => cropCanvas?.addEventListener(ev, () => { cDrag = false; }));
cropZoom?.addEventListener("input", () => { cScale = parseFloat(cropZoom.value) || 1; drawCrop(); });
document.getElementById("cropResetBtn")?.addEventListener("click", () => { cScale = 1; cX = 0; cY = 0; if (cropZoom) cropZoom.value = "1"; drawCrop(); });
document.getElementById("cropCancelBtn")?.addEventListener("click", () => closeModal("cropModal"));
document.getElementById("cropSaveBtn")?.addEventListener("click", async () => {
  if (!cImg) return;
  const out = document.createElement("canvas");
  out.width = 256; out.height = 256;
  const ctx = out.getContext("2d");
  const ratio = 256 / 240, s = cBase * cScale * ratio;
  const dw = cImg.naturalWidth * s, dh = cImg.naturalHeight * s;
  ctx.fillStyle = "#14161a";
  ctx.fillRect(0, 0, 256, 256);
  ctx.drawImage(cImg, (256 - dw) / 2 + cX * ratio, (256 - dh) / 2 + cY * ratio, dw, dh);
  const dataUrl = out.toDataURL("image/jpeg", 0.86);
  await setDoc(doc(db, "users", currentAdmin.uid), { avatar: dataUrl }, { merge: true });
  adminProfile.avatar = dataUrl;
  renderAccountUI();
  closeModal("cropModal");
  showToast("Profile photo updated!");
});

// Logout
document.getElementById("openLogoutSheetBtn")?.addEventListener("click", () => openModal("logoutConfirmModal"));
document.getElementById("confirmLogoutBtn")?.addEventListener("click", async () => {
  closeModal("logoutConfirmModal");
  await signOut(auth);
  showToast("Logged out.");
});

/* ==========================================================================
   8. REAL-TIME FIRESTORE LISTENERS & RENDERERS
   ========================================================================== */
function startListeners() {
  onSnapshot(query(collection(db, "mods"), orderBy("createdAt", "desc")), (s) => {
    allMods = s.docs.map((d) => ({ id: d.id, ...d.data() }));
    updateCounts(); renderMods(); renderDashboard();
  });
  onSnapshot(query(collection(db, "uploads"), orderBy("createdAt", "desc")), (s) => {
    allUploads = s.docs.map((d) => ({ id: d.id, ...d.data() }));
    updateCounts(); renderPngs(); renderCommunity(); renderDashboard();
  });
  onSnapshot(query(collection(db, "products"), orderBy("createdAt", "desc")), (s) => {
    allProducts = s.docs.map((d) => ({ id: d.id, ...d.data() }));
    updateCounts(); renderProducts(); renderDashboard();
  });
  onSnapshot(query(collection(db, "social_links"), orderBy("order", "asc")), (s) => {
    allSocialLinks = s.docs.map((d) => ({ id: d.id, ...d.data() }));
    updateCounts(); renderSocials(); renderDashboard();
  });
  onSnapshot(collection(db, "users"), (s) => {
    allUsers = s.docs.map((d) => ({ id: d.id, ...d.data() }));
    renderUsers(); renderDashboard();
  });
  onSnapshot(collection(db, "site_daily_stats"), (s) => {
    siteDailyList = s.docs.map((d) => ({ id: d.id, ...d.data() }));
    renderDashboard();
  });
  onSnapshot(collection(db, "social_daily_stats"), (s) => {
    socialDailyList = s.docs.map((d) => ({ id: d.id, ...d.data() }));
    renderDashboard();
  });
  onSnapshot(doc(db, "site_config", "site_totals"), (s) => { siteTotals = s.exists() ? s.data() : {}; renderDashboard(); });
  onSnapshot(doc(db, "site_config", "social_totals"), (s) => { socialTotals = s.exists() ? s.data() : {}; renderDashboard(); });
  onSnapshot(doc(db, "site_config", "main"), (s) => {
    siteConfig = s.exists() ? s.data() : {};
    document.getElementById("scBannerEnabled").checked = Boolean(siteConfig.bannerEnabled);
    document.getElementById("scBannerText").value = siteConfig.bannerText || "";
    document.getElementById("scMaintEnabled").checked = Boolean(siteConfig.maintenanceMode);
    document.getElementById("scMaintMsg").value = siteConfig.maintenanceMsg || "";
  });
  onSnapshot(doc(db, "site_config", "customize"), (s) => {
    customizeConfig = s.exists() ? s.data() : {};
    if (customizeConfig.accentColor) document.getElementById("custAccent").value = customizeConfig.accentColor;
    if (customizeConfig.prodPriceColor) document.getElementById("custPriceColor").value = customizeConfig.prodPriceColor;
    document.getElementById("custTabTitle").value = customizeConfig.tabTitle || "MinecraftHangout";
    document.getElementById("custHomeTitle").value = customizeConfig.homeHeroHighlight || "MinecraftHangout!";
  });
  onSnapshot(doc(db, "site_config", "features_control"), (s) => {
    const d = s.exists() ? s.data() : {};
    featuresControl.enabled = { ...USER_FEATURES_META.reduce((a, f) => { a[f.key] = true; return a; }, {}), ...(d.enabled || {}) };
    renderFeatures();
  });
  onSnapshot(query(collection(db, "admin_logs"), orderBy("createdAt", "desc"), limit(30)), (s) => {
    allLogs = s.docs.map((d) => ({ id: d.id, ...d.data() }));
    renderLogs();
  });
}

function updateCounts() {
  const pngCount = allUploads.filter((u) => u.type === "PNG").length;
  const commCount = allUploads.filter((u) => u.type === "Community").length;
  document.getElementById("cntPngs").textContent = pngCount;
  document.getElementById("cntMods").textContent = allMods.length;
  document.getElementById("cntProducts").textContent = allProducts.length;
  document.getElementById("cntCommunity").textContent = commCount;
  document.getElementById("cntSocials").textContent = allSocialLinks.length;
  document.getElementById("profStatMods").textContent = allMods.length;
  document.getElementById("profStatPngs").textContent = pngCount;
  document.getElementById("profStatProducts").textContent = allProducts.length;
  document.getElementById("profStatPosts").textContent = commCount;
}

document.getElementById("dashRangeSelect")?.addEventListener("change", renderDashboard);

function renderDashboard() {
  const range = document.getElementById("dashRangeSelect")?.value || "30";
  const isLife = range === "lifetime";
  const cutoff = isLife ? "" : new Date(Date.now() - Number(range) * 86400000).toISOString().slice(0, 10);

  let visitors = 0, downloads = 0, prodClicks = 0, socialClicks = 0;
  const countries = {}, byDay = {};

  if (isLife) {
    visitors = Number(siteTotals.visitors || 0);
    downloads = Number(siteTotals.downloads || 0);
    prodClicks = Number(siteTotals.productClicks || 0);
    socialClicks = Number(socialTotals.clicks || 0);
    Object.entries(siteTotals.countries || {}).forEach(([k, v]) => { countries[k] = (countries[k] || 0) + Number(v.visitors || 0); });
  } else {
    siteDailyList.filter((d) => (d.date || d.id) >= cutoff).forEach((d) => {
      const k = d.date || d.id;
      visitors += Number(d.visitors || 0);
      downloads += Number(d.downloads || 0);
      prodClicks += Number(d.productClicks || 0);
      byDay[k] = (byDay[k] || 0) + Number(d.visitors || 0);
      Object.entries(d.countries || {}).forEach(([c, v]) => { countries[c] = (countries[c] || 0) + Number(v.visitors || 0); });
    });
    socialDailyList.filter((d) => (d.date || d.id) >= cutoff).forEach((d) => {
      socialClicks += Number(d.clicks || 0);
    });
  }

  const sortedC = Object.entries(countries).sort((a, b) => b[1] - a[1]);
  const topC = sortedC.length ? sortedC[0][0].replace(/_/g, " ") : "—";

  document.getElementById("kpiVisitors").textContent = formatNum(visitors);
  document.getElementById("kpiUsers").textContent = formatNum(allUsers.length);
  document.getElementById("kpiDownloads").textContent = formatNum(downloads);
  document.getElementById("kpiPosts").textContent = formatNum(allUploads.filter((u) => u.type === "Community").length);
  document.getElementById("kpiPngs").textContent = formatNum(allUploads.filter((u) => u.type === "PNG").length);
  document.getElementById("kpiMods").textContent = formatNum(allMods.length);
  document.getElementById("kpiProdClicks").textContent = formatNum(prodClicks);
  document.getElementById("kpiLinkClicks").textContent = formatNum(socialClicks);
  document.getElementById("kpiTopCountry").textContent = topC;

  document.getElementById("dashTrafficBig").textContent = formatNum(visitors);
  document.getElementById("dashCountryBig").textContent = topC;
  document.getElementById("dashAllClicksBig").textContent = formatNum(prodClicks + socialClicks);
  document.getElementById("dashAllClicksSub").textContent = `${formatNum(socialClicks)} bio · ${formatNum(prodClicks)} product`;

  const barsEl = document.getElementById("dashCountryBars");
  if (barsEl) {
    const top3 = sortedC.slice(0, 3);
    const maxV = Math.max(...top3.map(([, v]) => v), 1);
    barsEl.innerHTML = top3.length
      ? top3.map(([n, v]) => `<div class="bar-item"><div class="bar-top"><span>${escapeHtml(n.replace(/_/g, " "))}</span><span>${formatNum(v)}</span></div><div class="bar-track"><div class="bar-fill" style="width:${Math.round((v / maxV) * 100)}%"></div></div></div>`).join("")
      : `<span class="muted-xs">No data yet</span>`;
  }

  // Mini SVG chart
  const chartBox = document.getElementById("dashTrafficChart");
  if (chartBox) {
    const keys = Object.keys(byDay).sort().slice(-14);
    const vals = keys.length ? keys.map((k) => byDay[k]) : [0, 0];
    const maxY = Math.max(...vals, 5);
    const pts = vals.map((v, i) => `${Math.round(8 + (i / Math.max(vals.length - 1, 1)) * 304)},${Math.round(115 - (v / maxY) * 95)}`).join(" ");
    chartBox.innerHTML = `<svg viewBox="0 0 320 125" preserveAspectRatio="none"><polyline fill="none" stroke="#00c2ff" stroke-width="3" stroke-linecap="round" points="${pts}" /></svg>`;
    if (keys.length) {
      document.getElementById("chartDateStart").textContent = keys[0];
      document.getElementById("chartDateMid").textContent = keys[Math.floor(keys.length / 2)];
      document.getElementById("chartDateEnd").textContent = keys[keys.length - 1];
    }
  }
}

function renderListItems(containerId, items, subFn, colName) {
  const el = document.getElementById(containerId);
  if (!el) return;
  if (!items.length) { el.innerHTML = `<p class="muted-xs" style="text-align:center;padding:24px;">No items found.</p>`; return; }
  el.innerHTML = "";
  items.forEach((it) => {
    const row = document.createElement("div");
    row.className = "mgr-row";
    row.innerHTML = `
      <div class="mgr-thumb">${isSafeImgSrc(it.thumb) ? `<img src="${escapeHtml(it.thumb)}" alt="" />` : `<i data-lucide="image"></i>`}</div>
      <div class="mgr-meta"><strong>${escapeHtml(it.title || it.question || "Item")}</strong><span>${escapeHtml(subFn(it))}</span></div>
      <button type="button" class="mgr-del-btn" aria-label="Delete"><i data-lucide="trash-2"></i></button>
    `;
    row.querySelector(".mgr-del-btn").addEventListener("click", async () => {
      if (!window.confirm(`Delete "${it.title || it.question}"?`)) return;
      await deleteDoc(doc(db, colName, it.id));
      showToast("Deleted.");
    });
    el.appendChild(row);
  });
  refreshIcons();
}

document.getElementById("searchPngs")?.addEventListener("input", renderPngs);
document.getElementById("searchMods")?.addEventListener("input", renderMods);
document.getElementById("searchProducts")?.addEventListener("input", renderProducts);
document.getElementById("searchCommunity")?.addEventListener("input", renderCommunity);
document.getElementById("searchUsers")?.addEventListener("input", renderUsers);

function renderPngs() {
  const q = (document.getElementById("searchPngs")?.value || "").toLowerCase();
  renderListItems("pngsList", allUploads.filter((u) => u.type === "PNG" && (u.title || "").toLowerCase().includes(q)), (u) => `by ${u.author || "Admin"}`, "uploads");
}
function renderMods() {
  const q = (document.getElementById("searchMods")?.value || "").toLowerCase();
  renderListItems("modsList", allMods.filter((m) => (m.title || "").toLowerCase().includes(q)), (m) => `${m.edition || "Java"} · ${m.version || ""}`, "mods");
}
function renderProducts() {
  const q = (document.getElementById("searchProducts")?.value || "").toLowerCase();
  renderListItems("productsList", allProducts.filter((p) => (p.title || "").toLowerCase().includes(q)), (p) => `${p.price || ""} · ${p.clicks || 0} clicks`, "products");
}
function renderCommunity() {
  const q = (document.getElementById("searchCommunity")?.value || "").toLowerCase();
  renderListItems("communityList", allUploads.filter((u) => u.type === "Community" && (u.title || "").toLowerCase().includes(q)), (u) => `by ${u.author || "User"}`, "uploads");
}
function renderSocials() {
  document.getElementById("socialsTotalClicks").textContent = `${formatNum(allSocialLinks.reduce((a, l) => a + Number(l.clicks || 0), 0))} clicks`;
  renderListItems("socialsList", allSocialLinks, (l) => `${l.clicks || 0} clicks · ${l.url || ""}`, "social_links");
}
function renderUsers() {
  const el = document.getElementById("usersList");
  if (!el) return;
  const q = (document.getElementById("searchUsers")?.value || "").toLowerCase();
  const list = allUsers.filter((u) => `${u.displayName || ""} ${u.email || ""}`.toLowerCase().includes(q));
  el.innerHTML = "";
  list.forEach((u) => {
    const row = document.createElement("div");
    row.className = "mgr-row";
    row.innerHTML = `
      <div class="mgr-meta"><strong>${escapeHtml(u.displayName || u.username)}</strong><span>${escapeHtml(u.email || "")}</span></div>
      <button type="button" class="link-chip ${u.banned ? "" : "danger"}">${u.banned ? "Unban" : "Ban"}</button>
    `;
    row.querySelector("button").addEventListener("click", () => updateDoc(doc(db, "users", u.id), { banned: !u.banned }));
    el.appendChild(row);
  });
}
function renderFeatures() {
  const el = document.getElementById("appFeaturesList");
  if (!el) return;
  el.innerHTML = USER_FEATURES_META.map((f) => `
    <div class="toggle-line">
      <div><strong>${escapeHtml(f.label)}</strong><span>${escapeHtml(f.desc)}</span></div>
      <label class="switch"><input type="checkbox" class="af-cb" data-k="${escapeHtml(f.key)}" ${featuresControl.enabled[f.key] !== false ? "checked" : ""} /><span class="slider"></span></label>
    </div>
  `).join("");
}
function renderLogs() {
  const dashEl = document.getElementById("dashActivityList");
  const fullEl = document.getElementById("logsFullList");
  const html = allLogs.length
    ? allLogs.slice(0, 6).map((l) => `<div class="activity-row"><strong>${escapeHtml(l.action)} — ${escapeHtml(l.details || "")}</strong><span>${formatRelative(l.createdAt)}</span></div>`).join("")
    : `<p class="muted-xs">No recent activity yet.</p>`;
  if (dashEl) dashEl.innerHTML = html;
  if (fullEl) fullEl.innerHTML = allLogs.length ? allLogs.map((l) => `<div class="activity-row"><strong>${escapeHtml(l.action)} — ${escapeHtml(l.details || "")}</strong><span>${formatRelative(l.createdAt)}</span></div>`).join("") : `<p class="muted-xs">No logs.</p>`;
}

document.getElementById("appCustomizeForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  await setDoc(doc(db, "site_config", "customize"), {
    accentColor: document.getElementById("custAccent").value,
    prodPriceColor: document.getElementById("custPriceColor").value,
    tabTitle: document.getElementById("custTabTitle").value.trim() || "MinecraftHangout",
    homeHeroHighlight: document.getElementById("custHomeTitle").value.trim() || "MinecraftHangout!"
  }, { merge: true });
  showToast("Live website updated!");
});

document.getElementById("appFeaturesForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const enabled = {};
  document.querySelectorAll(".af-cb").forEach((cb) => { enabled[cb.dataset.k] = cb.checked; });
  await setDoc(doc(db, "site_config", "features_control"), { enabled }, { merge: true });
  showToast("20 feature controls updated!");
});

document.getElementById("appSiteControlForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  await setDoc(doc(db, "site_config", "main"), {
    bannerEnabled: document.getElementById("scBannerEnabled").checked,
    bannerText: document.getElementById("scBannerText").value.trim(),
    maintenanceMode: document.getElementById("scMaintEnabled").checked,
    maintenanceMsg: document.getElementById("scMaintMsg").value.trim()
  }, { merge: true });
  showToast("Site controls saved!");
});

document.getElementById("clearLogsBtn")?.addEventListener("click", async () => {
  if (!window.confirm("Clear all logs?")) return;
  for (const l of allLogs) await deleteDoc(doc(db, "admin_logs", l.id));
  showToast("Logs cleared.");
});

function downloadJson(name, obj) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(obj, null, 2)], { type: "application/json" }));
  a.download = name;
  a.click();
}
document.getElementById("btnExportMain")?.addEventListener("click", () => downloadJson("mh-main-backup.json", { mods: allMods, uploads: allUploads, products: allProducts, social_links: allSocialLinks }));
document.getElementById("btnExportUsers")?.addEventListener("click", () => downloadJson("mh-users-backup.json", { users: allUsers }));

/* ==========================================================================
   9. IN-APP SPLASH LOGO & LOGIN BACKGROUND CHANGER (Firebase + Local Cache)
   ========================================================================== */
function applyAppBranding(data = {}) {
  const logoImg = document.querySelector(".splash-logo");
  const loginBg = document.getElementById("loginBgPhoto");
  if (logoImg) {
    logoImg.src = isSafeImgSrc(data.splashLogo) ? data.splashLogo : "images.jpeg";
  }
  if (loginBg) {
    if (isSafeImgSrc(data.loginBg)) {
      loginBg.style.backgroundImage = `url("${data.loginBg}")`;
      loginBg.style.backgroundSize = "cover";
      loginBg.style.backgroundPosition = "center";
    } else {
      loginBg.style.backgroundImage = "";
    }
  }
}

// Load cached branding immediately on app open (works before Firebase finishes)
try {
  const cachedBranding = JSON.parse(localStorage.getItem("mh_app_branding") || "{}");
  applyAppBranding(cachedBranding);
} catch {}

// Sync live from Firebase Firestore
onSnapshot(doc(db, "site_config", "app_branding"), (s) => {
  const data = s.exists() ? s.data() : {};
  applyAppBranding(data);
  try { localStorage.setItem("mh_app_branding", JSON.stringify(data)); } catch {}
});

function pickAndSaveBrandingImage(inputEl, fieldKey, label) {
  inputEl?.addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > 700 * 1024) {
      e.target.value = "";
      return showToast("Image 700KB se chhoti honi chahiye.");
    }
    const reader = new FileReader();
    reader.onload = async (ev) => {
      const dataUrl = ev.target.result;
      try {
        await setDoc(doc(db, "site_config", "app_branding"), { [fieldKey]: dataUrl }, { merge: true });
        showToast(`${label} updated!`);
      } catch (err) {
        showToast(err.message || "Update failed.");
      }
      e.target.value = "";
    };
    reader.readAsDataURL(file);
  });
}

document.getElementById("setOpenSplashLogoBtn")?.addEventListener("click", () => {
  document.getElementById("splashLogoFile")?.click();
});
document.getElementById("setOpenLoginBgBtn")?.addEventListener("click", () => {
  document.getElementById("loginBgFile")?.click();
});

pickAndSaveBrandingImage(document.getElementById("splashLogoFile"), "splashLogo", "Splash Logo");
pickAndSaveBrandingImage(document.getElementById("loginBgFile"), "loginBg", "Login Background");

document.getElementById("resetAppBrandingBtn")?.addEventListener("click", async () => {
  if (!window.confirm("Default logo aur login background wapas laayein?")) return;
  await setDoc(doc(db, "site_config", "app_branding"), { splashLogo: "", loginBg: "" }, { merge: true });
  localStorage.removeItem("mh_app_branding");
  applyAppBranding({});
  showToast("Reset to defaults!");
});