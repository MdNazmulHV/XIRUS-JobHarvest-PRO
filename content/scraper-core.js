/**
 * XIRUS-JobHarvest-PRO - Scraper Core Orchestrator
 */

class GenericAdapter {
  constructor() {
    this.name = "Web Page";
  }

  isMatch() { return true; }
  getJobResultsContainer() { return null; }

  getJobCards() {
    return [document.body];
  }

  extractJobIdFromCard() {
    return "page_" + String(Date.now());
  }

  async selectJobCard() {}

  extractActiveJobDetails() {
    const titleEl = document.querySelector("h1, meta[property=\"og:title\"]");
    const title = titleEl?.innerText || titleEl?.content || document.title || "Target Position";
    const bodyText = document.body ? document.body.innerText : "";

    const skills = [];
    const techList = ["JavaScript", "TypeScript", "React", "Python", "Node.js", "AWS", "SQL", "Docker", "Git"];
    techList.forEach(t => {
      if (new RegExp("\b" + t + "\b", "i").test(bodyText)) skills.push(t);
    });

    return {
      job_id: "job_" + Date.now(),
      platform: "Generic",
      title: title.slice(0, 80),
      company: "Target Company",
      location: "Active Location",
      salary: "Competitive / Unlisted",
      employment_type: "Full-time",
      skills: skills,
      responsibilities: ["Execute core engineering requirements.", "Collaborate across engineering squads."],
      apply_url: window.location.href,
      full_description: bodyText.slice(0, 5000),
      harvest_timestamp: new Date().toISOString()
    };
  }
}

class XirusScraperCore {
  constructor() {
    this.heuristics = new (window.XirusDOMHeuristics || Object)();
    this.csvEngine = new (window.XirusCSVEngine || Object)();
    this.adapters = [
      new (window.LinkedInAdapter || GenericAdapter)(),
      new (window.IndeedAdapter || GenericAdapter)(),
      new GenericAdapter()
    ];

    this.activeAdapter = null;
    this.isHarvesting = false;
    this.abortController = null;
    this.harvestedJobs = new Map();

    this.init();
  }

  init() {
    this.detectPlatform();
  }

  detectPlatform() {
    const currentUrl = window.location.href;
    const found = this.adapters.find(a => a.isMatch && a.name !== "Web Page" && a.isMatch(currentUrl));
    this.activeAdapter = found || this.adapters[this.adapters.length - 1];
    return this.activeAdapter;
  }

  async startHarvest(options = {}) {
    if (this.isHarvesting) {
      console.warn("[XIRUS-PRO] Harvest pipeline already active.");
      return;
    }

    this.detectPlatform();
    this.isHarvesting = true;
    this.abortController = new AbortController();
    const maxJobs = options.maxJobs || 25;
    let harvestedCount = 0;

    try {
      let cards = this.activeAdapter.getJobCards ? this.activeAdapter.getJobCards() : [];
      
      if (!cards || cards.length === 0) {
        const singleJob = this.activeAdapter.extractActiveJobDetails ? this.activeAdapter.extractActiveJobDetails() : null;
        if (singleJob && singleJob.title) {
          this.harvestedJobs.set(singleJob.job_id, singleJob);
          harvestedCount = 1;
          if (options.onJobCaptured) options.onJobCaptured(singleJob, 1, 1);
          if (options.onProgress) options.onProgress(1, 1);
          return;
        } else {
          throw new Error("No job listings detected on this page. Please navigate to LinkedIn Jobs or Indeed search results.");
        }
      }

      for (const card of cards) {
        if (!this.isHarvesting || this.abortController.signal.aborted) break;
        if (harvestedCount >= maxJobs) break;

        const jobId = this.activeAdapter.extractJobIdFromCard(card);
        if (jobId && this.harvestedJobs.has(jobId)) continue;

        if (this.activeAdapter.selectJobCard) {
          await this.activeAdapter.selectJobCard(card);
        }

        const fullJob = this.activeAdapter.extractActiveJobDetails();
        if (fullJob && fullJob.title) {
          const finalId = jobId || fullJob.job_id || ("job_" + (harvestedCount + 1));
          fullJob.job_id = finalId;
          this.harvestedJobs.set(finalId, fullJob);
          harvestedCount++;

          if (options.onJobCaptured) {
            options.onJobCaptured(fullJob, harvestedCount, maxJobs);
          }
        }

        if (options.onProgress) {
          options.onProgress(harvestedCount, maxJobs);
        }

        if (this.heuristics.sleepJitter) {
          await this.heuristics.sleepJitter(700, 1500);
        }
      }
    } catch (err) {
      console.error("[XIRUS-PRO] Harvest error:", err);
      throw err;
    } finally {
      this.isHarvesting = false;
    }
  }

  stopHarvest() {
    this.isHarvesting = false;
    if (this.abortController) {
      this.abortController.abort();
    }
  }

  getJobs() {
    return Array.from(this.harvestedJobs.values());
  }

  clearJobs() {
    this.harvestedJobs.clear();
  }

  async exportToCSV() {
    const jobs = this.getJobs();
    if (jobs.length === 0) {
      throw new Error("No jobs harvested yet to export.");
    }
    const csvContent = this.csvEngine.serialize(jobs);
    const filename = `xirus_harvest_${new Date().toISOString().slice(0, 10)}.csv`;

    const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    return { success: true, filename };
  }
}

if (typeof window !== "undefined") {
  window.XirusScraperCore = XirusScraperCore;
  window.xirusScraper = new XirusScraperCore();
}
