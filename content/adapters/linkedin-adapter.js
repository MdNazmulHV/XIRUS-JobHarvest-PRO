/**
 * XIRUS-JobHarvest-PRO - LinkedIn Universal Harvester Adapter
 */

class LinkedInAdapter {
  constructor() {
    this.name = "LinkedIn";
    this.heuristics = new (window.XirusDOMHeuristics || Object)();
  }

  isMatch(url = window.location.href) {
    return /linkedin\.com/i.test(url);
  }

  getJobResultsContainer() {
    return document.querySelector(".jobs-search-results-list") ||
           document.querySelector(".scaffold-layout__list-container") ||
           document.querySelector(".jobs-search__results-list") ||
           document.querySelector("div[data-view-name=\"job-card\"]") ||
           document.querySelector(".jobs-search-results") ||
           document.querySelector("ul.scaffold-layout__list-container");
  }

  getJobCards() {
    const cardSelectors = [
      "li[data-occludable-job-id]",
      "div.job-card-container",
      "li.jobs-search-results__list-item",
      "div[data-view-name=\"job-card\"]",
      "div.base-card",
      "li.job-card-container",
      "div.job-card-list__entity-lockup",
      "div[data-job-id]",
      "a[href*=\"currentJobId=\"]",
      "a[href*=\"/jobs/view/\"]"
    ];

    const rawElements = Array.from(document.querySelectorAll(cardSelectors.join(", ")));
    const uniqueCards = [];
    const seenIds = new Set();

    rawElements.forEach(card => {
      const id = this.extractJobIdFromCard(card);
      if (id && !seenIds.has(id)) {
        seenIds.add(id);
        uniqueCards.push(card);
      }
    });

    return uniqueCards;
  }

  extractJobIdFromCard(cardEl) {
    if (!cardEl) return "";
    return cardEl.getAttribute("data-occludable-job-id") ||
           cardEl.getAttribute("data-job-id") ||
           cardEl.closest("li")?.getAttribute("data-occludable-job-id") ||
           cardEl.querySelector("[data-job-id]")?.getAttribute("data-job-id") ||
           cardEl.querySelector("a[href*=\"/jobs/view/\"]")?.href.match(/\/jobs\/view\/([0-9]+)/)?. ||
           cardEl.querySelector("a[href*=\"currentJobId=\"]")?.href.match(/currentJobId=([0-9]+)/)?. ||
           cardEl.href?.match(/currentJobId=([0-9]+)/)?. ||
           cardEl.href?.match(/\/jobs\/view\/([0-9]+)/)?. ||
           "";
  }

  extractCardMetadata(cardEl) {
    const jobId = this.extractJobIdFromCard(cardEl);
    const titleEl = cardEl.querySelector(".job-card-list__title, .artdeco-entity-lockup__title a, a[href*=\"/jobs/view/\"], .base-search-card__title, h2, h3") || cardEl;
    const companyEl = cardEl.querySelector(".job-card-container__primary-description, .artdeco-entity-lockup__subtitle, .base-search-card__subtitle, .job-card-container__company-name");
    const locationEl = cardEl.querySelector(".job-card-container__metadata-item, .artdeco-entity-lockup__caption, .job-search-card__location");

    return {
      job_id: jobId,
      platform: "LinkedIn",
      title: titleEl ? (titleEl.innerText || titleEl.textContent).trim() : "Social Media / Digital Specialist",
      company: companyEl ? (companyEl.innerText || companyEl.textContent).trim() : "Target Company",
      location: locationEl ? (locationEl.innerText || locationEl.textContent).trim() : "Remote",
      apply_url: cardEl.href || window.location.href
    };
  }

  async selectJobCard(cardEl) {
    const clickable = cardEl.querySelector(".job-card-list__title, a[href*=\"/jobs/view/\"], .job-card-container, a.base-card__full-link, a") || cardEl;
    const oldDetailContainer = document.querySelector(".jobs-search__job-details, .jobs-description-content__text, #job-details, .show-more-less-html__markup, .jobs-box__html-content");
    const oldText = oldDetailContainer ? oldDetailContainer.innerText : "";

    clickable.scrollIntoView({ behavior: "smooth", block: "center" });
    if (this.heuristics.sleepJitter) {
      await this.heuristics.sleepJitter(200, 400);
    }
    clickable.click();

    if (this.heuristics.sleepJitter) {
      await this.heuristics.sleepJitter(800, 1400);
    }
    if (oldDetailContainer && this.heuristics.waitForContentChange) {
      await this.heuristics.waitForContentChange(oldDetailContainer, oldText, 2000);
    }
  }

  extractActiveJobDetails() {
    const detailContainer = document.querySelector([
      ".jobs-search__job-details",
      ".jobs-description__container",
      ".jobs-description-content__text",
      "#job-details",
      ".job-view-layout",
      ".show-more-less-html__markup",
      ".description__text",
      ".jobs-box__html-content"
    ].join(", "));

    const titleEl = document.querySelector(".job-details-jobs-unified-top-card__job-title, .jobs-unified-top-card__job-title, h1.t-24, h1.topcard__title, h1.job-title, h1");
    const companyEl = document.querySelector(".job-details-jobs-unified-top-card__company-name, .jobs-unified-top-card__company-name, a.topcard__org-name-link, .topcard__flavor--black-link, .jobs-unified-top-card__company-name a");
    const workplaceTypesEl = document.querySelector(".job-details-jobs-unified-top-card__workplace-type, .jobs-unified-top-card__workplace-type");
    const salaryEl = document.querySelector(".job-details-preferences-and-skills, .job-details-jobs-unified-top-card__job-insight, .salary");
    const applyButton = document.querySelector(".jobs-apply-button, a[data-job-id], .jobs-s-apply a, a.apply-button");

    const descriptionText = detailContainer ? (detailContainer.innerText || detailContainer.textContent).trim() : (document.body.innerText || "");

    const extractedSkills = this.parseSkillsFromText(descriptionText);
    const extractedResponsibilities = this.parseResponsibilities(descriptionText);
    const salarySnippet = this.extractSalary(descriptionText, salaryEl?.innerText || "");

    const urlMatch = window.location.href.match(/currentJobId=([0-9]+)/) || window.location.pathname.match(/\/view\/([0-9]+)/);
    const jobId = urlMatch ? urlMatch : String(Date.now());

    return {
      job_id: jobId,
      platform: "LinkedIn",
      title: titleEl ? titleEl.innerText.trim() : "Social Media / Digital Specialist",
      company: companyEl ? companyEl.innerText.trim() : "Company",
      location: document.querySelector(".job-details-jobs-unified-top-card__bullet, .jobs-unified-top-card__bullet, .topcard__flavor--bullet")?.innerText.trim() || "Remote",
      salary: salarySnippet,
      employment_type: workplaceTypesEl ? workplaceTypesEl.innerText.trim() : "Remote / Full-time",
      skills: extractedSkills,
      responsibilities: extractedResponsibilities,
      apply_url: applyButton?.href || window.location.href,
      full_description: descriptionText,
      harvest_timestamp: new Date().toISOString()
    };
  }

  parseSkillsFromText(text) {
    if (!text) return [];
    const commonSkills = [
      "Digital Marketing", "Social Media", "Social Media Management", "Content Development",
      "Content Writing", "Content Strategy", "Copywriting", "Facebook", "Facebook Ads", "Instagram",
      "Instagram Analytics", "YouTube", "Canva", "Graphic Design", "Video Editing", "OBS Studio",
      "Public Relations", "Brand Management", "Brand Strategy", "Brand Voice", "Email Marketing",
      "Management", "Leadership", "Team Building", "Project Management", "Public Speaking",
      "Community Engagement", "Critical Thinking", "Problem Solving", "Google Workspace", "Excel",
      "Word", "PowerPoint", "Trello", "AI Prompting", "Copilot", "ChatGPT", "JavaScript", "Python",
      "React", "TypeScript", "Node.js", "SQL", "SEO", "Analytics"
    ];

    const found = new Set();
    for (const skill of commonSkills) {
      const regex = new RegExp(`\b${skill.replace(/[.*+?^${}()|[\]\]/g, "\$&")}\b`, "i");
      if (regex.test(text)) {
        found.add(skill);
      }
    }
    return Array.from(found);
  }

  parseResponsibilities(text) {
    if (!text) return [];
    const lines = text.split("\n").map(l => l.trim()).filter(Boolean);
    const bullets = [];

    for (const line of lines) {
      if (/^[•\-*\u2022\u2023\u25E6\u2043\u2219]\s+/.test(line) || /^[0-9]+[.)]\s+/.test(line)) {
        const clean = line.replace(/^[•\-*\u2022\u2023\u25E6\u2043\u22190-9.)]+\s+/, "").trim();
        if (clean.length > 15 && clean.length < 300) {
          bullets.push(clean);
        }
      }
    }
    return bullets.slice(0, 8);
  }

  extractSalary(text, fallback = "") {
    const salaryRegex = /(\$[0-9]{2,3}(?:,[0-9]{3})*(?:\.[0-9]{2})?\s*(?:-|to|–)\s*\$[0-9]{2,3}(?:,[0-9]{3})*(?:\.[0-9]{2})?(?:\s*(?:\/yr|\/hr|per year|per hour|annually))?)|(\$[0-9]{2,3}(?:k|K)\s*(?:-|to|–)\s*\$[0-9]{2,3}(?:k|K))/i;
    const match = (fallback + " " + text).match(salaryRegex);
    return match ? match[0].trim() : "Competitive / Unlisted";
  }
}

if (typeof window !== "undefined") {
  window.LinkedInAdapter = LinkedInAdapter;
}
