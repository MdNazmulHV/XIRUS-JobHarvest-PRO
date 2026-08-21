/**
 * XIRUS-JobHarvest-PRO - Cyberpunk Shadow-DOM HUD Stylesheet
 * Aesthetic: Synthwave Dark (#050505), Neon Cyan (#00F2FE), Laser Magenta (#FE007F)
 */

class XirusHUDStyles {
  static getCSS() {
    return `
      :host {
        all: initial;
        font-family: "JetBrains Mono", "Fira Code", "Courier New", Courier, monospace;
        color: #E0E6ED;
        font-size: 12px;
        line-height: 1.4;
        box-sizing: border-box;
        z-index: 2147483647;
      }

      *, *::before, *::after {
        box-sizing: inherit;
        margin: 0;
        padding: 0;
      }

      .xirus-hud-root {
        position: fixed;
        bottom: 24px;
        right: 24px;
        width: 480px;
        max-width: 95vw;
        max-height: 90vh;
        background: #050505;
        border: 1px solid #00F2FE;
        box-shadow: 0 0 20px rgba(0, 242, 254, 0.25), 0 0 40px rgba(254, 0, 127, 0.15), inset 0 0 15px rgba(0, 242, 254, 0.05);
        border-radius: 4px;
        display: flex;
        flex-direction: column;
        overflow: hidden;
        z-index: 2147483647;
        backdrop-filter: blur(12px);
        transition: height 0.2s ease, opacity 0.2s ease;
      }

      /* CRT Scanline and Grid Overlay */
      .xirus-hud-root::before {
        content: " ";
        display: block;
        position: absolute;
        top: 0; left: 0; bottom: 0; right: 0;
        background: linear-gradient(rgba(18, 16, 16, 0) 50%, rgba(0, 0, 0, 0.25) 50%), linear-gradient(90deg, rgba(255, 0, 0, 0.03), rgba(0, 255, 0, 0.01), rgba(0, 255, 0, 0.03));
        background-size: 100% 2px, 3px 100%;
        pointer-events: none;
        z-index: 10;
        opacity: 0.6;
      }

      /* Draggable Header / Titlebar */
      .xirus-titlebar {
        background: linear-gradient(90deg, #0A0A0F, #12101A);
        border-bottom: 1px solid #FE007F;
        padding: 8px 12px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        cursor: grab;
        user-select: none;
      }

      .xirus-titlebar:active {
        cursor: grabbing;
      }

      .xirus-brand {
        display: flex;
        align-items: center;
        gap: 8px;
      }

      .xirus-brand-icon {
        width: 14px;
        height: 14px;
        background: #00F2FE;
        border-radius: 2px;
        box-shadow: 0 0 8px #00F2FE;
      }

      .xirus-brand-title {
        font-weight: 800;
        font-size: 13px;
        letter-spacing: 1px;
        background: linear-gradient(90deg, #00F2FE, #FE007F);
        -webkit-background-clip: text;
        -webkit-text-fill-color: transparent;
        text-transform: uppercase;
      }

      .xirus-window-controls {
        display: flex;
        gap: 6px;
      }

      .xirus-btn-ctrl {
        background: transparent;
        border: 1px solid #333;
        color: #888;
        font-size: 10px;
        width: 18px;
        height: 18px;
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        border-radius: 2px;
        transition: all 0.15s ease;
      }

      .xirus-btn-ctrl:hover {
        border-color: #00F2FE;
        color: #00F2FE;
        box-shadow: 0 0 6px rgba(0, 242, 254, 0.4);
      }

      .xirus-btn-ctrl.close:hover {
        border-color: #FE007F;
        color: #FE007F;
        box-shadow: 0 0 6px rgba(254, 0, 127, 0.4);
      }

      /* Navigation Tabs */
      .xirus-tabs {
        display: flex;
        border-bottom: 1px solid #1A1A24;
        background: #07070B;
      }

      .xirus-tab {
        flex: 1;
        text-align: center;
        padding: 8px 4px;
        font-size: 10px;
        font-weight: 700;
        letter-spacing: 0.5px;
        text-transform: uppercase;
        color: #666;
        cursor: pointer;
        border-bottom: 2px solid transparent;
        transition: all 0.2s ease;
      }

      .xirus-tab:hover {
        color: #00F2FE;
      }

      .xirus-tab.active {
        color: #00F2FE;
        border-bottom-color: #00F2FE;
        background: rgba(0, 242, 254, 0.04);
      }

      /* HUD Body & Scrollable Content */
      .xirus-body {
        padding: 12px;
        overflow-y: auto;
        max-height: calc(90vh - 85px);
        display: flex;
        flex-direction: column;
        gap: 12px;
      }

      .xirus-body::-webkit-scrollbar {
        width: 4px;
      }

      .xirus-body::-webkit-scrollbar-thumb {
        background: #222;
        border-radius: 2px;
      }

      .xirus-body::-webkit-scrollbar-thumb:hover {
        background: #00F2FE;
      }

      /* Section & Panels */
      .xirus-panel {
        display: none;
        flex-direction: column;
        gap: 10px;
      }

      .xirus-panel.active {
        display: flex;
      }

      .xirus-card {
        background: #0A0A0F;
        border: 1px solid #181824;
        padding: 10px;
        border-radius: 3px;
        display: flex;
        flex-direction: column;
        gap: 8px;
      }

      .xirus-card-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        font-size: 11px;
        font-weight: 700;
        color: #00F2FE;
        text-transform: uppercase;
        letter-spacing: 0.5px;
      }

      /* Status Badge */
      .xirus-badge {
        padding: 2px 6px;
        border-radius: 2px;
        font-size: 9px;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.5px;
      }

      .xirus-badge.cyan {
        background: rgba(0, 242, 254, 0.1);
        border: 1px solid #00F2FE;
        color: #00F2FE;
      }

      .xirus-badge.magenta {
        background: rgba(254, 0, 127, 0.1);
        border: 1px solid #FE007F;
        color: #FE007F;
      }

      .xirus-badge.green {
        background: rgba(0, 255, 128, 0.1);
        border: 1px solid #00FF80;
        color: #00FF80;
      }

      /* Buttons */
      .xirus-btn {
        background: #0D0D14;
        border: 1px solid #00F2FE;
        color: #00F2FE;
        padding: 8px 12px;
        font-family: inherit;
        font-size: 11px;
        font-weight: 700;
        letter-spacing: 0.5px;
        text-transform: uppercase;
        cursor: pointer;
        border-radius: 2px;
        transition: all 0.2s ease;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
      }

      .xirus-btn:hover {
        background: #00F2FE;
        color: #050505;
        box-shadow: 0 0 12px rgba(0, 242, 254, 0.5);
      }

      .xirus-btn.secondary {
        border-color: #FE007F;
        color: #FE007F;
      }

      .xirus-btn.secondary:hover {
        background: #FE007F;
        color: #050505;
        box-shadow: 0 0 12px rgba(254, 0, 127, 0.5);
      }

      .xirus-btn.disabled {
        opacity: 0.4;
        pointer-events: none;
        border-color: #444;
        color: #666;
      }

      /* Form Elements */
      .xirus-input, .xirus-select, .xirus-textarea {
        background: #07070A;
        border: 1px solid #222;
        color: #FFF;
        font-family: inherit;
        font-size: 11px;
        padding: 6px 8px;
        border-radius: 2px;
        outline: none;
        width: 100%;
        transition: border-color 0.2s ease;
      }

      .xirus-input:focus, .xirus-select:focus, .xirus-textarea:focus {
        border-color: #00F2FE;
        box-shadow: 0 0 8px rgba(0, 242, 254, 0.2);
      }

      .xirus-textarea {
        resize: vertical;
        min-height: 80px;
      }

      /* Progress Bar */
      .xirus-progress-container {
        width: 100%;
        height: 6px;
        background: #111;
        border-radius: 2px;
        overflow: hidden;
        border: 1px solid #222;
      }

      .xirus-progress-bar {
        height: 100%;
        width: 0%;
        background: linear-gradient(90deg, #00F2FE, #FE007F);
        transition: width 0.3s ease;
        box-shadow: 0 0 8px #00F2FE;
      }

      /* Drag and Drop Zone */
      .xirus-dropzone {
        border: 2px dashed #222;
        border-radius: 4px;
        padding: 16px;
        text-align: center;
        cursor: pointer;
        transition: all 0.2s ease;
        background: rgba(255, 255, 255, 0.01);
      }

      .xirus-dropzone:hover, .xirus-dropzone.dragover {
        border-color: #00F2FE;
        background: rgba(0, 242, 254, 0.05);
      }

      /* Tag Cloud */
      .xirus-tag-container {
        display: flex;
        flex-wrap: wrap;
        gap: 4px;
      }

      .xirus-tag {
        font-size: 10px;
        padding: 2px 6px;
        border-radius: 2px;
        background: #12121A;
        border: 1px solid #282838;
      }

      .xirus-tag.match {
        border-color: #00F2FE;
        color: #00F2FE;
      }

      .xirus-tag.miss {
        border-color: #FE007F;
        color: #FE007F;
      }

      /* Output Pre / Code Viewer */
      .xirus-output-box {
        background: #040406;
        border: 1px solid #1A1A26;
        padding: 8px;
        border-radius: 2px;
        font-size: 11px;
        max-height: 180px;
        overflow-y: auto;
        white-space: pre-wrap;
        word-break: break-word;
        color: #C0C8D2;
      }

      .xirus-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }

      .xirus-stat-number {
        font-size: 20px;
        font-weight: 800;
        color: #00F2FE;
      }
    `;
  }
}

if (typeof window !== "undefined") {
  window.XirusHUDStyles = XirusHUDStyles;
}
