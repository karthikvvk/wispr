/* Modular EB Bill Quick Pay Auto-Fill Demo (removable standalone module).
 * Activated ONLY when the AI returns "hcebflow".
 * Delete this file to remove the prototype flow without breaking the app.
 */
(function () {
  const FORM_URL = "/services/eb-bill-quickpay-form";
  const FORM_DISPLAY_URL = "tn.gov.in/services/eb-bill-quickpay-form";
  const READ_DELAY_MS = 2500; // Imitate AI reading and understanding the form
  const PRE_FILL_WAIT_MS = 1000; // Wait 1s after collecting all answers
  const FIELD_STEP_MS = 700; // Timed delay between filling each form box

  let state = {
    active: false,
    step: "idle", // reading | ask_ebid | ask_method | ask_price | filling
    data: { ebID: "", paymentMethod: "", priceConfirmation: "" },
    waitingResolve: null,
    timers: [],
  };

  function sleep(ms) {
    return new Promise((resolve) => {
      const id = setTimeout(resolve, ms);
      state.timers.push(id);
    });
  }

  function clearAllTimers() {
    while (state.timers.length) clearTimeout(state.timers.pop());
  }

  function renderFormHtml() {
    return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <style>
      * { box-sizing: border-box; margin: 0; }
      html, body {
        min-height: 100%;
        background: #ffffff;
        color: #1f2937;
        font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
      }
      .wrap {
        max-width: 720px;
        margin: 0 auto;
        padding: clamp(20px, 4vw, 40px) clamp(16px, 4vw, 32px) 130px;
      }
      .crumb {
        font-size: 13px;
        color: #6b7280;
        margin-bottom: 18px;
      }
      .crumb span { color: #2563eb; }
      .crumb strong { color: #111827; font-weight: 600; }
      .card {
        border: 1px solid #bfdbfe;
        border-radius: 6px;
        overflow: hidden;
        background: #fff;
      }
      .card-head {
        background: #f8fafc;
        border-bottom: 1px solid #bfdbfe;
        padding: 12px 16px;
        text-align: center;
        color: #b91c1c;
        font-weight: 700;
        font-size: 15px;
      }
      .card-body {
        padding: 20px;
        display: grid;
        gap: 16px;
      }
      .field {
        display: grid;
        gap: 6px;
      }
      label {
        font-size: 13px;
        font-weight: 600;
        color: #374151;
      }
      input, select {
        width: 100%;
        padding: 10px 12px;
        font-size: 14px;
        border: 1px solid #d1d5db;
        border-radius: 6px;
        background: #ffffff;
        color: #111827;
        transition: border-color 0.25s, box-shadow 0.25s, background 0.25s;
      }
      .active-fill {
        border-color: #f59e0b !important;
        box-shadow: 0 0 0 3px rgba(245, 158, 11, 0.22);
        background: #fffbeb !important;
      }
      .done-fill {
        border-color: #16a34a !important;
        background: #f0fdf4 !important;
      }
      .bill-note {
        font-size: 12px;
        color: #4b5563;
      }
      .actions {
        padding-top: 4px;
        display: flex;
        align-items: center;
        gap: 12px;
      }
      button {
        padding: 10px 22px;
        border: 0;
        border-radius: 6px;
        background: #1d4ed8;
        color: #ffffff;
        font-size: 14px;
        font-weight: 600;
        cursor: pointer;
        transition: transform 0.2s, box-shadow 0.2s, background 0.2s;
      }
      button:hover { background: #1e40af; }
      button.ready-submit {
        background: #15803d;
        box-shadow: 0 0 0 4px rgba(21, 128, 61, 0.25);
        transform: scale(1.02);
      }
      .status-banner {
        display: none;
        padding: 10px 12px;
        border-radius: 6px;
        background: #ecfdf5;
        border: 1px solid #a7f3d0;
        color: #065f46;
        font-size: 13px;
        font-weight: 500;
      }
      .status-banner.show { display: block; }
    </style>
  </head>
  <body>
    <div class="wrap">
      <div class="crumb">
        <span>Services</span> &raquo; <span>Online Services</span> &raquo;
        <strong>eb-bill-quickpay-form</strong>
      </div>
      <div class="card">
        <div class="card-head">Energy Department — EB Bill Quick Pay</div>
        <form class="card-body" id="ebForm">
          <div class="field">
            <label for="ebID">EB Consumer ID (ebID)</label>
            <input id="ebID" name="ebID" type="text" placeholder="Enter your EB Consumer Number" />
          </div>
          <div class="field">
            <label for="paymentMethod">Payment Method</label>
            <select id="paymentMethod" name="paymentMethod">
              <option value="">-- Select Payment Method --</option>
              <option value="UPI">UPI</option>
              <option value="Debit Card">Debit Card</option>
              <option value="Credit Card">Credit Card</option>
              <option value="Net Banking">Net Banking</option>
            </select>
          </div>
          <div class="field">
            <label for="priceConfirmation">Price Confirmation (Bill Due: 7000rs)</label>
            <input id="priceConfirmation" name="priceConfirmation" type="text" placeholder="Confirm 7000rs amount" />
            <div class="bill-note">Pending electricity bill amount: &#8377;7,000 (7000rs)</div>
          </div>
          <div class="actions">
            <button type="submit" id="submitBtn">Submit</button>
          </div>
          <div class="status-banner" id="statusMsg"></div>
        </form>
      </div>
    </div>
    <script>
      document.getElementById("ebForm").addEventListener("submit", function (e) {
        e.preventDefault();
        var eb = document.getElementById("ebID").value.trim() || "—";
        var pm = document.getElementById("paymentMethod").value || "—";
        var pr = document.getElementById("priceConfirmation").value.trim() || "—";
        var box = document.getElementById("statusMsg");
        box.textContent = "Payment submitted for EB ID " + eb + " via " + pm + " (" + pr + ").";
        box.classList.add("show");
      });
    <\/script>
  </body>
</html>`;
  }

  function speakAsync(api, text) {
    return new Promise((resolve) => {
      if (!text) return resolve();
      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        resolve();
      };
      const fallbackMs = Math.max(4500, text.length * 95);
      const t = setTimeout(done, fallbackMs);
      state.timers.push(t);
      api.speak(text, () => {
        clearTimeout(t);
        done();
      });
    });
  }

  function waitForUserAnswer(api) {
    return new Promise((resolve) => {
      state.waitingResolve = resolve;
      try {
        api.startListening();
      } catch {
        api.setState("idle", "Tap mic to answer");
      }
    });
  }

  function wordsToDigits(text) {
    const map = {
      zero: "0", oh: "0", o: "0",
      one: "1", two: "2", three: "3", four: "4",
      five: "5", six: "6", seven: "7", eight: "8", nine: "9",
    };
    return text
      .split(/\s+/)
      .map((tok) => {
        const clean = tok.toLowerCase().replace(/[^a-z0-9]/g, "");
        return Object.prototype.hasOwnProperty.call(map, clean) ? map[clean] : tok;
      })
      .join(" ");
  }

  function parseEbId(raw) {
    let s = String(raw || "").trim();
    s = s.replace(
      /\b(?:eb\s+(?:id|number|no)|my|the|consumer|service|account|id|number|no|is|it's|its|please|enter|put)\b/gi,
      " ",
    );
    s = wordsToDigits(s)
      .replace(/\bdouble\s+([a-z0-9])\b/gi, "$1$1")
      .replace(/\btriple\s+([a-z0-9])\b/gi, "$1$1$1");
    const compact = s.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
    return compact.length >= 3 ? compact : "";
  }

  function parsePaymentMethod(raw) {
    const s = String(raw || "").toLowerCase();
    const squashed = s.replace(/[^a-z]/g, "");
    if (
      /\b(?:u\s*\.?\s*p\s*\.?\s*i|you\s+p\s+i|g\s*pay|google\s*pay|phone\s*pe|phone\s*pay|pay\s*tm|bhim|qr)\b/.test(
        s,
      ) ||
      /(?:upi|gpay|googlepay|phonepe|phonepay|paytm|bhim)/.test(squashed)
    ) {
      return "UPI";
    }
    if (/\b(?:debit|atm)\b/.test(s) || squashed.includes("debit")) return "Debit Card";
    if (/\bcredit\b/.test(s) || squashed.includes("credit")) return "Credit Card";
    if (
      /\b(?:net\s*banking|internet\s*banking|online\s*banking|bank\s*transfer)\b/.test(s) ||
      squashed.includes("netbanking")
    ) {
      return "Net Banking";
    }
    if (/\bcard\b/.test(s)) return "Debit Card";
    return "";
  }

  function parsePriceConfirmation(raw) {
    const s = String(raw || "").toLowerCase();
    if (/\b(no|cancel|stop|don't|dont|wrong|not|abort|venda|illai|nahi)\b/.test(s)) {
      return { status: "cancelled" };
    }
    if (
      /\b(yes|yeah|ya|yep|ok|okay|alright|sure|confirm|confirmed|correct|proceed|pay|done|go\s*ahead|do\s*it|7000|7,000|seven\s*thousand|aamam|sari|haan|ha)\b/.test(
        s,
      )
    ) {
      return { status: "confirmed", value: "Confirmed (7000rs)" };
    }
    return { status: "unclear" };
  }

  async function askField(api, stepName, question, parser, retryQuestion) {
    state.step = stepName;
    let promptText = question;
    for (let attempt = 0; attempt < 3; attempt++) {
      if (!state.active) return null;
      api.openPanel(true);
      api.setReply(promptText);
      await speakAsync(api, promptText);
      if (!state.active) return null;
      const transcript = await waitForUserAnswer(api);
      if (!state.active) return null;
      if (/\b(cancel|stop|exit|quit)\b/i.test(transcript) && stepName !== "ask_price") {
        return { cancelled: true };
      }
      const parsed = parser(transcript);
      if (parsed && (!parsed.status || parsed.status !== "unclear")) {
        return parsed;
      }
      promptText = retryQuestion;
    }
    return null;
  }

  async function fillFormTimed(api) {
    const doc = api.site.contentDocument;
    if (!doc) return;
    const ebEl = doc.getElementById("ebID");
    const pmEl = doc.getElementById("paymentMethod");
    const prEl = doc.getElementById("priceConfirmation");
    const btnEl = doc.getElementById("submitBtn");

    state.step = "filling";
    api.setState("thinking", "Filling form…");
    api.setReply("Filling in your details now…");

    // Step 1: Wait 1 sec after all answers are spoken
    await sleep(PRE_FILL_WAIT_MS);
    if (!state.active) return;

    if (ebEl) {
      ebEl.classList.add("active-fill");
      ebEl.focus();
      ebEl.value = state.data.ebID;
      await sleep(FIELD_STEP_MS);
      ebEl.classList.remove("active-fill");
      ebEl.classList.add("done-fill");
    }
    if (!state.active) return;

    if (pmEl) {
      pmEl.classList.add("active-fill");
      pmEl.focus();
      pmEl.value = state.data.paymentMethod;
      await sleep(FIELD_STEP_MS);
      pmEl.classList.remove("active-fill");
      pmEl.classList.add("done-fill");
    }
    if (!state.active) return;

    if (prEl) {
      prEl.classList.add("active-fill");
      prEl.focus();
      prEl.value = state.data.priceConfirmation;
      await sleep(FIELD_STEP_MS);
      prEl.classList.remove("active-fill");
      prEl.classList.add("done-fill");
    }
    if (!state.active) return;

    if (btnEl) {
      btnEl.classList.add("ready-submit");
      btnEl.focus();
    }

    const doneMsg =
      "I have filled your EB ID " +
      state.data.ebID +
      ", payment method " +
      state.data.paymentMethod +
      ", and confirmed 7,000 rupees. Please click Submit to complete the payment.";
    api.setReply(doneMsg);
    await speakAsync(api, doneMsg);
    stopFlow(api, "Form filled — click Submit");
  }

  function stopFlow(api, idleLabel) {
    clearAllTimers();
    state.active = false;
    state.step = "idle";
    state.waitingResolve = null;
    api.setState("idle", idleLabel || "Tap the mic to ask again");
  }

  window.HCEBFlow = {
    isActive: () => state.active,
    onUserSpeech: (transcript) => {
      if (!state.active || !state.waitingResolve) return false;
      const resolve = state.waitingResolve;
      state.waitingResolve = null;
      resolve(transcript);
      return true;
    },
    cancel: (api) => stopFlow(api, "Tap the mic to ask again"),
    start: async (api, initialSpeech) => {
      clearAllTimers();
      state.active = true;
      state.step = "reading";
      state.data = { ebID: "", paymentMethod: "", priceConfirmation: "" };

      // Navigate simulated browser to Services >> Online Services -> eb-bill-quickpay-form
      api.setCurrentPath(FORM_URL);
      api.setBrowserDisplay(FORM_DISPLAY_URL, "EB Bill Quick Pay Form", "https://www.tnebnet.org/awp/TNEB/");
      api.site.srcdoc = renderFormHtml();

      api.openPanel(true);
      api.setState("thinking", "Reading form…");
      const intro = initialSpeech || "Opening the EB bill quick pay form.";
      api.setReply(intro);

      // Imitate AI reading & understanding the loaded form for a few seconds
      await speakAsync(api, intro);
      await sleep(READ_DELAY_MS);
      if (!state.active) return;

      // 1. Ask ebID
      const ebRes = await askField(
        api,
        "ask_ebid",
        "I have read the quick pay form. Please tell me your EB consumer ID.",
        parseEbId,
        "Sorry, I did not catch your EB ID. Please say the digits of your EB consumer number.",
      );
      if (!ebRes || ebRes.cancelled) {
        const msg = "Okay, cancelled the EB bill form filling.";
        api.setReply(msg);
        await speakAsync(api, msg);
        return stopFlow(api);
      }
      state.data.ebID = ebRes;

      // 2. Ask payment method
      const pmRes = await askField(
        api,
        "ask_method",
        "Got it. Which payment method would you like to use: UPI, Debit Card, Credit Card, or Net Banking?",
        parsePaymentMethod,
        "Please say UPI, Debit Card, Credit Card, or Net Banking.",
      );
      if (!pmRes || pmRes.cancelled) {
        const msg = "Okay, cancelled the EB bill form filling.";
        api.setReply(msg);
        await speakAsync(api, msg);
        return stopFlow(api);
      }
      state.data.paymentMethod = pmRes;

      // 3. Ask price confirmation (7000rs)
      const prRes = await askField(
        api,
        "ask_price",
        "Your pending bill amount is 7,000 rupees. Please say confirm or yes to confirm 7,000 rupees.",
        parsePriceConfirmation,
        "Please say yes to confirm 7,000 rupees, or say cancel to stop.",
      );
      if (!prRes || prRes.status === "cancelled") {
        const msg = "Okay, I did not confirm the 7,000 rupees payment and stopped here.";
        api.setReply(msg);
        await speakAsync(api, msg);
        return stopFlow(api);
      }
      state.data.priceConfirmation = prRes.value;

      // 4. Wait 1s, then timed filling of boxes and stop
      await fillFormTimed(api);
    },
  };
})();
