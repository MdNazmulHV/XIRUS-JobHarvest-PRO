/**
 * XIRUS-JobHarvest-PRO - Cyberpunk Shadow-DOM HUD Overlay Controller
 * Architecture: Isolated DOM Tree, Kinetic Drag Engine, AST Gap Integration & Synthesizer UI
 */

class XirusHUDOverlay {
  constructor() {
    this.hostElement = null;
    this.shadowRoot = null;
    this.isVisible = true;
    this.isMinimized = false;

    // Component Instances
    this.gapAnalyzer = new (window.XirusGapAnalyzer || Object)();
    this.outreachEngine = new (window.XirusOutreachEngine || Object)();

    // Local State
    this.activeTab = "harvest";
    this.parsedCV = null;
    this.activeTone = "direct";
    this.selectedJobIndex = 0;

    this.init();
  }

  init() {
    if (document.getElementById("xirus-hud-host")) {
      return;
    }

    this.hostElement = document.createElement("div");
    this.hostElement.id = "xirus-hud-host";
    document.documentElement.appendChild(this.hostElement);

    this.shadowRoot = this.hostElement.attachShadow({ mode: "open" });
    this.render();
    this.attachEventListeners();
    this.setupMessageListener();

    console.info("[XIRUS-PRO] Cyberpunk Shadow-DOM HUD successfully mounted.");
  }

  render() {
    const styleEl = document.createElement("style");
    styleEl.textContent = (window.XirusHUDStyles ? window.XirusHUDStyles.getCSS() : "");

    const hudRoot = document.createElement("div");
    hudRoot.className = "xirus-hud-root";
    hudRoot.id = "xirus-root";

    hudRoot.innerHTML = `
      <div class="xirus-titlebar" id="xirus-drag-handle">
        <div class="xirus-brand">
          <div class="xirus-brand-icon"></div>
          <span class="xirus-brand-title">XIRUS // HARVEST PRO</span>
          <span class="xirus-badge cyan" id="xirus-platform-tag">SEARCH MODE</span>
        </div>
        <div class="xirus-window-controls">
          <button class="xirus-btn-ctrl" id="xirus-btn-min" title="Minimize">_</button>
          <button class="xirus-btn-ctrl close" id="xirus-btn-close" title="Close HUD">✕</button>
        </div>
      </div>

      <div class="xirus-tabs">
        <div class="xirus-tab active" data-tab="harvest">01 // HARVEST</div>
        <div class="xirus-tab" data-tab="matcher">02 // CV MATCHER</div>
        <div class="xirus-tab" data-tab="outreach">03 // SYNTHESIZER</div>
        <div class="xirus-tab" data-tab="export">04 // EXPORT</div>
      </div>

      <div class="xirus-body" id="xirus-body-container">
        <!-- TAB 1: HARVEST PANEL -->
        <div class="xirus-panel active" id="panel-harvest">
          <div class="xirus-card">
            <div class="xirus-card-header">
              <span>Kinetic Harvester</span>
              <span class="xirus-badge cyan" id="harvest-status-badge">READY</span>
            </div>
            <div class="xirus-row">
              <span>Target Harvest Count:</span>
              <input type="number" id="harvest-limit-input" class="xirus-input" style="width: 80px;" value="25" min="1" max="100">
            </div>
            <div class="xirus-progress-container">
              <div class="xirus-progress-bar" id="harvest-progress-bar"></div>
            </div>
            <div class="xirus-row">
              <span id="harvest-counter-label">0 Captured / 0 Target</span>
              <span id="harvest-last-title" style="color: #888; max-width: 200px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">Idle</span>
            </div>
            <div class="xirus-row" style="margin-top: 4px;">
              <button class="xirus-btn" id="btn-start-harvest" style="flex: 1;">⚡ START HARVEST</button>
              <button class="xirus-btn secondary" id="btn-stop-harvest" style="width: 100px;">HALT</button>
            </div>
          </div>

          <div class="xirus-card">
            <div class="xirus-card-header">Active Platform Context</div>
            <div class="xirus-row">
              <span style="color: #888;">Detected Environment:</span>
              <span id="detected-platform-name" style="color: #00F2FE; font-weight: 700;">Scanning...</span>
            </div>
          </div>
        </div>

        <!-- TAB 2: CV MATCHER PANEL -->
        <div class="xirus-panel" id="panel-matcher">
          <div class="xirus-card">
            <div class="xirus-card-header">
              <span>Neural CV AST Ingestion</span>
              <span class="xirus-badge green" id="cv-status-badge">NO CV LOADED</span>
            </div>
            <div class="xirus-dropzone" id="cv-dropzone">
              <p style="color: #00F2FE; font-weight: 700; margin-bottom: 4px;">DROP cv.md HERE</p>
              <p style="color: #666; font-size: 10px;">or click to browse local Markdown resume</p>
              <input type="file" id="cv-file-input" accept=".md,.txt" style="display: none;">
            </div>
          </div>

          <div class="xirus-card" id="match-results-card" style="display: none;">
            <div class="xirus-card-header">
              <span>ATS Fit Analysis</span>
              <span class="xirus-badge cyan" id="ats-fit-badge">0% MATCH</span>
            </div>
            <div class="xirus-row">
              <span>Candidate: <b id="cv-candidate-name" style="color: #FFF;">Applicant</b></span>
              <span>Matched: <b id="cv-skills-matched-count" style="color: #00F2FE;">0</b></span>
            </div>
            <div style="font-size: 10px; color: #888; margin-top: 4px;">Matched Skills:</div>
            <div class="xirus-tag-container" id="matched-skills-tags"></div>
            <div style="font-size: 10px; color: #888; margin-top: 4px;">Missing Requirements:</div>
            <div class="xirus-tag-container" id="missing-skills-tags"></div>
          </div>
        </div>

        <!-- TAB 3: OUTREACH SYNTHESIZER -->
        <div class="xirus-panel" id="panel-outreach">
          <div class="xirus-card">
            <div class="xirus-card-header">Synthesis Parameters</div>
            <div class="xirus-row">
              <span>Target Job:</span>
              <select class="xirus-select" id="outreach-job-select" style="flex: 1; max-width: 280px;"></select>
            </div>
            <div class="xirus-row">
              <span>Outreach Tone:</span>
              <select class="xirus-select" id="outreach-tone-select" style="width: 160px;">
                <option value="direct">Direct & Impactful</option>
                <option value="technical">Technical & Precise</option>
                <option value="casual">Casual & Networking</option>
              </select>
            </div>
            <button class="xirus-btn" id="btn-synthesize-outreach" style="margin-top: 6px;">🔮 SYNTHESIZE ALL OUTREACH</button>
          </div>

          <div class="xirus-card">
            <div class="xirus-card-header">
              <span>Cold Email Pitch</span>
              <button class="xirus-btn secondary" id="btn-copy-email" style="padding: 2px 6px; font-size: 9px;">COPY EMAIL</button>
            </div>
            <div class="xirus-output-box" id="output-email-box">Click Synthesize to generate cold email pitch...</div>
          </div>

          <div class="xirus-card">
            <div class="xirus-card-header">
              <span>LinkedIn InMail Note</span>
              <button class="xirus-btn secondary" id="btn-copy-inmail" style="padding: 2px 6px; font-size: 9px;">COPY NOTE</button>
            </div>
            <div class="xirus-output-box" id="output-inmail-box" style="max-height: 80px;">Click Synthesize to generate InMail note...</div>
          </div>
        </div>

        <!-- TAB 4: EXPORT PANEL -->
        <div class="xirus-panel" id="panel-export">
          <div class="xirus-card">
            <div class="xirus-card-header">Data Pipeline & Export</div>
            <div class="xirus-row">
              <span>Captured Records:</span>
              <span class="xirus-stat-number" id="export-records-count">0</span>
            </div>
            <div class="xirus-row" style="margin-top: 6px;">
              <button class="xirus-btn" id="btn-export-csv" style="flex: 1;">📥 EXPORT RFC-4180 CSV</button>
              <button class="xirus-btn secondary" id="btn-clear-memory" style="width: 120px;">CLEAR DATA</button>
            </div>
          </div>
        </div>
      </div>
    `;

    this.shadowRoot.innerHTML = "";
    this.shadowRoot.appendChild(styleEl);
    this.shadowRoot.appendChild(hudRoot);
  }

  attachEventListeners() {
    const root = this.shadowRoot.getElementById("xirus-root");

    this.shadowRoot.getElementById("xirus-btn-close").addEventListener("click", () => this.toggleVisibility());
    this.shadowRoot.getElementById("xirus-btn-min").addEventListener("click", () => this.toggleMinimize());

    const dragHandle = this.shadowRoot.getElementById("xirus-drag-handle");
    let isDragging = false;
    let startX = 0, startY = 0;
    let initialRight = 24, initialBottom = 24;

    dragHandle.addEventListener("mousedown", (e) => {
      isDragging = true;
      startX = e.clientX;
      startY = e.clientY;
      const rect = root.getBoundingClientRect();
      initialRight = window.innerWidth - rect.right;
      initialBottom = window.innerHeight - rect.bottom;
      e.preventDefault();
    });

    window.addEventListener("mousemove", (e) => {
      if (!isDragging) return;
      const deltaX = e.clientX - startX;
      const deltaY = e.clientY - startY;

      const newRight = Math.max(10, Math.min(window.innerWidth - 300, initialRight - deltaX));
      const newBottom = Math.max(10, Math.min(window.innerHeight - 100, initialBottom - deltaY));

      root.style.right = `${newRight}px`;
      root.style.bottom = `${newBottom}px`;
    });

    window.addEventListener("mouseup", () => {
      isDragging = false;
    });

    this.shadowRoot.querySelectorAll(".xirus-tab").forEach(tabEl => {
      tabEl.addEventListener("click", () => {
        const targetTab = tabEl.getAttribute("data-tab");
        this.switchTab(targetTab);
      });
    });

    const startBtn = this.shadowRoot.getElementById("btn-start-harvest");
    const stopBtn = this.shadowRoot.getElementById("btn-stop-harvest");
    const limitInput = this.shadowRoot.getElementById("harvest-limit-input");

    startBtn.addEventListener("click", async () => {
      if (!window.xirusScraper) return;
      const maxLimit = parseInt(limitInput.value, 10) || 25;
      
      this.updateHarvestStatus("HARVESTING", "magenta");
      startBtn.classList.add("disabled");

      try {
        await window.xirusScraper.startHarvest({
          maxJobs: maxLimit,
          onJobCaptured: (job, count, total) => {
            this.updateHarvestProgress(count, total, job.title);
            this.refreshJobListDropdown();
          },
          onProgress: (count, total) => {
            this.updateHarvestProgress(count, total);
          }
        });
        this.updateHarvestStatus("COMPLETED", "green");
      } catch (err) {
        console.error("[XIRUS-PRO] Harvest error:", err);
        this.updateHarvestStatus("ERROR", "magenta");
      } finally {
        startBtn.classList.remove("disabled");
      }
    });

    stopBtn.addEventListener("click", () => {
      if (window.xirusScraper) {
        window.xirusScraper.stopHarvest();
        this.updateHarvestStatus("HALTED", "cyan");
        startBtn.classList.remove("disabled");
      }
    });

    const dropzone = this.shadowRoot.getElementById("cv-dropzone");
    const fileInput = this.shadowRoot.getElementById("cv-file-input");

    dropzone.addEventListener("click", () => fileInput.click());
    fileInput.addEventListener("change", (e) => {
      if (e.target.files && e.target.files[0]) {
        this.handleCVFile(e.target.files[0]);
      }
    });

    dropzone.addEventListener("dragover", (e) => {
      e.preventDefault();
      dropzone.classList.add("dragover");
    });

    dropzone.addEventListener("dragleave", () => {
      dropzone.classList.remove("dragover");
    });

    dropzone.addEventListener("drop", (e) => {
      e.preventDefault();
      dropzone.classList.remove("dragover");
      if (e.dataTransfer.files && e.dataTransfer.files[0]) {
        this.handleCVFile(e.dataTransfer.files[0]);
      }
    });

    this.shadowRoot.getElementById("btn-synthesize-outreach").addEventListener("click", () => {
      this.synthesizeOutreach();
    });

    this.shadowRoot.getElementById("btn-copy-email").addEventListener("click", () => {
      const text = this.shadowRoot.getElementById("output-email-box").innerText;
      navigator.clipboard.writeText(text);
      this.flashButton("btn-copy-email", "COPIED!");
    });

    this.shadowRoot.getElementById("btn-copy-inmail").addEventListener("click", () => {
      const text = this.shadowRoot.getElementById("output-inmail-box").innerText;
      navigator.clipboard.writeText(text);
      this.flashButton("btn-copy-inmail", "COPIED!");
    });

    this.shadowRoot.getElementById("btn-export-csv").addEventListener("click", async () => {
      if (window.xirusScraper) {
        try {
          await window.xirusScraper.exportToCSV();
          this.flashButton("btn-export-csv", "DOWNLOADED!");
        } catch (err) {
          alert(`Export failed: ${err.message}`);
        }
      }
    });

    this.shadowRoot.getElementById("btn-clear-memory").addEventListener("click", () => {
      if (window.xirusScraper) {
        window.xirusScraper.clearJobs();
        this.updateHarvestProgress(0, 0, "Idle");
        this.refreshJobListDropdown();
        this.shadowRoot.getElementById("export-records-count").innerText = "0";
      }
    });

    const platformLabel = this.shadowRoot.getElementById("detected-platform-name");
    const platformTag = this.shadowRoot.getElementById("xirus-platform-tag");
    const activePlatform = window.xirusScraper?.activeAdapter?.name || "Active Web Page";
    platformLabel.innerText = activePlatform;
    platformTag.innerText = activePlatform.toUpperCase();
  }

  setupMessageListener() {
    chrome.runtime.onMessage.addListener((message) => {
      if (message && message.type === "XIRUS_TOGGLE_HUD") {
        this.toggleVisibility();
      }
    });
  }

  toggleVisibility() {
    this.isVisible = !this.isVisible;
    const root = this.shadowRoot.getElementById("xirus-root");
    if (root) {
      root.style.display = this.isVisible ? "flex" : "none";
    }
  }

  toggleMinimize() {
    this.isMinimized = !this.isMinimized;
    const body = this.shadowRoot.getElementById("xirus-body-container");
    const tabs = this.shadowRoot.querySelector(".xirus-tabs");
    if (body && tabs) {
      body.style.display = this.isMinimized ? "none" : "flex";
      tabs.style.display = this.isMinimized ? "none" : "flex";
    }
  }

  switchTab(tabKey) {
    this.activeTab = tabKey;
    this.shadowRoot.querySelectorAll(".xirus-tab").forEach(t => {
      t.classList.toggle("active", t.getAttribute("data-tab") === tabKey);
    });

    this.shadowRoot.querySelectorAll(".xirus-panel").forEach(p => {
      p.classList.toggle("active", p.id === `panel-${tabKey}`);
    });
  }

  updateHarvestStatus(text, badgeClass = "cyan") {
    const badge = this.shadowRoot.getElementById("harvest-status-badge");
    if (badge) {
      badge.innerText = text;
      badge.className = `xirus-badge ${badgeClass}`;
    }
  }

  updateHarvestProgress(current, total, lastTitle = "") {
    const bar = this.shadowRoot.getElementById("harvest-progress-bar");
    const counter = this.shadowRoot.getElementById("harvest-counter-label");
    const titleLabel = this.shadowRoot.getElementById("harvest-last-title");
    const exportCount = this.shadowRoot.getElementById("export-records-count");

    const percent = total > 0 ? Math.min(100, Math.round((current / total) * 100)) : 0;
    if (bar) bar.style.width = `${percent}%`;
    if (counter) counter.innerText = `${current} Captured / ${total} Target`;
    if (titleLabel && lastTitle) titleLabel.innerText = lastTitle;
    if (exportCount) exportCount.innerText = String(current);
  }

  handleCVFile(file) {
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target.result;
      this.parsedCV = this.gapAnalyzer.parseMarkdownCV(text);

      const statusBadge = this.shadowRoot.getElementById("cv-status-badge");
      statusBadge.innerText = "CV LOADED (AST READY)";
      statusBadge.className = "xirus-badge cyan";

      const candidateName = this.shadowRoot.getElementById("cv-candidate-name");
      candidateName.innerText = this.parsedCV.name || "Candidate";

      this.runGapMatching();
    };
    reader.readAsText(file);
  }

  runGapMatching() {
    if (!this.parsedCV) return;

    const jobs = window.xirusScraper ? window.xirusScraper.getJobs() : [];
    const targetJob = jobs[this.selectedJobIndex] || {
      title: document.title,
      full_description: document.body.innerText,
      skills: ["JavaScript", "React", "TypeScript", "Node.js"]
    };

    const gapReport = this.gapAnalyzer.analyzeFit(this.parsedCV, targetJob);

    const matchCard = this.shadowRoot.getElementById("match-results-card");
    const fitBadge = this.shadowRoot.getElementById("ats-fit-badge");
    const matchedCount = this.shadowRoot.getElementById("cv-skills-matched-count");
    const matchedTags = this.shadowRoot.getElementById("matched-skills-tags");
    const missingTags = this.shadowRoot.getElementById("missing-skills-tags");

    matchCard.style.display = "flex";
    fitBadge.innerText = `${gapReport.atsScore}% - ${gapReport.fitCategory}`;
    fitBadge.className = `xirus-badge ${gapReport.atsScore >= 75 ? "green" : gapReport.atsScore >= 50 ? "cyan" : "magenta"}`;
    matchedCount.innerText = `${gapReport.matchedSkills.length} / ${gapReport.totalJobSkillsCount}`;

    matchedTags.innerHTML = gapReport.matchedSkills.map(s => `<span class="xirus-tag match">${s}</span>`).join("") || "<span style=\"color:#666;\">None detected</span>";
    missingTags.innerHTML = gapReport.missingSkills.map(s => `<span class="xirus-tag miss">${s}</span>`).join("") || "<span style=\"color:#666;\">None (Complete match)</span>";
  }

  refreshJobListDropdown() {
    const select = this.shadowRoot.getElementById("outreach-job-select");
    const jobs = window.xirusScraper ? window.xirusScraper.getJobs() : [];
    if (!select) return;

    select.innerHTML = "";
    if (jobs.length === 0) {
      select.innerHTML = "<option value=\"0\">No jobs harvested yet</option>";
      return;
    }

    jobs.forEach((job, idx) => {
      const opt = document.createElement("option");
      opt.value = idx;
      opt.text = `${job.title} - ${job.company}`;
      select.appendChild(opt);
    });

    select.addEventListener("change", (e) => {
      this.selectedJobIndex = parseInt(e.target.value, 10) || 0;
      this.runGapMatching();
    });
  }

  synthesizeOutreach() {
    const jobs = window.xirusScraper ? window.xirusScraper.getJobs() : [];
    const targetJob = jobs[this.selectedJobIndex] || {
      title: "Senior Full Stack Engineer",
      company: "Tech Vanguard",
      skills: ["React", "TypeScript", "Node.js", "AWS"]
    };

    const toneSelect = this.shadowRoot.getElementById("outreach-tone-select");
    const selectedTone = toneSelect ? toneSelect.value : "direct";

    const gapReport = this.gapAnalyzer.analyzeFit(this.parsedCV || { skills: ["React", "TypeScript", "Node.js"] }, targetJob);
    
    const emailResult = this.outreachEngine.synthesizeColdEmail({
      jobListing: targetJob,
      parsedCV: this.parsedCV,
      gapReport,
      tone: selectedTone
    });

    const inmailResult = this.outreachEngine.synthesizeInMail({
      jobListing: targetJob,
      parsedCV: this.parsedCV,
      gapReport
    });

    const emailBox = this.shadowRoot.getElementById("output-email-box");
    const inmailBox = this.shadowRoot.getElementById("output-inmail-box");

    emailBox.innerText = `SUBJECT: ${emailResult.subject}\n\n${emailResult.body}`;
    inmailBox.innerText = inmailResult;
  }

  flashButton(buttonId, text) {
    const btn = this.shadowRoot.getElementById(buttonId);
    if (!btn) return;
    const oldText = btn.innerText;
    btn.innerText = text;
    btn.classList.add("secondary");
    setTimeout(() => {
      btn.innerText = oldText;
      btn.classList.remove("secondary");
    }, 1500);
  }
}

if (typeof window !== "undefined") {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      window.xirusHUD = new XirusHUDOverlay();
    });
  } else {
    window.xirusHUD = new XirusHUDOverlay();
  }
}
