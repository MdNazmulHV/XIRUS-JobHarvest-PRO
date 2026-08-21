/**
 * XIRUS-JobHarvest-PRO - Indeed DOM Harvester Adapter
 */

class IndeedAdapter {
  constructor() {
    this.name = "Indeed";
    this.heuristics = new (window.XirusDOMHeuristics || Object)();
  }

  isMatch(url = window.location.href) {
    return /indeed\.com/i.test(url);
  }

  getJobCards() {
    const selectors = [
      "div.job_seen_beacon",
      "div[data-jk]",
      "li.css-5lfssm",
      "div.cardOutline",
      "div.slider_container",
      "div.jobsearch-SerpJobCard"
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
    return cardEl.getAttribute("data-jk") ||
           cardEl.closest("[data-jk]")?.getAttribute("data-jk") ||
           cardEl.querySelector("a[data-jk]")?.getAttribute("data-jk") ||
           cardEl.querySelector("a[id^=\"job_\"]")?.id.replace("job_", "") ||
           "";
  }

  extractCardMetadata(cardEl) {
    const jobId = this.extractJobIdFromCard(cardEl);
    const titleEl = cardEl.querySelector("h2.jobTitle span, a[data-jk] span, .jcs-JobTitle");
    const companyEl = cardEl.querySelector("span[data-testid=\"company-name\"], .companyName");
    const locationEl = cardEl.querySelector("div[data-testid=\"text-location\"], .companyLocation");

    return {
      job_id: jobId,
      platform: "Indeed",
      title: titleEl ? titleEl.innerText.trim() : "Unknown Title",
      company: companyEl ? companyEl.innerText.trim() : "Unknown Company",
      location: locationEl ? locationEl.innerText.trim() : "Not Specified",
      apply_url: jobId ? `https://www.indeed.com/viewjob?jk=${jobId}` : window.location.href
    };
  }

  async selectJobCard(cardEl) {
    const clickable = cardEl.querySelector("a.jcs-JobTitle, h2.jobTitle a, a[data-jk], a") || cardEl;
    const oldContainer = document.querySelector("#jobDescriptionText, .jobsearch-JobComponent-description");
    const oldText = oldContainer ? oldContainer.innerText : "";

    clickable.scrollIntoView({ behavior: "smooth", block: "center" });
    if (this.heuristics.sleepJitter) {
      await this.heuristics.sleepJitter(200, 400);
    }
    clickable.click();

    if (this.heuristics.sleepJitter) {
      await this.heuristics.sleepJitter(800, 1400);
    }
    if (oldContainer && this.heuristics.waitForContentChange) {
      await this.heuristics.waitForContentChange(oldContainer, oldText, 2500);
    }
  }

  extractActiveJobDetails() {
    const descContainer = document.querySelector([
      "#jobDescriptionText",
      ".jobsearch-JobComponent-description",
      "#jobDescriptionTitle"
    ].join(", "));

    const titleEl = document.querySelector("h2.jobsearch-JobInfoHeader-title, h1[data-testid=\"jobsearch-JobInfoHeader-title\"], h1");
    const companyEl = document.querySelector("div[data-testid=\"inlineHeader-companyName\"] a, div[data-testid=\"inlineHeader-companyName\"], .jobsearch-InlineCompanyRating div");
    const locationEl = document.querySelector("div[data-testid=\"inlineHeader-companyLocation\"]");
    const salaryEl = document.querySelector("#salaryInfoAndJobType, div[data-testid=\"jobsearch-OtherJobDetailsContainer\"]");
    const applyButton = document.querySelector("#applyButtonLinkContainer button, a[data-testid=\"apply-button\"]");

    const descriptionText = descContainer ? (descContainer.innerText || descContainer.textContent).trim() : (document.body.innerText || "");
    const extractedSkills = this.parseSkillsFromText(descriptionText);
    const extractedResponsibilities = this.parseResponsibilities(descriptionText);
    const salarySnippet = this.extractSalary(descriptionText, salaryEl?.innerText || "");

    const urlMatch = window.location.href.match(/jk=([a-zA-Z0-9]+)/) || window.location.pathname.match(/\/viewjob\/([a-zA-Z0-9]+)/);
    const jobId = urlMatch ? urlMatch : String(Date.now());

    return {
      job_id: jobId,
      platform: "Indeed",
      title: titleEl ? titleEl.innerText.trim() : "Unknown Title",
      company: companyEl ? companyEl.innerText.trim() : "Unknown Company",
      location: locationEl ? locationEl.innerText.trim() : "Not Specified",
      salary: salarySnippet,
      employment_type: salaryEl?.innerText.includes("Full-time") ? "Full-time" : "Standard",
      skills: extractedSkills,
      responsibilities: extractedResponsibilities,
      apply_url: applyButton?.getAttribute("href") || `https://www.indeed.com/viewjob?jk=${jobId}`,
      full_description: descriptionText,
      harvest_timestamp: new Date().toISOString()
    };
  }

  parseSkillsFromText(text) {
    if (!text) return [];
    const skillsList = [
      "JavaScript", "TypeScript", "Python", "Rust", "Go", "Java", "C#", "C++", "PHP",
      "React", "Vue", "Angular", "Node.js", "Next.js", "Express", "FastAPI", "Django",
      "PostgreSQL", "MySQL", "MongoDB", "Redis", "GraphQL", "REST", "Docker", "Kubernetes",
      "AWS", "GCP", "Azure", "CI/CD", "Linux", "Git", "HTML5", "CSS3", "Tailwind"
    ];

    const matches = new Set();
    for (const skill of skillsList) {
      const reg = new RegExp(`\b${skill.replace(/[.*+?^${}()|[\]\]/g, "\$&")}\b`, "i");
      if (reg.test(text)) {
        matches.add(skill);
      }
    }
    return Array.from(matches);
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
    const salaryRegex = /(\$[0-9]{2,3}(?:,[0-9]{3})*(?:\.[0-9]{2})?\s*(?:-|to|–)\s*\$[0-9]{2,3}(?:,[0-9]{3})*(?:\.[0-9]{2})?(?:\s*(?:\/yr|\/hr|a year|an hour))?)|(\$[0-9]{2,3}(?:k|K)\s*(?:-|to|–)\s*\$[0-9]{2,3}(?:k|K))/i;
    const match = (fallback + " " + text).match(salaryRegex);
    return match ? match[0].trim() : "Competitive / Unlisted";
  }
}

if (typeof window !== "undefined") {
  window.IndeedAdapter = IndeedAdapter;
}
