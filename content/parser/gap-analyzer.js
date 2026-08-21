/**
 * XIRUS-JobHarvest-PRO - Neural CV AST Parser & ATS Gap Analyzer
 * Architecture: Tokenized Markdown AST Parsing & Semantic Skill Diffing
 */

class XirusGapAnalyzer {
  constructor() {
    this.techTaxonomy = [
      "JavaScript", "TypeScript", "Python", "Rust", "Go", "Golang", "Java", "C++", "C#", "C",
      "Ruby", "PHP", "Swift", "Kotlin", "Scala", "Dart", "Elixir", "Haskell", "R", "SQL",
      "React", "React Native", "Next.js", "Vue", "Vue.js", "Nuxt", "Angular", "Svelte", "Node.js",
      "Express", "FastAPI", "Django", "Flask", "Spring Boot", "ASP.NET", "Ruby on Rails", "NestJS",
      "PostgreSQL", "MySQL", "MongoDB", "Redis", "SQLite", "DynamoDB", "Cassandra", "Elasticsearch",
      "GraphQL", "REST API", "gRPC", "Kafka", "RabbitMQ", "WebSockets", "Microservices",
      "Docker", "Kubernetes", "AWS", "Amazon Web Services", "GCP", "Google Cloud", "Azure",
      "Terraform", "CI/CD", "GitHub Actions", "GitLab CI", "Linux", "Unix", "Bash", "Shell",
      "Tailwind CSS", "Bootstrap", "Sass", "Redux", "Zustand", "MobX", "HTML5", "CSS3",
      "Machine Learning", "Deep Learning", "PyTorch", "TensorFlow", "Pandas", "NumPy", "Scikit-Learn",
      "OpenAI", "LLMs", "LangChain", "Vector DB", "Pinecone", "ChromaDB", "Git", "Agile", "Scrum"
    ];
  }

  parseMarkdownCV(markdownText) {
    if (!markdownText || typeof markdownText !== "string") {
      return {
        raw: "",
        name: "",
        contact: {},
        summary: "",
        skills: [],
        experience: [],
        education: [],
        projects: []
      };
    }

    const lines = markdownText.split("
");
    const cvModel = {
      raw: markdownText,
      name: "",
      contact: {},
      summary: "",
      skills: [],
      experience: [],
      education: [],
      projects: []
    };

    let currentSection = "header";
    let currentBlock = [];

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();

      if (/^#\s+/.test(line)) {
        if (!cvModel.name) {
          cvModel.name = line.replace(/^#\s+/, "").trim();
        }
        continue;
      }

      const sectionMatch = line.match(/^#{2,3}\s+(.+)/i);
      if (sectionMatch) {
        const headerTitle = sectionMatch[1].toLowerCase();

        this.processSectionBlock(cvModel, currentSection, currentBlock);
        currentBlock = [];

        if (/skill|technolog|stack|competenc/i.test(headerTitle)) {
          currentSection = "skills";
        } else if (/experience|employment|work\s+history/i.test(headerTitle)) {
          currentSection = "experience";
        } else if (/project|portfolio/i.test(headerTitle)) {
          currentSection = "projects";
        } else if (/education|academic|degree/i.test(headerTitle)) {
          currentSection = "education";
        } else if (/summary|profile|about/i.test(headerTitle)) {
          currentSection = "summary";
        } else {
          currentSection = "other";
        }
        continue;
      }

      if (line.length > 0) {
        currentBlock.push(line);
      }
    }

    this.processSectionBlock(cvModel, currentSection, currentBlock);

    cvModel.skills = Array.from(new Set([
      ...cvModel.skills,
      ...this.extractTaxonomySkills(markdownText)
    ]));

    return cvModel;
  }

  processSectionBlock(cvModel, section, lines) {
    if (lines.length === 0) return;
    const content = lines.join("
");

    switch (section) {
      case "skills": {
        const extracted = this.extractTaxonomySkills(content);
        lines.forEach(l => {
          const cleanLine = l.replace(/^[•\-*\d.)\s]+/, "");
          cleanLine.split(/[,;|•]/).forEach(item => {
            const trimmed = item.trim();
            if (trimmed.length > 1 && trimmed.length < 35 && !trimmed.includes("http")) {
              extracted.push(trimmed);
            }
          });
        });
        cvModel.skills = Array.from(new Set([...cvModel.skills, ...extracted]));
        break;
      }

      case "summary":
        cvModel.summary = content;
        break;

      case "experience":
        cvModel.experience.push({
          rawText: content,
          bullets: lines.filter(l => /^[•\-*]/.test(l)).map(l => l.replace(/^[•\-*\s]+/, ""))
        });
        break;

      case "projects":
        cvModel.projects.push({
          rawText: content,
          bullets: lines.filter(l => /^[•\-*]/.test(l)).map(l => l.replace(/^[•\-*\s]+/, ""))
        });
        break;

      case "education":
        cvModel.education.push(content);
        break;

      default:
        break;
    }
  }

  extractTaxonomySkills(text) {
    if (!text) return [];
    const matched = new Set();

    for (const skill of this.techTaxonomy) {
      const escaped = skill.replace(/[.*+?^${}()|[\]\]/g, "\$&");
      const regex = new RegExp(`(?:^|[^a-zA-Z0-9_#+])${escaped}(?:$|[^a-zA-Z0-9_#+])`, "i");
      if (regex.test(text)) {
        matched.add(skill);
      }
    }

    return Array.from(matched);
  }

  analyzeFit(parsedCV, jobListing) {
    if (!parsedCV || !jobListing) {
      return {
        atsScore: 0,
        fitCategory: "Low Fit",
        matchedSkills: [],
        missingSkills: [],
        candidateStrengths: [],
        recommendations: []
      };
    }

    const jobDescription = (jobListing.full_description || "") + " " + (jobListing.title || "");
    const jobSkills = Array.isArray(jobListing.skills) && jobListing.skills.length > 0
      ? jobListing.skills
      : this.extractTaxonomySkills(jobDescription);

    const cvSkillsLower = new Map();
    (parsedCV.skills || []).forEach(s => cvSkillsLower.set(s.toLowerCase(), s));

    const matchedSkills = [];
    const missingSkills = [];

    jobSkills.forEach(reqSkill => {
      const lower = reqSkill.toLowerCase();
      if (cvSkillsLower.has(lower)) {
        matchedSkills.push(cvSkillsLower.get(lower));
      } else {
        missingSkills.push(reqSkill);
      }
    });

    const candidateStrengths = (parsedCV.skills || []).filter(s => {
      const lower = s.toLowerCase();
      return !jobSkills.some(js => js.toLowerCase() === lower);
    });

    let skillScore = 0;
    if (jobSkills.length > 0) {
      skillScore = (matchedSkills.length / jobSkills.length) * 70;
    } else {
      skillScore = 50;
    }

    let contextScore = 0;
    const titleTokens = (jobListing.title || "").toLowerCase().split(/\s+/).filter(t => t.length > 2);
    const cvRawLower = (parsedCV.raw || "").toLowerCase();
    
    let matchedTitleTokens = 0;
    titleTokens.forEach(token => {
      if (cvRawLower.includes(token)) matchedTitleTokens++;
    });

    if (titleTokens.length > 0) {
      contextScore = Math.min(30, (matchedTitleTokens / titleTokens.length) * 30);
    } else {
      contextScore = 15;
    }

    const rawTotal = Math.round(skillScore + contextScore);
    const atsScore = Math.min(100, Math.max(5, rawTotal));

    let fitCategory = "Low Fit";
    if (atsScore >= 75) fitCategory = "High Fit";
    else if (atsScore >= 50) fitCategory = "Moderate Fit";

    const recommendations = [];
    if (missingSkills.length > 0) {
      recommendations.push(`Incorporate key required skills into your experience bullets: ${missingSkills.slice(0, 4).join(", ")}.`);
    }
    if (atsScore < 70 && matchedTitleTokens < titleTokens.length) {
      recommendations.push(`Align your headline or professional summary closer to the job title: "${jobListing.title}".`);
    }
    if (parsedCV.experience.length === 0) {
      recommendations.push("Ensure your Markdown CV has a dedicated ## Experience section for deeper AST parsing.");
    }

    return {
      atsScore,
      fitCategory,
      matchedSkills,
      missingSkills,
      candidateStrengths: candidateStrengths.slice(0, 8),
      totalJobSkillsCount: jobSkills.length,
      recommendations
    };
  }
}

if (typeof window !== "undefined") {
  window.XirusGapAnalyzer = XirusGapAnalyzer;
}
