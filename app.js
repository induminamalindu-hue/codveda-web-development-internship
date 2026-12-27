const DRAFT_KEY = "codveda_task3_draft_v1";

// 1. Accessible Dropdown Controller
const dropdown = document.querySelector("[data-dropdown]");
const trackReadout = document.getElementById("active-track-readout");

if (dropdown) {
  const trigger = dropdown.querySelector(".dropdown-trigger");
  const menu = dropdown.querySelector(".dropdown-menu");
  const label = dropdown.querySelector("[data-dropdown-label]");
  const items = [...menu.querySelectorAll(".dropdown-item")];

  const setOpen = (open) => {
    trigger.setAttribute("aria-expanded", String(open));
    menu.hidden = !open;
    if (open) items.find((i) => i.classList.contains("is-selected"))?.focus();
  };

  trigger.addEventListener("click", (e) => {
    e.stopPropagation();
    const next = trigger.getAttribute("aria-expanded") !== "true";
    setOpen(next);
  });

  menu.addEventListener("click", (e) => {
    const item = e.target.closest(".dropdown-item");
    if (!item) return;
    const value = item.dataset.value;

    items.forEach((btn) => {
      const active = btn === item;
      btn.classList.toggle("is-selected", active);
      btn.setAttribute("aria-checked", String(active));
    });

    label.textContent = value;
    if (trackReadout) trackReadout.textContent = value;
    saveDraft();
    setOpen(false);
    trigger.focus();
  });

  document.addEventListener("click", (e) => {
    if (!dropdown.contains(e.target)) setOpen(false);
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && trigger.getAttribute("aria-expanded") === "true") {
      setOpen(false);
      trigger.focus();
    }
  });
}

// 2. Modal Controller with Focus Restoration
let lastFocused = null;
const openModal = (id) => {
  const backdrop = document.getElementById(id);
  if (!backdrop) return;
  lastFocused = document.activeElement;
  backdrop.hidden = false;
  document.body.style.overflow = "hidden";
  backdrop.querySelector("[data-close-modal]")?.focus();
};

const closeModal = (backdrop) => {
  if (!backdrop || backdrop.hidden) return;
  backdrop.hidden = true;
  document.body.style.overflow = "";
  lastFocused?.focus();
};

document.addEventListener("click", (e) => {
  const openBtn = e.target.closest("[data-open-modal]");
  if (openBtn) openModal(openBtn.dataset.openModal);

  const closeBtn = e.target.closest("[data-close-modal]");
  if (closeBtn) closeModal(closeBtn.closest(".modal-backdrop"));

  if (e.target.classList?.contains("modal-backdrop")) closeModal(e.target);
});

document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  const openBackdrop = document.querySelector(".modal-backdrop:not([hidden])");
  if (openBackdrop) closeModal(openBackdrop);
});

// 3. Form Validation + Draft Persistence
const form = document.getElementById("inquiry-form");
const summaryInput = document.getElementById("summary");
const summaryCounter = document.getElementById("summary-counter");
const formStatus = document.getElementById("form-status");
const submissionsList = document.getElementById("submissions-list");
const submissionCount = document.getElementById("submission-count");
const clearDraftBtn = document.getElementById("clear-draft");

const validators = {
  fullName: (v) => (v.trim().length < 2 ? "Enter at least 2 characters." : ""),
  email: (v) =>
    /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? "" : "Enter a valid email address.",
  engagement: (v) => (!v ? "Choose an engagement type." : ""),
  timeline: (v) => {
    const n = Number(v);
    return Number.isInteger(n) && n >= 1 && n <= 52 ? "" : "Enter 1 to 52 weeks.";
  },
  summary: (v) => {
    const len = v.trim().length;
    if (len < 20) return `Add ${20 - len} more characters for scope clarity.`;
    if (len > 500) return "Keep notes under 500 characters.";
    return "";
  },
  consent: (_, el) => (el.checked ? "" : "Confirmation is required before submit."),
};

const setFieldState = (field, message) => {
  const errorEl = document.querySelector(`[data-error-for="${field.name}"]`);
  if (errorEl) errorEl.textContent = message;

  if (field.type !== "checkbox") {
    field.classList.toggle("is-invalid", Boolean(message));
    field.classList.toggle("is-valid", !message && Boolean(field.value.trim()));
  }
  return !message;
};

const validateField = (field) => {
  const fn = validators[field.name];
  if (!fn) return true;
  return setFieldState(field, fn(field.value, field));
};

const updateCounter = () => {
  if (!summaryInput || !summaryCounter) return;
  summaryCounter.textContent = `${summaryInput.value.length} / 500`;
};

const saveDraft = () => {
  if (!form) return;
  const data = Object.fromEntries(new FormData(form).entries());
  data.track = trackReadout?.textContent || "Full-Stack Web";
  data.consent = Boolean(form.elements.consent?.checked);
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota / private mode errors
  }
};

const loadDraft = () => {
  if (!form) return;
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return;
    const data = JSON.parse(raw);
    for (const [key, val] of Object.entries(data)) {
      const el = form.elements[key];
      if (!el) continue;
      if (el.type === "checkbox") el.checked = Boolean(val);
      else el.value = val;
    }
    if (data.track && trackReadout) {
      trackReadout.textContent = data.track;
      const label = document.querySelector("[data-dropdown-label]");
      if (label) label.textContent = data.track;
    }
  } catch {
    // Ignore malformed draft
  }
  updateCounter();
};

let submittedTotal = 0;

const appendSubmission = (entry) => {
  submissionsList.querySelector(".empty-state")?.remove();

  const card = document.createElement("article");
  card.className = "submission-card";

  const meta = document.createElement("div");
  meta.className = "submission-meta";
  const left = document.createElement("span");
  left.textContent = `${entry.track} • ${entry.engagement} • ${entry.timeline}w`;
  const right = document.createElement("span");
  right.textContent = entry.time;
  meta.append(left, right);

  const title = document.createElement("div");
  title.className = "submission-title";
  title.textContent = `${entry.fullName} (${entry.email})`;

  const notes = document.createElement("p");
  notes.textContent = entry.summary;

  card.append(meta, title, notes);
  submissionsList.prepend(card);

  submittedTotal += 1;
  if (submissionCount) submissionCount.textContent = String(submittedTotal);
};

if (form) {
  loadDraft();

  form.addEventListener("input", (e) => {
    const target = e.target;
    if (!(target instanceof HTMLElement) || !target.name) return;
    if (target === summaryInput) updateCounter();
    if (target.classList.contains("is-invalid")) validateField(target);
    saveDraft();
  });

  form.addEventListener("change", (e) => {
    const target = e.target;
    if (!(target instanceof HTMLElement) || !target.name) return;
    validateField(target);
    saveDraft();
  });

  form.addEventListener("focusout", (e) => {
    const target = e.target;
    if (!(target instanceof HTMLElement) || !target.name) return;
    validateField(target);
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const fields = [...form.elements].filter((el) => el.name && validators[el.name]);
    const allValid = fields.map(validateField).every(Boolean);

    if (!allValid) {
      formStatus.textContent = "Fix highlighted fields before submitting.";
      formStatus.classList.add("is-error");
      form.querySelector(".is-invalid, input:invalid, select:invalid, textarea:invalid")?.focus();
      return;
    }

    const fd = new FormData(form);
    appendSubmission({
      track: trackReadout?.textContent || "Full-Stack Web",
      fullName: String(fd.get("fullName")).trim(),
      email: String(fd.get("email")).trim(),
      engagement: String(fd.get("engagement")),
      timeline: String(fd.get("timeline")),
      summary: String(fd.get("summary")).trim(),
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    });

    form.reset();
    fields.forEach((f) => f.classList.remove("is-valid", "is-invalid"));
    updateCounter();
    localStorage.removeItem(DRAFT_KEY);
    formStatus.textContent = "Validated and added to session log.";
    formStatus.classList.remove("is-error");
  });

  clearDraftBtn?.addEventListener("click", () => {
    form.reset();
    [...form.elements].forEach((f) => f.classList.remove("is-valid", "is-invalid"));
    document.querySelectorAll("[data-error-for]").forEach((el) => {
      el.textContent = "";
    });
    localStorage.removeItem(DRAFT_KEY);
    updateCounter();
    formStatus.textContent = "Draft cleared.";
    formStatus.classList.remove("is-error");
  });
}