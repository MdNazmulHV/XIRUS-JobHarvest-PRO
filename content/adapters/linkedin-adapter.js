/**
 * XIRUS-JobHarvest-PRO - LinkedIn Job Search DOM Harvester Adapter
 * Architecture: Resilient Multi-Selector Extraction & Virtual List Handler
 */

class LinkedInAdapter {
  constructor() {
    this.name = "LinkedIn";
    this.heuristics = new (window.XirusDOMHeuristics || Object)();
  }

  /**
   * Verify if current page URL matches LinkedIn Jobs environment.
   * @param {string} url 
   * @returns {boolean}
   */
  isMatch(url = window.location.href) {
    return /linkedin\.com\/jobs/i.test(url);
  }

  /**
   * Locate the primary scrollable container holding job cards.
   * @returns {HTMLElement|null}
   */
  getJobResultsContainer() {
    return document.querySelector(".jobs-search-results-list") ||
           document.querySelector(".scaffold-layout__list-container") ||
           document.querySelector(".jobs-search__results-list") ||
           document.querySelector("div[data-view-name=\"job-card\"]");
  }

  /**
   * Retrieve all job card DOM items currently in the document.
   * @returns {Array<HTMLElement>}
   */
  getJobCards() {
    const cards = Array.from(document.querySelectorAll([
      "li[data-occludable-job-id]",
      "div.job-card-container",
      "li.jobs-search-results__list-item",
      "div[data-view-name=\"job-card\"]"
    ].join(", ")));

    return cards.filter(card => {
      const id = this.extractJobIdFromCard(card);
      return id && id.length > 0;
    });
  }

  /**
   * Extract unique LinkedIn job identifier.
   * @param {HTMLElement} cardEl 
   * @returns {string}
   */
  extractJobIdFromCard(cardEl) {
    if (!cardEl) return "";
    return cardEl.getAttribute("data-occludable-job-id") ||
           cardEl.getAttribute("data-job-id") ||
           (cardEl.closest("li") && cardEl.closest("li").getAttribute("data-occludable-job-id")) ||
           cardEl.querySelector("[data-job-id]")?.getAttribute("data-job-id") ||
           cardEl.querySelector("a[href*=\"/jobs/view/\"]")?.href.match(/\/jobs\/view\/([0-9]+)/)?.[1] ||
           "";
  }

  /**
   * Extract high-level card metadata prior to detail pane expansion.
   * @param {HTMLElement} cardEl 
   * @returns {Object}
   */
  extractCardMetadata(cardEl) {
    const jobId = this.extractJobIdFromCard(cardEl);
    const titleEl = cardEl.querySelector(".job-card-list__title, .artdeco-entity-lockup__title a, a[href*=\"/jobs/view/\"]");
    const companyEl = cardEl.querySelector(".job-card-container__primary-description, .artdeco-entity-lockup__subtitle");
    const locationEl = cardEl.querySelector(".job-card-container__metadata-item, .artdeco-entity-lockup__caption");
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

  /**
   * Click job card and wait for detail pane DOM to hydrate.
   * @param {HTMLElement} cardEl 
   */
  async selectJobCard(cardEl) {
    const clickable = cardEl.querySelector(".job-card-list__title, a[href*=\"/jobs/view/\"], .job-card-container") || cardEl;
    const oldDetailContainer = document.querySelector(".jobs-search__job-details, .jobs-description-content__text, #job-details");
    const oldText = oldDetailContainer ? oldDetailContainer.innerText : "";

    clickable.scrollIntoView({ behavior: "smooth", block: "center" });
    await this.heuristics.sleepJitter(200, 400);
    clickable.click();

    await this.heuristics.sleepJitter(800, 1400);
    if (oldDetailContainer) {
      await this.heuristics.waitForContentChange(oldDetailContainer, oldText, 2500);
    }
  }

  /**
   * Extract comprehensive job description and metadata from active pane.
   * @returns {Object}
   */
  extractActiveJobDetails() {
    const detailContainer = document.querySelector([
      ".jobs-search__job-details",
      ".jobs-description__container",
      ".jobs-description-content__text",
      "#job-details",
      ".job-view-layout"
    ].join(", "));

    const titleEl = document.querySelector(".job-details-jobs-unified-top-card__job-title, .jobs-unified-top-card__job-title, h1.t-24");
    const companyEl = document.querySelector(".job-details-jobs-unified-top-card__company-name, .jobs-unified-top-card__company-name");
    const workplaceTypesEl = document.querySelector(".job-details-jobs-unified-top-card__workplace-type, .jobs-unified-top-card__workplace-type");
    const salaryEl = document.querySelector(".job-details-preferences-and-skills, .job-details-jobs-unified-top-card__job-insight");
    const applyButton = document.querySelector(".jobs-apply-button, a[data-job-id], .jobs-s-apply a");

    const descriptionText = detailContainer ? (detailContainer.innerText || detailContainer.textContent).trim() : "";
    const extractedSkills = this.parseSkillsFromText(descriptionText);
    const extractedResponsibilities = this.parseResponsibilities(descriptionText);
    const salarySnippet = this.extractSalary(descriptionText, salaryEl?.innerText || "");

    const urlMatch = window.location.href.match(/currentJobId=([0-9]+)/) || window.location.pathname.match(/\/view\/([0-9]+)/);
    const jobId = urlMatch ? urlMatch[1] : String(Date.now());

    return {
      job_id: jobId,
      platform: "LinkedIn",
      title: titleEl ? titleEl.innerText.trim() : "Unknown Title",
      company: companyEl ? companyEl.innerText.trim() : "Unknown Company",
      location: document.querySelector(".job-details-jobs-unified-top-card__bullet, .jobs-unified-top-card__bullet")?.innerText.trim() || "Not Specified",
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
    const lines = text.split("
").map(l => l.trim()).filter(Boolean);
    const bullets = [];

    for (const line of lines) {
      if (/^[•\-*•‣◦⁃∙]\s+/.test(line) || /^[0-9]+[.)]\s+/.test(line)) {
        const clean = line.replace(/^[•\-*•‣◦⁃∙0-9.)]+\s+/, "").trim();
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
