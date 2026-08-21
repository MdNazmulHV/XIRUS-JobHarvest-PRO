/**
 * XIRUS-JobHarvest-PRO - RFC-4180 Compliant CSV Serialization Engine
 */

class XirusCSVEngine {
  constructor() {
    this.defaultHeaders = [
      "job_id",
      "platform",
      "title",
      "company",
      "location",
      "salary",
      "employment_type",
      "skills",
      "responsibilities",
      "apply_url",
      "match_score",
      "harvest_timestamp"
    ];
  }

  escapeField(value) {
    if (value === null || value === undefined) {
      return "\"\"";
    }

    let stringValue = String(value);

    if (Array.isArray(value)) {
      stringValue = value.join("; ");
    }

    stringValue = stringValue.replace(/\r\n|\r|\n/g, " ");

    const requiresQuote = /[",\n\r;]/.test(stringValue);
    if (requiresQuote || stringValue.includes("\"")) {
      const escaped = stringValue.replace(/"/g, "\"\"");
      return `"${escaped}"`;
    }

    return `"${stringValue}"`;
  }

  serialize(records = [], customHeaders = null) {
    const headers = customHeaders || this.defaultHeaders;
    const headerRow = headers.map(h => this.escapeField(h)).join(",");

    if (!Array.isArray(records) || records.length === 0) {
      return headerRow + "\r\n";
    }

    const dataRows = records.map(record => {
      return headers.map(headerKey => {
        const val = record[headerKey] !== undefined ? record[headerKey] : "";
        return this.escapeField(val);
      }).join(",");
    });

    return [headerRow, ...dataRows].join("\r\n") + "\r\n";
  }

  createDownloadUrl(csvContent) {
    const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
    return URL.createObjectURL(blob);
  }
}

if (typeof window !== "undefined") {
  window.XirusCSVEngine = XirusCSVEngine;
}
