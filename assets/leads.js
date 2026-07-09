// Email-capture forms (homepage scorecard + blog subscribe).
//
// Wire-up: set data-endpoint on each form[data-lead-form] to the deployed
// Supabase function URL — https://<project-ref>.supabase.co/functions/v1/scorecard-lead
// (see README "Scorecard delivery"). The function saves the lead, emails the
// Scorecard PDF, and notifies Tolu. Until data-endpoint is set, submitting
// falls back to composing a plain email request in the visitor's mail app.
(function () {
  document.querySelectorAll("form[data-lead-form]").forEach(function (form) {
    var button = form.querySelector('button[type="submit"]');
    var note = document.createElement("p");
    note.style.cssText = "margin: 4px 0 0; font-size: 14px; line-height: 1.5; color: #33312E; flex-basis: 100%;";
    form.appendChild(note);

    function showError(message) {
      note.textContent = message + " Or email ";
      var link = document.createElement("a");
      link.href = "mailto:tolu@promap.ai";
      link.textContent = "tolu@promap.ai";
      link.style.cssText = "color: #1F3864; font-weight: 600;";
      note.appendChild(link);
      note.appendChild(document.createTextNode(" and I'll send it directly."));
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var email = form.elements.email.value.trim();
      var endpoint = form.getAttribute("data-endpoint");

      if (!endpoint) {
        window.location.href = "mailto:tolu@promap.ai" +
          "?subject=" + encodeURIComponent("Send me the AI Leverage Scorecard") +
          "&body=" + encodeURIComponent("Please send the Scorecard to: " + email);
        return;
      }

      var label = button.textContent;
      button.disabled = true;
      button.textContent = "Sending…";
      note.textContent = "";

      fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email, source: form.getAttribute("data-source") || "scorecard" }),
      })
        .then(function (res) {
          return res.json().catch(function () { return {}; }).then(function (data) {
            if (!res.ok) throw new Error(data.error || "Couldn't send just now.");
          });
        })
        .then(function () {
          form.querySelectorAll("input, button").forEach(function (el) { el.style.display = "none"; });
          note.textContent = "Sent — check your inbox. The Scorecard is on its way to " + email + ".";
          note.style.fontWeight = "600";
        })
        .catch(function (err) {
          button.disabled = false;
          button.textContent = label;
          showError(err && err.message ? err.message : "Couldn't send just now.");
        });
    });
  });
})();
