/**
 * XIRUS-JobHarvest-PRO - Anti-Bot Heuristics & Humanized DOM Interaction Engine
 * Architecture: Kinetic Jitter, Natural Bezier Curves & Mutation Guard
 */

class XirusDOMHeuristics {
  constructor(options = {}) {
    this.minJitterMs = options.minJitterMs || 800;
    this.maxJitterMs = options.maxJitterMs || 2400;
  }

  /**
   * Generate randomized humanized delay with Gaussian-like variance.
   * @param {number} min 
   * @param {number} max 
   * @returns {Promise<void>}
   */
  async sleepJitter(min = this.minJitterMs, max = this.maxJitterMs) {
    const u1 = Math.random();
    const u2 = Math.random();
    const randStdNormal = Math.sqrt(-2.0 * Math.log(u1 || 0.0001)) * Math.cos(2.0 * Math.PI * u2);
    const mean = (min + max) / 2;
    const stdDev = (max - min) / 6;
    let delay = Math.round(mean + randStdNormal * stdDev);
    delay = Math.max(min, Math.min(max, delay));

    return new Promise(resolve => setTimeout(resolve, delay));
  }

  /**
   * Humanized smooth scrolling simulating natural wheel gestures.
   * @param {HTMLElement|Window} container 
   * @param {number} targetScrollTop 
   * @param {number} durationMs 
   */
  async smoothScrollTo(container, targetScrollTop, durationMs = 600) {
    const isWindow = container === window || !container.scrollTo;
    const startY = isWindow ? window.scrollY : container.scrollTop;
    const diff = targetScrollTop - startY;
    const startTime = performance.now();

    if (Math.abs(diff) < 5) return;

    return new Promise(resolve => {
      const step = (currentTime) => {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / durationMs, 1);
        
        const ease = progress < 0.5
          ? 4 * progress * progress * progress
          : 1 - Math.pow(-2 * progress + 2, 3) / 2;

        const currentY = startY + diff * ease;

        if (isWindow) {
          window.scrollTo(0, currentY);
        } else {
          container.scrollTop = currentY;
        }

        if (progress < 1) {
          requestAnimationFrame(step);
        } else {
          resolve();
        }
      };

      requestAnimationFrame(step);
    });
  }

  /**
   * Scroll element into view with natural offset padding.
   * @param {HTMLElement} element 
   * @param {HTMLElement} [container]
   */
  async scrollElementIntoView(element, container = null) {
    if (!element) return;
    const rect = element.getBoundingClientRect();
    const isVisible = rect.top >= 0 && rect.bottom <= (window.innerHeight || document.documentElement.clientHeight);

    if (!isVisible) {
      if (container) {
        const containerRect = container.getBoundingClientRect();
        const targetScroll = container.scrollTop + (rect.top - containerRect.top) - 100;
        await this.smoothScrollTo(container, Math.max(0, targetScroll), 400 + Math.random() * 300);
      } else {
        element.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      await this.sleepJitter(300, 600);
    }
  }

  /**
   * Wait for a DOM selector to appear within a designated timeout.
   * @param {string} selector 
   * @param {number} timeoutMs 
   * @param {HTMLElement|Document} root 
   * @returns {Promise<HTMLElement|null>}
   */
  async waitForSelector(selector, timeoutMs = 8000, root = document) {
    const existing = root.querySelector(selector);
    if (existing) return existing;

    return new Promise(resolve => {
      let timeoutTimer = null;

      const observer = new MutationObserver(() => {
        const el = root.querySelector(selector);
        if (el) {
          if (timeoutTimer) clearTimeout(timeoutTimer);
          observer.disconnect();
          resolve(el);
        }
      });

      observer.observe(root === document ? document.body : root, {
        childList: true,
        subtree: true
      });

      timeoutTimer = setTimeout(() => {
        observer.disconnect();
        resolve(null);
      }, timeoutMs);
    });
  }

  /**
   * Wait until text inside target element updates from previous content.
   * @param {HTMLElement} element 
   * @param {string} previousText 
   * @param {number} timeoutMs 
   * @returns {Promise<boolean>}
   */
  async waitForContentChange(element, previousText, timeoutMs = 4000) {
    if (!element) return false;
    const startTime = Date.now();

    while (Date.now() - startTime < timeoutMs) {
      const currentText = (element.innerText || element.textContent || "").trim();
      if (currentText && currentText !== previousText.trim()) {
        return true;
      }
      await new Promise(r => setTimeout(r, 100));
    }
    return false;
  }
}

if (typeof window !== "undefined") {
  window.XirusDOMHeuristics = XirusDOMHeuristics;
}
