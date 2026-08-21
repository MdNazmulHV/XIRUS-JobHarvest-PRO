/**
 * XIRUS-JobHarvest-PRO - RFC-4180 Compliant CSV Serialization Engine
 * Architecture: Zero-Dependency Client-Side Data Transformer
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

  /**
   * Escape and quote field according to RFC-4180 specification.
   * @param {any} value 
   * @returns {string}
   */
  escapeField(value) {
    if (value === null || value === undefined) {
      return """";
    }

    let stringValue = String(value);

    // Format array or list values into clean semicolon-separated strings
    if (Array.isArray(value)) {
      stringValue = value.join("; ");
    }

    // Normalize line endings to space if internal newlines exist
    stringValue = stringValue.replace(/
||
/g, " ");

    // Check if field requires quoting (contains comma, double quote, newline, or semicolon)
    const requiresQuote = /[",
;]/.test(stringValue);

    if (requiresQuote || stringValue.includes(""")) {
      // Escape internal double quotes by doubling them
      const escaped = stringValue.replace(/"/g, """");
      return `"${escaped}"`;
    }

    return `"${stringValue}"`;
  }

  /**
   * Serialize an array of job records into an RFC-4180 compliant CSV string.
   * @param {Array<Object>} records 
   * @param {Array<string>} customHeaders 
   * @returns {string}
   */
  serialize(records = [], customHeaders = null) {
    const headers = customHeaders || this.defaultHeaders;
    const headerRow = headers.map(h => this.escapeField(h)).join(",");

    if (!Array.isArray(records) || records.length === 0) {
      return headerRow + "
";
    }

    const dataRows = records.map(record => {
      return headers.map(headerKey => {
        const val = record[headerKey] !== undefined ? record[headerKey] : "";
        return this.escapeField(val);
      }).join(",");
    });

    return [headerRow, ...dataRows].join("
") + "
";
  }

  /**
   * Generates a downloadable Blob Data URL for client-side extraction.
   * @param {string} csvContent 
   * @returns {string} Object URL
   */
  createDownloadUrl(csvContent) {
    const blob = new Blob(["﻿" + csvContent], { type: "text/csv;charset=utf-8;" });
    return URL.createObjectURL(blob);
  }
}

if (typeof window !== "undefined") {
  window.XirusCSVEngine = XirusCSVEngine;
}
