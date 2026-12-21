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

  /* ---- Kontaktformular → contact.php --------------------------- */
  const form = document.getElementById("contact-form");
  const note = document.getElementById("form-note");
  const MAIL = "info@femmetality.com";
  // Meldungen in der Sprache der jeweiligen Seite (<html lang="…">)
  const FORM_TEXT = {
    de: {
      missing: "Bitte fülle alle Felder aus.",
      invalid: "Bitte gib eine gültige E-Mail-Adresse ein.",
      length: "Deine Nachricht ist zu lang (höchstens 5000 Zeichen).",
      sending: "Wird gesendet …",
      sent: "Danke! Deine Nachricht ist angekommen. Ich melde mich persönlich bei dir.",
      failed: `Das hat leider nicht geklappt. Schreib mir bitte direkt an ${MAIL}.`,
    },
    en: {
      missing: "Please fill in all fields.",
      invalid: "Please enter a valid email address.",
      length: "Your message is too long (5000 characters at most).",
      sending: "Sending …",
      sent: "Thank you! Your message has arrived. I will get back to you personally.",
      failed: `Sorry, that didn't work. Please write to me directly at ${MAIL}.`,
    },
    sr: {
      missing: "Molim te, popuni sva polja.",
      invalid: "Molim te, unesi ispravnu e-mail adresu.",
      length: "Tvoja poruka je preduga (najviše 5000 karaktera).",
      sending: "Šalje se …",
      sent: "Hvala ti! Tvoja poruka je stigla. Javiću ti se lično.",
      failed: `Nažalost, slanje nije uspelo. Piši mi direktno na ${MAIL}.`,
    },
  };
  const lang = FORM_TEXT[document.documentElement.lang] ? document.documentElement.lang : "de";
  const formText = FORM_TEXT[lang];
  const showNote = (text, isError) => {
    note.textContent = text;
    note.style.color = isError ? "#A23B3B" : "#2d4a3e";
  };

  form?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const button = form.querySelector('button[type="submit"]');
    if (button.disabled) return;

    const name = form.name.value.trim();
    const email = form.email.value.trim();
    const message = form.message.value.trim();

    if (!name || !email || !message) return showNote(formText.missing, true);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      showNote(formText.invalid, true);
      form.email.focus();
      return;
    }
    if (message.length > 5000) return showNote(formText.length, true);

    const data = new FormData(form);
    data.set("lang", lang);
    button.disabled = true;
    showNote(formText.sending, false);

    try {
      const res = await fetch("contact.php", { method: "POST", body: data });
      const result = await res.json();
      if (result.ok) {
        form.reset();
        showNote(formText.sent, false);
      } else {
        // Eingaben bleiben stehen, damit nichts verloren geht
        showNote(formText[result.error] || formText.failed, true);
      }
    } catch {
      showNote(formText.failed, true);
    } finally {
      button.disabled = false;
    }
  });
});
