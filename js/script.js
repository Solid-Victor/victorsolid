const root = document.documentElement;
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
document.body.classList.add("js-ready");

// Use the visitor's system preference unless they have explicitly chosen a theme.
const themeButton = document.querySelector(".theme-toggle");
const themeColorMeta = document.querySelector('meta[name="theme-color"]');
const storedTheme = (() => {
  try {
    return window.localStorage.getItem("victor-theme");
  } catch {
    return null;
  }
})();

function setTheme(theme) {
  root.dataset.theme = theme;
  const isDark = theme === "dark";
  themeButton.setAttribute("aria-label", `Switch to ${isDark ? "light" : "dark"} theme`);
  themeColorMeta.setAttribute("content", isDark ? "#151514" : "#f6f4ef");
}

const colorScheme = window.matchMedia("(prefers-color-scheme: dark)");
setTheme(storedTheme || (colorScheme.matches ? "dark" : "light"));
colorScheme.addEventListener?.("change", (event) => {
  if (!storedTheme) setTheme(event.matches ? "dark" : "light");
});
themeButton.addEventListener("click", () => {
  const nextTheme = root.dataset.theme === "dark" ? "light" : "dark";
  setTheme(nextTheme);
  try {
    window.localStorage.setItem("victor-theme", nextTheme);
  } catch {
    // The theme still changes for this visit if storage is unavailable.
  }
});

// Mobile navigation stays keyboard friendly and closes after choosing a section.
const menuButton = document.querySelector(".menu-toggle");
const siteNav = document.querySelector(".site-nav");

function closeMenu() {
  menuButton.setAttribute("aria-expanded", "false");
  menuButton.setAttribute("aria-label", "Open navigation");
  siteNav.classList.remove("is-open");
}

menuButton.addEventListener("click", () => {
  const isOpen = menuButton.getAttribute("aria-expanded") === "true";
  menuButton.setAttribute("aria-expanded", String(!isOpen));
  menuButton.setAttribute("aria-label", isOpen ? "Open navigation" : "Close navigation");
  siteNav.classList.toggle("is-open", !isOpen);
});

siteNav.querySelectorAll("a").forEach((link) => link.addEventListener("click", closeMenu));
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") closeMenu();
});

// Highlight the section that is currently in view.
const navLinks = [...document.querySelectorAll(".nav-link")];
const observedSections = navLinks
  .map((link) => document.querySelector(link.getAttribute("href")))
  .filter(Boolean);

if ("IntersectionObserver" in window) {
  const sectionObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      navLinks.forEach((link) => {
        const isCurrent = link.getAttribute("href") === `#${entry.target.id}`;
        link.classList.toggle("is-active", isCurrent);
        if (isCurrent) link.setAttribute("aria-current", "page");
        else link.removeAttribute("aria-current");
      });
    });
  }, { rootMargin: "-25% 0px -62% 0px", threshold: 0 });

  observedSections.forEach((section) => sectionObserver.observe(section));
}

// Reveal content only when it enters view.
const revealItems = document.querySelectorAll(".reveal");
if ("IntersectionObserver" in window && !reducedMotion.matches) {
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-visible");
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.14 });

  revealItems.forEach((item) => revealObserver.observe(item));
} else {
  revealItems.forEach((item) => item.classList.add("is-visible"));
}

// Cycle through the live portfolio's roles with a handwritten typing effect.
const roleRotator = document.querySelector("#rotating-role");
if (roleRotator && !reducedMotion.matches) {
  const roles = ["Web Developer", "Web Designer", "Programmer", "Graphic Designer", "Full-Stack Developer", "Mobile App Developer", "AI Engineer"];
  let roleIndex = 0;
  let characterIndex = roles[0].length;
  let deleting = true;

  function typeRole() {
    const role = roles[roleIndex];
    characterIndex += deleting ? -1 : 1;
    roleRotator.textContent = role.slice(0, characterIndex);

    if (!deleting && characterIndex === role.length) {
      deleting = true;
      window.setTimeout(typeRole, 1450);
      return;
    }
    if (deleting && characterIndex === 0) {
      deleting = false;
      roleIndex = (roleIndex + 1) % roles.length;
      window.setTimeout(typeRole, 260);
      return;
    }
    window.setTimeout(typeRole, deleting ? 48 : 92);
  }

  window.setTimeout(typeRole, 1700);
}

// Portfolio filters use the project categories.
const filterButtons = document.querySelectorAll(".filter-chip");
const projectCards = [...document.querySelectorAll(".project-card")];
const portfolioCount = document.querySelector(".portfolio-count");

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const filter = button.dataset.filter;
    filterButtons.forEach((item) => {
      const selected = item === button;
      item.classList.toggle("is-selected", selected);
      item.setAttribute("aria-pressed", String(selected));
    });

    let visibleCount = 0;
    projectCards.forEach((card) => {
      const visible = filter === "all" || card.dataset.category === filter;
      card.classList.toggle("is-filtered-out", !visible);
      if (visible) visibleCount += 1;
    });
    portfolioCount.textContent = `${visibleCount} ${visibleCount === 1 ? "project" : "projects"}`;
  });
});

// Native dialog provides an accessible, dependency-free project detail view.
const projectDialog = document.querySelector(".project-dialog");
const dialogImage = projectDialog.querySelector(".dialog-image");
const dialogTitle = projectDialog.querySelector("#dialog-title");
const dialogCategory = projectDialog.querySelector(".dialog-category");
const dialogDescription = projectDialog.querySelector(".dialog-description");
const dialogTags = projectDialog.querySelector(".dialog-tags");

projectCards.forEach((card) => {
  card.querySelector(".project-open").addEventListener("click", () => {
    dialogImage.src = card.dataset.image;
    dialogImage.alt = card.dataset.imageAlt;
    dialogTitle.textContent = card.dataset.title;
    dialogCategory.textContent = card.dataset.categoryLabel;
    dialogDescription.textContent = card.dataset.description;
    dialogTags.textContent = card.dataset.tags;
    projectDialog.showModal();
  });
});

projectDialog.querySelector(".dialog-close").addEventListener("click", () => projectDialog.close());
projectDialog.addEventListener("click", (event) => {
  if (event.target === projectDialog) projectDialog.close();
});

// Validate client-side, then send the note through FormSubmit's AJAX endpoint.
const contactForm = document.querySelector("#contact-form");
const formStatus = document.querySelector("#form-status");
const submitButton = contactForm.querySelector(".form-submit");
const submitLabel = contactForm.querySelector(".submit-label");
const formFields = [...contactForm.querySelectorAll("input, textarea")];

formFields.forEach((field) => {
  field.addEventListener("input", () => {
    field.setAttribute("aria-invalid", String(!field.validity.valid));
  });
});

contactForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const firstInvalid = formFields.find((field) => !field.validity.valid);
  if (firstInvalid) {
    firstInvalid.setAttribute("aria-invalid", "true");
    formStatus.classList.add("is-error");
    formStatus.textContent = "Please check the highlighted fields and try again.";
    firstInvalid.focus();
    return;
  }

  submitButton.disabled = true;
  submitButton.classList.add("is-loading");
  submitLabel.textContent = "Sending note…";
  formStatus.classList.remove("is-error");
  formStatus.textContent = "Sending your project note…";

  const fields = new FormData(contactForm);
  const payload = Object.fromEntries(fields.entries());
  payload._subject = `Project inquiry: ${fields.get("subject")}`;
  payload._replyto = fields.get("email");
  payload._template = "table";

  fetch("https://formsubmit.co/ajax/victorcontents@gmail.com", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(payload),
  })
    .then(async (response) => {
      const result = await response.json().catch(() => null);
      if (!response.ok || !(result?.success === true || result?.success === "true")) {
        const serviceMessage = typeof result?.message === "string" ? result.message : "";
        throw new Error(serviceMessage || "The email service did not accept the message. Check for an activation email, then try again.");
      }

      contactForm.reset();
      formFields.forEach((field) => field.removeAttribute("aria-invalid"));
      formStatus.classList.remove("is-error");
      formStatus.textContent = "Thanks — your project note has been sent.";
    })
    .catch((error) => {
      formStatus.classList.add("is-error");
      formStatus.textContent = error.message === "Failed to fetch"
        ? "Could not reach the email service. Check your connection and try again, or email Victor directly."
        : error.message || "Something went wrong. Please try again or email Victor directly.";
    })
    .finally(() => {
      submitButton.disabled = false;
      submitButton.classList.remove("is-loading");
      submitLabel.textContent = "Send project note";
    });
});

document.querySelector("#current-year").textContent = new Date().getFullYear();
