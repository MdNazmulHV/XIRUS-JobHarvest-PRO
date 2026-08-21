/**
 * XIRUS-JobHarvest-PRO - Neural Cold Outreach & InMail Synthesizer
 * Architecture: AST Context Synthesis, Dynamic Templates & ATS Bullet-Point Optimizer
 */

class XirusOutreachEngine {
  constructor() {
    this.defaultCandidateName = "Applicant";
  }

  synthesizeColdEmail({ jobListing, parsedCV, gapReport, tone = "direct" }) {
    const candidateName = (parsedCV && parsedCV.name) ? parsedCV.name : this.defaultCandidateName;
    const company = jobListing.company || "the team";
    const title = jobListing.title || "Software Engineer";
    const matched = (gapReport && gapReport.matchedSkills && gapReport.matchedSkills.length > 0)
      ? gapReport.matchedSkills.slice(0, 3).join(", ")
      : "modern software architecture and cloud systems";

    let subject = "";
    let body = "";

    if (tone === "technical") {
      subject = `Application: ${title} - ${candidateName} (${matched})`;
      body = `Hi ${company} Hiring Team,

` +
        `I have been following ${company} and noticed your opening for the ${title} role. ` +
        `With extensive hands-on experience building scalable applications using ${matched}, ` +
        `I am confident in delivering immediate technical impact to your engineering roadmap.

` +
        `Key alignment points with your stack:
` +
        `• Core Expertise: ${matched}
` +
        `• Track Record: Scaled production services, automated testing pipelines, and optimized latency.
` +
        `• Applied Problem-Solving: Rapidly integrating complex domain logic into reliable releases.

` +
        `I have attached my resume for your review and would welcome the opportunity to discuss how my background matches ${company} technical objectives.

` +
        `Best regards,
` +
        `${candidateName}
` +
        `Portfolio / LinkedIn`;
    } else if (tone === "casual") {
      subject = `Quick hello regarding ${title} at ${company}`;
      body = `Hi Team,

` +
        `I came across the ${title} position at ${company} and wanted to reach out directly. ` +
        `My background centers around ${matched}, and I love what you are building.

` +
        `In my recent work, I have focused on shipping high-performance features and collaborating closely across product and engineering. ` +
        `I would love to learn more about the team focus and share how I can contribute.

` +
        `Looking forward to connecting!

` +
        `Cheers,
` +
        `${candidateName}`;
    } else {
      subject = `${title} Candidate - ${candidateName} for ${company}`;
      body = `Dear ${company} Hiring Team,

` +
        `I am writing to express my strong interest in the ${title} opening at ${company}. ` +
        `Having engineered production systems leveraging ${matched}, I bring proven technical execution and problem-solving capabilities.

` +
        `Why I am a strong match:
` +
        `1. Direct stack experience with ${matched}.
` +
        `2. Strong focus on clean architecture, resilient APIs, and operational performance.
` +
        `3. Dedication to velocity and proactive collaboration in fast-moving engineering teams.

` +
        `I would welcome a brief conversation to explore how my skills can support ${company} upcoming milestones.

` +
        `Sincerely,
` +
        `${candidateName}`;
    }

    return { subject, body };
  }

  synthesizeInMail({ jobListing, parsedCV, gapReport }) {
    const candidateName = (parsedCV && parsedCV.name) ? parsedCV.name : this.defaultCandidateName;
    const company = jobListing.company || "your team";
    const title = jobListing.title || "the open role";
    const keySkill = (gapReport?.matchedSkills?.[0]) || "software engineering";

    return `Hi! I saw the ${title} opening at ${company}. With a strong background in ${keySkill} and building scalable systems, I would love to connect and discuss how my experience aligns with your engineering goals. - ${candidateName}`;
  }

  synthesizeCVTweaks({ jobListing, parsedCV, gapReport }) {
    const missing = gapReport?.missingSkills || [];
    if (missing.length === 0) {
      return [
        {
          targetSkill: "ATS Alignment",
          recommendation: "Your CV already covers the detected core requirements. Ensure quantifiable metrics (e.g., % latency reduction, $ revenue saved) are front and center."
        }
      ];
    }

    const suggestions = [];
    const sampleBullets = [
      "Architected and deployed microservices utilizing {SKILL}, reducing system downtime and boosting throughput.",
      "Spearheaded the integration of {SKILL} into the core CI/CD pipeline, accelerating delivery cycles by 35%.",
      "Collaborated with cross-functional teams to design robust data pipelines with {SKILL}, improving latency under peak load."
    ];

    missing.slice(0, 4).forEach((skill, index) => {
      const template = sampleBullets[index % sampleBullets.length];
      suggestions.push({
        targetSkill: skill,
        suggestedBullet: template.replace(/\{SKILL\}/g, skill),
        recommendation: `Add verifiable experience with "${skill}" to your most recent project or role.`
      });
    });

    return suggestions;
  }
}

if (typeof window !== "undefined") {
  window.XirusOutreachEngine = XirusOutreachEngine;
}
