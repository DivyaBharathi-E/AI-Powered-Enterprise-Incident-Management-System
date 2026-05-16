const axios = require("axios");

// Smart AI — Rule-based engine with Ollama upgrade support
// Works instantly offline, no API key, no download needed

const RULES = {
  CRITICAL: {
    keywords: [
      "system crash", "server down", "database down", "db down",
      "payment failure", "payment failed", "security breach", "data breach",
      "production down", "outage", "not responding", "500 error", "crash",
      "total failure", "complete failure", "all services", "no one can",
      "breach", "hacked", "ransomware", "data loss", "corrupted", "down"
    ],
    weight: 4
  },
  HIGH: {
    keywords: [
      "api slow", "timeout", "memory leak", "cpu high", "disk full",
      "network issue", "latency", "slow response", "degraded", "overloaded",
      "high memory", "unresponsive", "connection refused", "service unavailable",
      "503", "502", "queue full", "performance issue", "spike", "slow"
    ],
    weight: 3
  },
  MEDIUM: {
    keywords: [
      "bug", "ui issue", "display issue", "not showing", "broken",
      "minor error", "incorrect", "wrong", "misaligned", "overlap",
      "label", "button", "page", "form", "field", "rendering", "layout",
      "404", "missing data", "not loading", "error"
    ],
    weight: 2
  },
  LOW: {
    keywords: [
      "suggestion", "improvement", "enhancement", "cosmetic", "color",
      "font", "style", "dark mode", "feature request", "nice to have",
      "typo", "grammar", "spacing", "padding", "margin", "icon"
    ],
    weight: 1
  }
};

function analyzeWithRules(title, description) {
  const text = `${title} ${description}`.toLowerCase();
  const scores = { CRITICAL: 0, HIGH: 0, MEDIUM: 0, LOW: 0 };
  const matched = { CRITICAL: [], HIGH: [], MEDIUM: [], LOW: [] };

  for (const [severity, rule] of Object.entries(RULES)) {
    for (const keyword of rule.keywords) {
      if (text.includes(keyword)) {
        scores[severity] += rule.weight;
        matched[severity].push(keyword);
      }
    }
  }

  let topSeverity = "MEDIUM";
  let topScore = 0;
  for (const [severity, score] of Object.entries(scores)) {
    if (score > topScore) { topScore = score; topSeverity = severity; }
  }

  const totalScore = Object.values(scores).reduce((a, b) => a + b, 0);
  const confidence = totalScore > 0
    ? Math.min(95, Math.round((topScore / totalScore) * 100))
    : 50;

  const reasons = {
    CRITICAL: `Critical incident — "${title}" indicates a major system failure requiring immediate action.`,
    HIGH: `High priority — "${title}" shows significant performance or availability degradation.`,
    MEDIUM: `Medium severity — "${title}" is a functional issue that needs attention.`,
    LOW: `Low priority — "${title}" is a minor or cosmetic issue.`
  };

  return {
    severity: topSeverity,
    confidence,
    matchedKeywords: matched[topSeverity],
    reason: reasons[topSeverity]
  };
}

async function predictSeverity(title, description) {
  try {
    // Try Ollama first (if running)
    const response = await axios.post("http://localhost:11434/api/generate", {
      model: "llama3.2:1b",
      prompt: `Analyze this IT incident. Reply ONLY with JSON.
Title: ${title}
Description: ${description}
Return: {"severity":"CRITICAL","confidence":90,"matchedKeywords":["crash"],"reason":"explanation"}
Severity must be one of: CRITICAL, HIGH, MEDIUM, LOW`,
      stream: false
    }, { timeout: 10000 }); // 10 second timeout

    const text = response.data.response.trim();
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error("No JSON in response");

    const result = JSON.parse(jsonMatch[0]);
    console.log(`🤖 Ollama AI: ${result.severity} (${result.confidence}%)`);
    return result;

  } catch (err) {
    // Fallback to rule-based engine
    const result = analyzeWithRules(title, description);
    console.log(`🧠 Rule AI: ${result.severity} (${result.confidence}%)`);
    return result;
  }
}

module.exports = { predictSeverity };
