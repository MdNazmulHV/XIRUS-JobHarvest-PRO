/**
 * XIRUS-JobHarvest-PRO - LinkedIn Job Search DOM Harvester Adapter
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
           document.querySelector(".jobs-search-results");
  }

  getJobCards() {
    const selectors = [
      "li[data-occludable-job-id]",
      "div.job-card-container",
      "li.jobs-search-results__list-item",
      "div[data-view-name=\"job-card\"]",
      "div.base-card",
      "li.job-card-container",
      "div[data-job-id]"
    ];

    const elements = Array.from(document.querySelectorAll(selectors.join(", ")));
    const uniqueCards = [];
    const seenIds = new Set();

    elements.forEach(card => {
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
           "";
  }

  extractCardMetadata(cardEl) {
    const jobId = this.extractJobIdFromCard(cardEl);
    const titleEl = cardEl.querySelector(".job-card-list__title, .artdeco-entity-lockup__title a, a[href*=\"/jobs/view/\"], .base-search-card__title");
    const companyEl = cardEl.querySelector(".job-card-container__primary-description, .artdeco-entity-lockup__subtitle, .base-search-card__subtitle");
    const locationEl = cardEl.querySelector(".job-card-container__metadata-item, .artdeco-entity-lockup__caption, .job-search-card__location");
    const linkEl = cardEl.querySelector("a[href*=\"/jobs/view/\"]") || titleEl;

    return {
      job_id: jobId,
      platform: "LinkedIn",
      title: titleEl ? (titleEl.innerText || titleEl.textContent).trim() : "Unknown Title",
      company: companyEl ? (companyEl.innerText || companyEl.textContent).trim() : "Unknown Company",
      location: locationEl ? (locationEl.innerText || locationEl.textContent).trim() : "Not Specified",
      apply_url: linkEl ? linkEl.href.split("?")[0] : window.location.href
    };
  }

  async selectJobCard(cardEl) {
    const clickable = cardEl.querySelector(".job-card-list__title, a[href*=\"/jobs/view/\"], .job-card-container, a.base-card__full-link") || cardEl;
    const oldDetailContainer = document.querySelector(".jobs-search__job-details, .jobs-description-content__text, #job-details, .show-more-less-html__markup");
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
      await this.heuristics.waitForContentChange(oldDetailContainer, oldText, 2500);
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
      ".description__text"
    ].join(", "));

    const titleEl = document.querySelector(".job-details-jobs-unified-top-card__job-title, .jobs-unified-top-card__job-title, h1.t-24, h1.topcard__title, h1");
    const companyEl = document.querySelector(".job-details-jobs-unified-top-card__company-name, .jobs-unified-top-card__company-name, a.topcard__org-name-link, .topcard__flavor--black-link");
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
      title: titleEl ? titleEl.innerText.trim() : "Unknown Title",
      company: companyEl ? companyEl.innerText.trim() : "Unknown Company",
      location: document.querySelector(".job-details-jobs-unified-top-card__bullet, .jobs-unified-top-card__bullet, .topcard__flavor--bullet")?.innerText.trim() || "Not Specified",
      salary: salarySnippet,
      employment_type: workplaceTypesEl ? workplaceTypesEl.innerText.trim() : "Full-time",
      skills: extractedSkills,
      responsibilities: extractedResponsibilities,
      apply_url: applyButton?.href || window.location.href,
      full_description: descriptionText,
      harvest_timestamp: new Date().toISOString()
    };
  }

  parseSkillsFromText(text) {
    if (!text) return [];
    const commonTechSkills = [
      "JavaScript", "TypeScript", "Python", "Rust", "Go", "Golang", "Java", "C++", "C#",
      "React", "React Native", "Next.js", "Vue", "Angular", "Node.js", "Express", "FastAPI",
      "Django", "GraphQL", "REST API", "PostgreSQL", "MySQL", "MongoDB", "Redis", "Elasticsearch",
      "Docker", "Kubernetes", "AWS", "GCP", "Azure", "Terraform", "CI/CD", "GitHub Actions",
      "Tailwind CSS", "Redux", "Zustand", "Linux", "Microservices", "Kafka", "RabbitMQ", "HTML5", "CSS3"
    ];

    const found = new Set();
    for (const skill of commonTechSkills) {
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
        if (clean.length > 20 && clean.length < 300) {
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
