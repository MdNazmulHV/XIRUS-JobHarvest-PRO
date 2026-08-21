/**
 * XIRUS-JobHarvest-PRO - Scraper Core Orchestrator
 * Architecture: Platform Detection, Batch Harvest Pipeline & State Machine
 */

class XirusScraperCore {
  constructor() {
    this.heuristics = new (window.XirusDOMHeuristics || Object)();
    this.csvEngine = new (window.XirusCSVEngine || Object)();
    this.adapters = [
      new (window.LinkedInAdapter || Object)(),
      new (window.IndeedAdapter || Object)()
    ];

    this.activeAdapter = null;
    this.isHarvesting = false;
    this.abortController = null;
    this.harvestedJobs = new Map();

    this.init();
  }

  init() {
    this.detectPlatform();
    console.info(`[XIRUS-PRO] Scraper Core attached. Active Adapter: ${this.activeAdapter ? this.activeAdapter.name : "None (Generic/Unsupported)"}`);
  }

  /**
   * Identify the active platform based on window location.
   */
  detectPlatform() {
    const currentUrl = window.location.href;
    this.activeAdapter = this.adapters.find(adapter => adapter.isMatch && adapter.isMatch(currentUrl)) || null;
    return this.activeAdapter;
  }

  /**
   * Execute batch automated job harvesting with anti-bot jitter.
   * @param {Object} options 
   * @param {number} options.maxJobs
   * @param {Function} options.onProgress
   * @param {Function} options.onJobCaptured
   */
  async startHarvest(options = {}) {
    if (this.isHarvesting) {
      console.warn("[XIRUS-PRO] Harvest pipeline is already executing.");
      return;
    }

    this.detectPlatform();
    if (!this.activeAdapter) {
      throw new Error("No compatible platform adapter found for this domain.");
    }

    this.isHarvesting = true;
    this.abortController = new AbortController();
    const maxJobs = options.maxJobs || 30;
    let harvestedCount = 0;

    console.info(`[XIRUS-PRO] Starting harvest pipeline on ${this.activeAdapter.name}. Target: ${maxJobs} jobs.`);

    try {
      while (this.isHarvesting && harvestedCount < maxJobs) {
        if (this.abortController.signal.aborted) break;

        const cards = this.activeAdapter.getJobCards();
        if (!cards || cards.length === 0) {
          console.warn("[XIRUS-PRO] No job cards detected on current view.");
          break;
        }

        let newJobFoundInBatch = false;

        for (const card of cards) {
          if (!this.isHarvesting || this.abortController.signal.aborted) break;
          if (harvestedCount >= maxJobs) break;

          const jobId = this.activeAdapter.extractJobIdFromCard(card);
          if (!jobId || this.harvestedJobs.has(jobId)) {
            continue;
          }

          newJobFoundInBatch = true;

          // Select and inspect listing
          await this.activeAdapter.selectJobCard(card);
          await this.heuristics.sleepJitter(600, 1200);

          const fullJobData = this.activeAdapter.extractActiveJobDetails();
          if (fullJobData && fullJobData.title) {
            this.harvestedJobs.set(fullJobData.job_id, fullJobData);
            harvestedCount++;

            if (typeof options.onJobCaptured === "function") {
              options.onJobCaptured(fullJobData, harvestedCount, maxJobs);
            }

            chrome.runtime.sendMessage({
              type: "XIRUS_UPDATE_STATE",
              payload: {
                harvestCount: this.harvestedJobs.size,
                activeJobId: fullJobData.job_id
              }
            }).catch(() => {});
          }

          // Anti-bot kinetic pause between job clicks
          await this.heuristics.sleepJitter(900, 2200);
        }

        if (!newJobFoundInBatch) {
          const container = this.activeAdapter.getJobResultsContainer ? this.activeAdapter.getJobResultsContainer() : null;
          if (container) {
            await this.heuristics.smoothScrollTo(container, container.scrollTop + 600, 500);
          } else {
            window.scrollBy({ top: 600, behavior: "smooth" });
          }
          await this.heuristics.sleepJitter(1500, 2500);
        }

        if (typeof options.onProgress === "function") {
          options.onProgress(harvestedCount, maxJobs);
        }
      }
    } catch (err) {
      console.error("[XIRUS-PRO] Harvest exception:", err);
      throw err;
    } finally {
      this.isHarvesting = false;
      console.info(`[XIRUS-PRO] Harvest completed. Total listings captured: ${this.harvestedJobs.size}`);
    }
  }

  /**
   * Halt running harvest process.
   */
  stopHarvest() {
    this.isHarvesting = false;
    if (this.abortController) {
      this.abortController.abort();
    }
    console.info("[XIRUS-PRO] Harvest halted by user.");
  }

  /**
   * Returns array of harvested jobs.
   * @returns {Array<Object>}
   */
  getJobs() {
    return Array.from(this.harvestedJobs.values());
  }

  /**
   * Clear in-memory job records.
   */
  clearJobs() {
    this.harvestedJobs.clear();
  }

  /**
   * Export captured listings directly to CSV via background download.
   */
  async exportToCSV() {
    const jobs = this.getJobs();
    if (jobs.length === 0) {
      throw new Error("No jobs harvested to export.");
    }

    const csvContent = this.csvEngine.serialize(jobs);
    const platform = this.activeAdapter ? this.activeAdapter.name.toLowerCase() : "jobs";
    const filename = `xirus_${platform}_harvest_${new Date().toISOString().slice(0, 10)}.csv`;

    return new Promise((resolve, reject) => {
      chrome.runtime.sendMessage({
        type: "XIRUS_EXPORT_CSV",
        payload: { csvContent, filename }
      }, response => {
        if (response && response.success) {
          resolve(response);
        } else {
          reject(new Error(response?.error || "CSV export failed."));
        }
      });
    });
  }
}

if (typeof window !== "undefined") {
  window.xirusScraper = new XirusScraperCore();
}
