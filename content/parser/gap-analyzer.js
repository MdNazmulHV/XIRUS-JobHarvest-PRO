/**
 * XIRUS-JobHarvest-PRO - Universal Neural CV AST Parser & ATS Gap Analyzer
 * Architecture: Multi-Domain Semantic Skill Extraction, Markdown Table Ingestion & Dynamic Job Diffing
 */

class XirusGapAnalyzer {
  constructor() {
    this.techTaxonomy = [
      // Digital Marketing, Social Media & Content
      "Digital Marketing", "Social Media Management", "Social Media Marketing", "Social Media",
      "Content Development", "Content Strategy", "Content Writing", "Content Creation", "Copywriting",
      "Facebook Ads", "Facebook Ads Manager", "Facebook", "Instagram", "Instagram Analytics",
      "YouTube", "YouTube Analytics", "TikTok", "LinkedIn", "SEO", "Search Engine Optimization",
      "Canva", "Graphic Design", "Video Editing", "OBS Studio", "Public Relations", "PR",
      "Brand Management", "Brand Strategy", "Brand Voice", "Email Marketing", "Campaign Management",
      "B2B Marketing", "Market Research", "Audience Engagement", "Community Management",
      "Influencer Marketing", "Social Strategy", "Analytics", "Marketing Strategy",

      // Management, Leadership, HR & Business
      "Management", "Human Resource Management", "Human Resources", "HR", "Leadership",
      "Team Building", "Project Management", "Project Planning", "Event Management", "Public Speaking",
      "Community Engagement", "Cross-cultural Communication", "Critical Thinking", "Problem Solving",
      "Operations", "Administration", "Academic Mentoring", "Tutoring", "Teaching",
      "BBA", "Business Administration", "Strategic Planning", "Stakeholder Management",

      // Productivity, Office & AI Tools
      "Microsoft Office", "MS Word", "Word", "PowerPoint", "MS PowerPoint", "Excel", "MS Excel",
      "Google Workspace", "Google Sheets", "Google Docs", "Trello", "Slack", "Asana", "Jira",
      "AI Prompting", "Prompt Engineering", "Copilot", "Microsoft 365 Copilot", "ChatGPT", "LLMs",

      // Software Engineering & Technical
      "JavaScript", "TypeScript", "Python", "Rust", "Go", "Java", "C++", "C#", "C", "SQL",
      "React", "React Native", "Next.js", "Vue", "Angular", "Node.js", "Express", "FastAPI",
      "Django", "PostgreSQL", "MySQL", "MongoDB", "Redis", "GraphQL", "REST API",
      "Docker", "Kubernetes", "AWS", "GCP", "Azure", "CI/CD", "Linux", "Git", "HTML5", "CSS3"
    ];
  }

  parseMarkdownCV(rawText) {
    if (!rawText || typeof rawText !== "string") {
      return { raw: "", name: "Applicant", skills: [], summary: "" };
    }

    const cleanText = rawText.replace(/\|/g, " ").replace(/:?-+:?/g, " ");
    const lines = cleanText.split("\n").map(l => l.trim()).filter(Boolean);

    let candidateName = "";

    for (const line of lines) {
      const headingMatch = line.match(/^#+\s*(.+)/);
      if (headingMatch && !candidateName) {
        candidateName = headingMatch.replace(/[*_#]/g, "").trim();
        break;
      }

      const nameMatch = line.match(/(?:MD\.?\s+)?[A-Z][A-Z\s.]{4,35}(?=\s+(?:BBA|Student|Engineer|Developer|Manager|Professional|\+880|email|@|\d))/i);
      if (nameMatch && !candidateName) {
        candidateName = nameMatch[0].trim();
        break;
      }

      if (!candidateName && /^[A-Z][a-zA-Z.\s]{3,30}$/.test(line) && !/summary|experience|skills|education/i.test(line)) {
        candidateName = line;
        break;
      }
    }

    if (!candidateName) {
      const firstLine = lines[0] || "Applicant";
      candidateName = firstLine.split(/[•|\n,]/)[0].replace(/[*_#]/g, "").trim().slice(0, 35);
    }

    candidateName = candidateName.replace(/\s+(BBA|Student|Professional|Manager|Engineer).*$/i, "").trim();

    const extractedSkills = new Set();

    for (const skill of this.techTaxonomy) {
      const escaped = skill.replace(/[.*+?^${}()|[\]\]/g, "\$&");
      const regex = new RegExp(`(?:^|[^a-zA-Z0-9_#+])${escaped}(?:$|[^a-zA-Z0-9_#+])`, "i");
      if (regex.test(rawText)) {
        extractedSkills.add(skill);
      }
    }

    const skillsBlockMatch = rawText.match(/(?:CORE\s+SKILLS|SKILLS|TOOLS\s*&\s*TECHNOLOGY|TECHNICAL\s+SKILLS)([\s\S]*?)(?:INTERESTS|REFERENCES|PROFESSIONAL|EXPERIENCE|EDUCATION|CERTIFICATIONS|$)/i);
    if (skillsBlockMatch) {
      const block = skillsBlockMatch;
      const items = block.split(/[\n,•|;]/).map(s => s.trim().replace(/^[*_\-–—]+|[*_\-–—]+$/g, "")).filter(s => s.length > 2 && s.length < 40);
      items.forEach(item => {
        if (!/phone|email|vill|post|dist|bangladesh|nationality|native|fluent|basic|gender/i.test(item)) {
          extractedSkills.add(item);
        }
      });
    }

    return {
      raw: rawText,
      name: candidateName || "Candidate",
      skills: Array.from(extractedSkills),
      summary: (rawText.match(/PROFESSIONAL\s+SUMMARY([\s\S]*?)(?:PROFESSIONAL\s+EXPERIENCE|EXPERIENCE|EDUCATION|$)/i)?. || "").trim()
    };
  }

  analyzeFit(parsedCV, jobListing) {
    if (!parsedCV || !jobListing) {
      return { atsScore: 0, fitCategory: "Low Fit", matchedSkills: [], missingSkills: [], candidateStrengths: [], totalJobSkillsCount: 0 };
    }

    const jobText = ((jobListing.title || "") + " " + (jobListing.full_description || "")).toLowerCase();
    const cvSkills = parsedCV.skills || [];
    const cvRawLower = (parsedCV.raw || "").toLowerCase();

    let targetSkills = Array.isArray(jobListing.skills) && jobListing.skills.length > 0
      ? [...jobListing.skills]
      : [];

    if (targetSkills.length === 0) {
      this.techTaxonomy.forEach(skill => {
        const escaped = skill.replace(/[.*+?^${}()|[\]\]/g, "\$&");
        if (new RegExp(`(?:^|[^a-zA-Z0-9_#+])${escaped}(?:$|[^a-zA-Z0-9_#+])`, "i").test(jobText)) {
          targetSkills.push(skill);
        }
      });
    }

    targetSkills = Array.from(new Set(targetSkills));

    const matchedSkills = [];
    const missingSkills = [];
    const cvSkillsLower = new Map();
    cvSkills.forEach(s => cvSkillsLower.set(s.toLowerCase(), s));

    targetSkills.forEach(reqSkill => {
      const lower = reqSkill.toLowerCase();
      if (cvSkillsLower.has(lower) || cvRawLower.includes(lower)) {
        matchedSkills.push(cvSkillsLower.get(lower) || reqSkill);
      } else {
        missingSkills.push(reqSkill);
      }
    });

    const skillScore = targetSkills.length > 0
      ? (matchedSkills.length / targetSkills.length) * 70
      : 50;

    let contextScore = 0;
    const titleTokens = (jobListing.title || "").toLowerCase().split(/\s+/).filter(t => t.length > 2);
    let matchedTitleTokens = 0;
    titleTokens.forEach(token => {
      if (cvRawLower.includes(token)) matchedTitleTokens++;
    });

    if (titleTokens.length > 0) {
      contextScore = Math.min(30, (matchedTitleTokens / titleTokens.length) * 30);
    } else {
      contextScore = 15;
    }

    const atsScore = Math.min(100, Math.max(10, Math.round(skillScore + contextScore)));

    let fitCategory = "Low Fit";
    if (atsScore >= 75) fitCategory = "High Fit";
    else if (atsScore >= 50) fitCategory = "Moderate Fit";

    return {
      atsScore,
      fitCategory,
      matchedSkills: Array.from(new Set(matchedSkills)),
      missingSkills: Array.from(new Set(missingSkills)),
      candidateStrengths: cvSkills.slice(0, 10),
      totalJobSkillsCount: targetSkills.length || (matchedSkills.length + missingSkills.length)
    };
  }
}

if (typeof window !== "undefined") {
  window.XirusGapAnalyzer = XirusGapAnalyzer;
}
