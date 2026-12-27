// Request forms (homepage, ai-help.html, fractional-cpo.html).
//
// Each form[data-mail-form] posts to the booking-request Supabase function,
// which saves the request and emails Tolu. If that fails for any reason, the
// form falls back to composing the email in the visitor's own mail app, so a
// request is never silently lost.
(function () {
  var ENDPOINT = "https://cypfmwqptzoqfrpodkva.supabase.co/functions/v1/booking-request";
  var EMAIL = "tolu@promap.ai";

  document.querySelectorAll("form[data-mail-form]").forEach(function (form) {
    var button = form.querySelector('button[type="submit"]');
    var kind = form.id.replace(/^form-/, "");
    var note = document.createElement("p");
    note.setAttribute("role", "status");
    note.style.cssText = "margin: 0; font-size: 15px; line-height: 1.5; color: #33312E;";
    form.appendChild(note);

    // Hidden field that people never see and simple bots fill in.
    var trap = document.createElement("input");
    trap.name = "website";
    trap.tabIndex = -1;
    trap.autocomplete = "off";
    trap.setAttribute("aria-hidden", "true");
    trap.style.cssText = "position: absolute; left: -9999px; width: 1px; height: 1px;";
    form.appendChild(trap);

    function value(name) {
      var field = form.elements[name];
      return field ? field.value.trim() : "";
    }

    // The homepage and prices forms also ask what the person has in mind.
    function message() {
      return (value("interest") ? "Interested in: " + value("interest") + "\n\n" : "") + value("message");
    }

    function openMailDraft() {
      var subject = form.getAttribute("data-subject") + " — " + value("name");
      var body = "Name: " + value("name") + "\nEmail: " + value("email") +
        (value("company") ? "\nCompany: " + value("company") : "") + "\n\n" + message();
      window.location.href = "mailto:" + EMAIL +
        "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var label = button.textContent;
      button.disabled = true;
      button.textContent = "Sending…";
      note.textContent = "";

      fetch(ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: kind,
          name: value("name"),
          email: value("email"),
          company: value("company"),
          message: message(),
          website: value("website"),
          page: window.location.pathname,
        }),
      })
        .then(function (res) {
          if (!res.ok) throw new Error("booking-request " + res.status);
          var email = value("email");
          Array.prototype.forEach.call(form.children, function (el) {
            if (el !== note) el.style.display = "none";
          });
          note.textContent = "Sent. I'll reply to " + email + ".";
          note.style.fontWeight = "600";
          if (typeof window.gtag === "function") {
            window.gtag("event", "generate_lead", { form: kind });
          }
        })
        .catch(function () {
          button.disabled = false;
          button.textContent = label;
          note.textContent = "That didn't send, so I opened a draft in your email app. Press send there, or write to " + EMAIL + ".";
          openMailDraft();
        });
    });
  });
})();
