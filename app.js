// Default GitHub repository slug used when hosted locally or on a custom domain.
// When hosted on https://<user>.github.io/<repo>/, the script detects <user>/<repo> automatically.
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
const LATEST_ZIP_FALLBACK = `${RELEASES_BASE}/latest/download/LedgerLens-Windows-Portable.zip`;

function formatBytes(bytes) {
  if (!bytes || bytes <= 0) return "";
  const mb = bytes / (1024 * 1024);
  return `${mb.toFixed(1)} MB`;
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
  document.querySelectorAll("[data-download='zip']").forEach((el) => {
    el.setAttribute("href", LATEST_ZIP_FALLBACK);
  });
}

async function hydrateLatestRelease() {
  const versionEl = document.getElementById("release-version");
  const sizeEl = document.getElementById("release-size");
  const dateEl = document.getElementById("release-date");
  try {
    const res = await fetch(`https://api.github.com/repos/${GITHUB_REPO}/releases/latest`, {
      headers: { Accept: "application/vnd.github+json" },
    });
    if (!res.ok) return;
    const rel = await res.json();
    if (rel.tag_name && versionEl) versionEl.textContent = rel.tag_name;
    if (rel.published_at && dateEl) {
      dateEl.textContent = new Date(rel.published_at).toLocaleDateString();
    }
    const assets = Array.isArray(rel.assets) ? rel.assets : [];
    const exeAsset = assets.find((a) => /\.exe$/i.test(a.name));
    const zipAsset = assets.find((a) => /portable.*\.zip$/i.test(a.name) || /\.zip$/i.test(a.name));
    if (exeAsset) {
      document.querySelectorAll("[data-download='exe']").forEach((el) => {
        el.setAttribute("href", exeAsset.browser_download_url);
      });
      if (sizeEl) sizeEl.textContent = formatBytes(exeAsset.size) || sizeEl.textContent;
    }
    if (zipAsset) {
      document.querySelectorAll("[data-download='zip']").forEach((el) => {
        el.setAttribute("href", zipAsset.browser_download_url);
      });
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
      container.innerHTML = `
        <div class="card">
          <h3>No GitHub Releases published yet</h3>
          <p>Go to <a href="${RELEASES_BASE}/new" style="text-decoration:underline;">Releases &rarr; Draft a new release</a> and upload <strong>LedgerLens-Setup.exe</strong> to publish your download here.</p>
        </div>`;
      return;
    }
    container.innerHTML = releases
      .map((rel) => {
        const dt = rel.published_at ? new Date(rel.published_at).toLocaleDateString() : "Draft";
        const assetsHtml = (rel.assets || [])
          .map(
            (a) =>
              `<a class="btn btn-outline" style="padding:8px 16px;font-size:.82rem;" href="${a.browser_download_url}" download>${a.name} (${formatBytes(a.size)})</a>`,
          )
          .join(" ");
        return `
          <div class="card" style="margin-bottom:18px;">
            <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:10px;margin-bottom:10px;">
              <h3>${rel.name || rel.tag_name}</h3>
              <span class="meta-chip">${rel.tag_name} · ${dt}</span>
            </div>
            <p style="white-space:pre-line;margin-bottom:14px;">${rel.body || "Offline Windows build of LedgerLens."}</p>
            <div style="display:flex;flex-wrap:wrap;gap:10px;">${assetsHtml}</div>
          </div>`;
      })
      .join("");
  } catch {
    container.innerHTML = `
      <div class="card">
        <h3>View Releases on GitHub</h3>
        <p>Live release metadata could not be fetched. Open <a href="${RELEASES_BASE}" style="text-decoration:underline;">GitHub Releases</a> directly to download the installer.</p>
      </div>`;
  }
}

document.addEventListener("DOMContentLoaded", () => {
  wireStaticLinks();
  void hydrateLatestRelease();
  void hydrateReleasesList();

  // Dismissible notices
  document.querySelectorAll("[data-dismiss]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = document.getElementById(btn.getAttribute("data-dismiss"));
      if (target) target.style.display = "none";
    });
  });

  // Mobile nav toggle
  const menuBtn = document.getElementById("mobile-menu-btn");
  const navLinks = document.getElementById("nav-links");
  if (menuBtn && navLinks) {
    menuBtn.addEventListener("click", () => navLinks.classList.toggle("open"));
  }

  // Interactive preview tabs
  document.querySelectorAll(".preview-tab").forEach((tabBtn) => {
    tabBtn.addEventListener("click", () => {
      const target = tabBtn.getAttribute("data-pane");
      document.querySelectorAll(".preview-tab").forEach((b) => b.classList.remove("active"));
      document.querySelectorAll(".preview-pane").forEach((p) => p.classList.remove("active"));
      tabBtn.classList.add("active");
      const pane = document.getElementById(target);
      if (pane) pane.classList.add("active");
    });
  });

  // FAQ accordion
  document.querySelectorAll(".faq-q").forEach((qBtn) => {
    qBtn.addEventListener("click", () => {
      const item = qBtn.closest(".faq-item");
      if (item) item.classList.toggle("open");
    });
  });
});
