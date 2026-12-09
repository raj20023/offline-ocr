const DEFAULT_GITHUB_REPO = "raj20023/offline-ocr";

function detectGithubRepo() {
  const host = window.location.hostname.toLowerCase();
  const parts = window.location.pathname.split("/").filter(Boolean);
  if (host.endsWith(".github.io") && parts.length >= 1) {
    const owner = host.replace(/\.github\.io$/, "");
    const repo = parts[0];
    if (owner && repo && !repo.endsWith(".html")) {
      return `${owner}/${repo}`;
    }
  }
  return DEFAULT_GITHUB_REPO;
}

const GITHUB_REPO = detectGithubRepo();
const RELEASES_BASE = `https://github.com/${GITHUB_REPO}/releases`;
const LATEST_EXE_FALLBACK = `${RELEASES_BASE}/latest/download/LedgerLens-Setup.exe`;

function formatBytes(bytes) {
  if (!bytes || bytes <= 0) return "";
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function wireStaticLinks() {
  document.querySelectorAll("[data-repo-link='issues']").forEach((el) => {
    el.setAttribute("href", `https://github.com/${GITHUB_REPO}/issues`);
  });
  document.querySelectorAll("[data-repo-link='repo']").forEach((el) => {
    el.setAttribute("href", `https://github.com/${GITHUB_REPO}`);
  });
  document.querySelectorAll("[data-repo-link='releases']").forEach((el) => {
    el.setAttribute("href", RELEASES_BASE);
  });
  document.querySelectorAll("[data-download='exe']").forEach((el) => {
    el.setAttribute("href", LATEST_EXE_FALLBACK);
  });
}

async function hydrateLatestRelease() {
  const versionEl = document.getElementById("release-version");
  const sizeEl = document.getElementById("release-size");
  const dateEl = document.getElementById("release-date");
  const downloadsEl = document.getElementById("stat-downloads");
  try {
    const res = await fetch(`https://api.github.com/repos/${GITHUB_REPO}/releases`, {
      headers: { Accept: "application/vnd.github+json" },
    });
    if (!res.ok) return;
    const releases = await res.json();
    if (!Array.isArray(releases) || releases.length === 0) return;

    // Sum live download counts across installer/archive assets only (ignore checksum .txt files).
    const totalDownloads = releases.reduce((total, rel) => {
      const assets = Array.isArray(rel.assets) ? rel.assets : [];
      return (
        total +
        assets
          .filter((a) => /\.(exe|msi|zip)$/i.test(a.name || ""))
          .reduce((sum, a) => sum + (Number(a.download_count) || 0), 0)
      );
    }, 0);
    if (downloadsEl) {
      downloadsEl.textContent = totalDownloads.toLocaleString();
    }

    const latest = releases.find((r) => !r.draft && !r.prerelease) || releases[0];
    if (!latest) return;
    if (latest.tag_name && versionEl) versionEl.textContent = latest.tag_name;
    if (latest.published_at && dateEl) {
      dateEl.textContent = `${latest.tag_name || ""} (${new Date(latest.published_at).toLocaleDateString()})`.trim();
    }
    const assets = Array.isArray(latest.assets) ? latest.assets : [];
    const exeAsset = assets.find((a) => /\.exe$/i.test(a.name));
    if (exeAsset) {
      document.querySelectorAll("[data-download='exe']").forEach((el) => {
        el.setAttribute("href", exeAsset.browser_download_url);
      });
      if (sizeEl) sizeEl.textContent = `${formatBytes(exeAsset.size)} Installer`;
    }
  } catch {
    // Keep static GitHub releases/latest fallback links.
  }
}

async function hydrateReleasesList() {
  const container = document.getElementById("releases-list");
  if (!container) return;
  try {
    const res = await fetch(`https://api.github.com/repos/${GITHUB_REPO}/releases`, {
      headers: { Accept: "application/vnd.github+json" },
    });
    if (!res.ok) throw new Error(`GitHub API ${res.status}`);
    const releases = await res.json();
    if (!Array.isArray(releases) || releases.length === 0) {
      container.innerHTML = `<div class="release-card"><p>No releases published yet.</p></div>`;
      return;
    }
    container.innerHTML = releases
      .map((rel) => {
        const dt = rel.published_at ? new Date(rel.published_at).toLocaleDateString() : "Draft";
        const assetsHtml = (rel.assets || [])
          .filter((a) => /\.exe$/i.test(a.name) || /sha256/i.test(a.name))
          .map(
            (a) =>
              `<a class="btn-download" style="padding:8px 14px;font-size:.82rem;" href="${a.browser_download_url}" download>${a.name} (${formatBytes(a.size)})</a>`,
          )
          .join(" ");
        return `
          <div class="release-card">
            <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:8px;">
              <strong>${rel.name || rel.tag_name}</strong>
              <span style="font-family:var(--mono);font-size:.75rem;color:var(--ink-faint);">${rel.tag_name} &middot; ${dt}</span>
            </div>
            <p style="font-size:.86rem;color:var(--ink-soft);white-space:pre-line;margin-bottom:14px;">${rel.body || ""}</p>
            <div style="display:flex;flex-wrap:wrap;gap:10px;">${assetsHtml}</div>
          </div>`;
      })
      .join("");
  } catch {
    container.innerHTML = `<div class="release-card"><p>Open <a href="${RELEASES_BASE}" style="text-decoration:underline;">GitHub Releases</a> to view downloads.</p></div>`;
  }
}

document.addEventListener("DOMContentLoaded", () => {
  wireStaticLinks();
  void hydrateLatestRelease();
  void hydrateReleasesList();

  document.querySelectorAll(".tab-btn").forEach((tabBtn) => {
    tabBtn.addEventListener("click", () => {
      const target = tabBtn.getAttribute("data-pane");
      document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
      document.querySelectorAll(".pane").forEach((p) => p.classList.remove("active"));
      tabBtn.classList.add("active");
      const pane = document.getElementById(target);
      if (pane) pane.classList.add("active");
    });
  });

  document.querySelectorAll(".faq-q").forEach((qBtn) => {
    qBtn.addEventListener("click", () => {
      const item = qBtn.closest(".faq-item");
      if (item) item.classList.toggle("open");
    });
  });

  // Walkthrough clip switcher
  const mainVideo = document.getElementById("main-demo-video");
  const videoCaption = document.getElementById("video-caption");
  document.querySelectorAll(".clip-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const src = btn.getAttribute("data-video");
      const poster = btn.getAttribute("data-poster");
      const cap = btn.getAttribute("data-caption");
      document.querySelectorAll(".clip-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      if (mainVideo && src) {
        mainVideo.pause();
        mainVideo.src = src;
        if (poster) mainVideo.poster = poster;
        mainVideo.load();
        void mainVideo.play().catch(() => {});
      }
      if (videoCaption && cap) videoCaption.innerHTML = cap;
    });
  });

  // Screenshot Lightbox
  const lightbox = document.getElementById("img-lightbox");
  const lbImg = document.getElementById("lightbox-img");
  const lbTitle = document.getElementById("lightbox-title");
  const lbClose = document.getElementById("lightbox-close");
  const closeLb = () => {
    if (lightbox) lightbox.classList.remove("open");
  };
  document.querySelectorAll("[data-lightbox]").forEach((card) => {
    card.addEventListener("click", () => {
      const src = card.getAttribute("data-lightbox");
      const title = card.getAttribute("data-title") || "";
      if (lightbox && lbImg && src) {
        lbImg.src = src;
        lbImg.alt = title;
        if (lbTitle) lbTitle.innerHTML = title;
        lightbox.classList.add("open");
      }
    });
  });
  if (lbClose) lbClose.addEventListener("click", closeLb);
  if (lightbox) {
    lightbox.addEventListener("click", (e) => {
      if (e.target === lightbox) closeLb();
    });
  }
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeLb();
  });
});
