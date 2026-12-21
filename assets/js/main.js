/* =================================================================
   FEMMETALITY — Interaktionen
   ----------------------------------------------------------------
   ► BUCHUNGSLINK ÄNDERN: zentral im <head> der index.html bei
     BUCHUNGS_LINK pflegen. Alle Buttons mit data-booking (Nav, Hero,
     Mobile-Menü, CTA-Block) nutzen ihn automatisch — ebenso die
     Erstgespräch-Buttons im Angebote-Abschnitt.
   ================================================================= */

// Greift auf die zentrale Konfiguration aus dem <head> zu; Fallback: Anker zum Kontakt.
const BOOKING_URL = (typeof BUCHUNGS_LINK !== "undefined") ? BUCHUNGS_LINK : "#kontakt";

document.addEventListener("DOMContentLoaded", () => {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---- Buchungslinks setzen ------------------------------------ */
  document.querySelectorAll("[data-booking]").forEach((el) => {
    el.setAttribute("href", BOOKING_URL);
    if (/^https?:/i.test(BOOKING_URL)) {
      el.setAttribute("target", "_blank");
      el.setAttribute("rel", "noopener noreferrer");
    }
  });

  /* ---- Jahr im Footer ------------------------------------------ */
  const yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* ---- Sticky-Nav: Zustand beim Scrollen ----------------------- */
  const nav = document.getElementById("nav");
  const onScroll = () => {
    if (window.scrollY > 40) nav.classList.add("scrolled");
    else nav.classList.remove("scrolled");
  };
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  /* ---- Scroll-Reveal ------------------------------------------- */
  const reveals = Array.from(document.querySelectorAll(".reveal"));
  const revealAll = () => reveals.forEach((el) => el.classList.add("is-visible"));

  if (reduceMotion || !("IntersectionObserver" in window)) {
    revealAll();
  } else {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0, rootMargin: "0px 0px -5% 0px" }
    );
    reveals.forEach((el) => io.observe(el));

    // Safety-Net: Inhalte dürfen nie dauerhaft unsichtbar bleiben
    // (falls der Observer aus irgendeinem Grund nicht auslöst).
    window.addEventListener("load", () => {
      setTimeout(() => {
        reveals.forEach((el) => {
          const r = el.getBoundingClientRect();
          if (r.top < window.innerHeight) el.classList.add("is-visible");
        });
      }, 600);
    });
    setTimeout(revealAll, 3500);
  }

  /* ---- FAQ-Akkordeon ------------------------------------------- */
  document.querySelectorAll(".faq-trigger").forEach((trigger) => {
    const panel = trigger.nextElementSibling;
    trigger.addEventListener("click", () => {
      const isOpen = trigger.getAttribute("aria-expanded") === "true";

      // Andere schließen (Single-Open-Akkordeon)
      document.querySelectorAll(".faq-trigger").forEach((t) => {
        if (t !== trigger) {
          t.setAttribute("aria-expanded", "false");
          const p = t.nextElementSibling;
          p.style.maxHeight = null;
          p.style.opacity = 0;
          p.style.paddingBottom = 0;
        }
      });

      if (isOpen) {
        trigger.setAttribute("aria-expanded", "false");
        panel.style.maxHeight = null;
        panel.style.opacity = 0;
        panel.style.paddingBottom = 0;
      } else {
        trigger.setAttribute("aria-expanded", "true");
        panel.style.maxHeight = panel.scrollHeight + "px";
        panel.style.opacity = 1;
      }
    });
  });

  /* ---- Kontaktformular → mailto -------------------------------- */
  const form = document.getElementById("contact-form");
  const note = document.getElementById("form-note");
  // Meldungen in der Sprache der jeweiligen Seite (<html lang="…">)
  const FORM_TEXT = {
    de: { missing: "Bitte fülle alle Felder aus.", invalid: "Bitte gib eine gültige E-Mail-Adresse ein.", sent: "Dein E-Mail-Programm öffnet sich — danke für deine Nachricht!" },
    en: { missing: "Please fill in all fields.", invalid: "Please enter a valid email address.", sent: "Your email app is opening — thank you for your message!" },
    sr: { missing: "Molim te, popuni sva polja.", invalid: "Molim te, unesi ispravnu e-mail adresu.", sent: "Otvara se tvoj e-mail program — hvala ti na poruci!" },
  };
  const formText = FORM_TEXT[document.documentElement.lang] || FORM_TEXT.de;
  form?.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = form.name.value.trim();
    const email = form.email.value.trim();
    const message = form.message.value.trim();

    if (!name || !email || !message) {
      note.textContent = formText.missing;
      note.style.color = "#A23B3B";
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      note.textContent = formText.invalid;
      note.style.color = "#A23B3B";
      form.email.focus();
      return;
    }

    const subject = encodeURIComponent(`Anfrage von ${name} — Femmetality`);
    const body = encodeURIComponent(`Name: ${name}\nE-Mail: ${email}\n\n${message}`);
    window.location.href = `mailto:info@femmetality.com?subject=${subject}&body=${body}`;

    note.textContent = formText.sent;
    note.style.color = "#2d4a3e";
  });
});
