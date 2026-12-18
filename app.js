(function () {
  "use strict";

  var sources = window.SocialNeedsDataSources;
  var demoSource = sources.createDemoSource();
  var domainOrder = sources.domainOrder;
  var domainLabels = sources.domainLabels;
  var mainDomains = ["food", "housing", "transportation", "financial"];
  var params = new URLSearchParams(location.search);
  var authCallback = params.has("code") || params.has("state") || params.has("error");
  var modePicker = document.getElementById("mode-picker");
  var demoPicker = document.getElementById("demo-picker");
  var dashboard = document.getElementById("dashboard");
  var loading = document.getElementById("loading");
  var errorNode = document.getElementById("error");
  var activeSnapshot = null;
  var currentScreenings = [];
  var timelineEvents = [];

  document.getElementById("open-demo").addEventListener("click", openDemoPicker);
  document.getElementById("back-to-modes").addEventListener("click", showModePicker);
  document.getElementById("load-demo").addEventListener("click", function () {
    loadDemoPatient(document.getElementById("demo-patient").value);
  });
  document.getElementById("dashboard-patient").addEventListener("change", function (event) {
    loadDemoPatient(event.target.value);
  });
  document.getElementById("exit-demo").addEventListener("click", showModePicker);
  document.getElementById("sign-out").addEventListener("click", function () {
    sessionStorage.clear();
    location.href = "./index.html";
  });
  document.getElementById("screening-select").addEventListener("change", renderSelectedScreening);
  document.getElementById("timeline-filter").addEventListener("change", renderTimeline);

  if (authCallback) {
    loadLivePatient();
  } else if (params.get("mode") === "live") {
    showModePicker();
    showError("Start a live sandbox session using the Live FHIR Sandbox option.");
  }

  function openDemoPicker() {
    clearError();
    modePicker.hidden = true;
    dashboard.hidden = true;
    demoPicker.hidden = false;
    populatePatientSelect(document.getElementById("demo-patient"));
  }

  function showModePicker() {
    loading.hidden = true;
    dashboard.hidden = true;
    demoPicker.hidden = true;
    modePicker.hidden = false;
    activeSnapshot = null;
    currentScreenings = [];
    timelineEvents = [];
  }

  function populatePatientSelect(select) {
    select.textContent = "";
    demoSource.listPatients().forEach(function (patient) {
      var option = document.createElement("option");
      option.value = patient.id;
      option.textContent = patient.name + " — " + patient.mrn;
      select.appendChild(option);
    });
  }

  function loadDemoPatient(patientId) {
    clearError();
    loading.textContent = "Loading fictional demonstration records…";
    loading.hidden = false;
    dashboard.hidden = true;
    demoPicker.hidden = true;
    modePicker.hidden = true;
    demoSource.loadSnapshot(patientId).then(renderSnapshot).catch(function () {
      loading.hidden = true;
      showModePicker();
      showError("The selected fictional demo patient could not be loaded.");
    });
  }

  function loadLivePatient() {
    clearError();
    modePicker.hidden = true;
    demoPicker.hidden = true;
    dashboard.hidden = true;
    loading.textContent = "Connecting to the authorized live FHIR sandbox…";
    loading.hidden = false;
    if (!window.FHIR || !FHIR.oauth2 || !FHIR.oauth2.ready) {
      liveLoadFailed("The SMART on FHIR library could not be loaded.");
      return;
    }
    FHIR.oauth2.ready()
      .then(function (client) {
        return sources.createFhirSource(client).loadSnapshot();
      })
      .then(renderSnapshot)
      .catch(function () {
        liveLoadFailed("Live authorization or the patient record could not be loaded. No demo data was substituted.");
      });
  }

  function liveLoadFailed(message) {
    loading.hidden = true;
    dashboard.hidden = true;
    modePicker.hidden = false;
    showError(message);
  }

  function clearError() {
    errorNode.textContent = "";
    errorNode.hidden = true;
  }

  function showError(message) {
    errorNode.textContent = message;
    errorNode.hidden = false;
  }

  function renderSnapshot(snapshot) {
    activeSnapshot = snapshot;
    loading.hidden = true;
    clearError();
    modePicker.hidden = true;
    demoPicker.hidden = true;
    dashboard.hidden = false;

    var demoMode = snapshot.mode === "demo";
    var banner = document.getElementById("source-banner");
    banner.className = "source-banner " + (demoMode ? "source-demo" : "source-live");
    banner.textContent = demoMode
      ? "SYNTHETIC DEMO — fictional local data; not written to the FHIR server."
      : "LIVE FHIR SANDBOX — authorized patient records; read-only.";
    document.getElementById("demo-patient-switcher").hidden = !demoMode;
    document.getElementById("exit-demo").hidden = !demoMode;
    document.getElementById("sign-out").hidden = demoMode;

    document.getElementById("patient-name").textContent = snapshot.patient.name || "Name not recorded";
    document.getElementById("patient-dob").textContent = snapshot.patient.dob || "Not recorded";
    document.getElementById("patient-mrn").textContent = snapshot.patient.mrn || "Not recorded";
    if (demoMode) {
      populatePatientSelect(document.getElementById("dashboard-patient"));
      document.getElementById("dashboard-patient").value = snapshot.patient.id;
    }
    renderAppointment(snapshot.appointment, snapshot.errors.appointment);
    renderScreenings(snapshot.screenings, snapshot.errors.screenings);
    renderNeeds(snapshot.needs, snapshot.errors.needs);
    renderActivities(snapshot.activities, snapshot.errors.activities);
    buildTimeline(snapshot);
    renderTimeline();
  }

  function renderAppointment(appointment, error) {
    setError("appointment-error", error);
    var date = document.getElementById("appointment-date");
    var reason = document.getElementById("appointment-reason");
    if (error) {
      date.textContent = "Appointment information unavailable.";
      reason.textContent = "";
    } else if (!appointment) {
      date.textContent = "No upcoming appointment recorded.";
      reason.textContent = "";
    } else {
      date.textContent = formatDate(appointment.start, true);
      reason.textContent = appointment.reason || "Visit reason not recorded";
    }
  }

  function renderScreenings(screenings, error) {
    setError("screening-error", error);
    var select = document.getElementById("screening-select");
    select.textContent = "";
    currentScreenings = Array.isArray(screenings) ? screenings.slice() : [];
    currentScreenings.sort(function (left, right) {
      return (Date.parse(right.date || "") || 0) - (Date.parse(left.date || "") || 0);
    });
    currentScreenings.forEach(function (screening, index) {
      var option = document.createElement("option");
      option.value = String(index);
      option.textContent = screening.date ? formatDate(screening.date, false) : "Date not recorded";
      select.appendChild(option);
    });
    select.disabled = currentScreenings.length === 0;
    document.getElementById("screening-empty").hidden = currentScreenings.length > 0 || !!error;
    renderSelectedScreening();
  }

  function renderSelectedScreening() {
    var select = document.getElementById("screening-select");
    var index = Number(select.value);
    var screening = currentScreenings[index];
    document.getElementById("screening-date-label").textContent = screening && screening.date
      ? "Showing " + formatDate(screening.date, false)
      : "No screening date available.";
    var cards = document.getElementById("screening-cards");
    cards.textContent = "";
    mainDomains.forEach(function (domain) {
      var card = createDomainCard(domain);
      var answer = document.createElement("p");
      answer.className = "card-value";
      answer.textContent = screening && screening.answers[domain]
        ? screening.answers[domain]
        : "Not recorded";
      card.appendChild(answer);
      cards.appendChild(card);
    });
  }

  function renderNeeds(needs, error) {
    setError("needs-error", error);
    var cards = document.getElementById("needs-cards");
    cards.textContent = "";
    var items = sortByDomain(needs || []);
    document.getElementById("needs-empty").hidden = items.length > 0 || !!error;
    items.forEach(function (need) {
      var card = createDomainCard(need.domain);
      var title = document.createElement("h3");
      title.textContent = need.title || domainLabels[need.domain] || "Social need";
      var status = document.createElement("p");
      status.className = "status-pill";
      status.textContent = "Clinical status: " + (need.status || "Unknown");
      card.appendChild(title);
      card.appendChild(status);
      appendDate(card, need.date, "Recorded");
      cards.appendChild(card);
    });
  }

  function renderActivities(activities, error) {
    setError("activities-error", error);
    var cards = document.getElementById("activities-cards");
    cards.textContent = "";
    var items = sortByDomain(activities || []);
    document.getElementById("activities-empty").hidden = items.length > 0 || !!error;
    items.forEach(function (activity) {
      var card = createDomainCard(activity.domain);
      var kind = document.createElement("p");
      kind.className = "card-label";
      kind.textContent = activity.type === "counseling"
        ? "Counseling activity"
        : activity.type === "service"
          ? "Service outcome"
          : "Referral";
      var title = document.createElement("h3");
      title.textContent = activity.title || "Social support";
      card.appendChild(kind);
      card.appendChild(title);

      var status = document.createElement("p");
      status.className = "status-pill";
      if (activity.type === "counseling") {
        status.textContent = "Counseling documented";
      } else if (activity.type === "service") {
        status.textContent = activity.status === "completed"
          ? "Service completion documented"
          : "Service completion: Unknown";
      } else {
        status.textContent = (activeSnapshot.mode === "live" ? "Referral request status: " : "Referral status: ")
          + (activity.status || "Unknown");
      }
      card.appendChild(status);

      if (activity.type === "referral") {
        var completion = document.createElement("p");
        completion.className = "status-line";
        completion.textContent = activity.completionStatus === "completed"
          ? "Service completion: Documented"
          : "Service completion: Unknown (not documented)";
        card.appendChild(completion);
      }
      if (activity.outcome) {
        var outcome = document.createElement("p");
        outcome.className = "status-line";
        outcome.textContent = activity.outcome;
        card.appendChild(outcome);
      }
      appendDate(card, activity.date, activity.type === "referral" ? "Placed" : "Recorded");
      cards.appendChild(card);
    });
  }

  function createDomainCard(domain) {
    var card = document.createElement("article");
    card.className = "domain-card domain-" + (domain || "other");
    var label = document.createElement("p");
    label.className = "domain-label";
    label.textContent = domainLabels[domain] || domainLabels.other;
    card.appendChild(label);
    return card;
  }

  function sortByDomain(items) {
    return items.slice().sort(function (left, right) {
      var leftDomain = domainOrder.indexOf(left.domain);
      var rightDomain = domainOrder.indexOf(right.domain);
      if (leftDomain !== rightDomain) return leftDomain - rightDomain;
      return (Date.parse(right.date || "") || 0) - (Date.parse(left.date || "") || 0);
    });
  }

  function appendDate(card, value, prefix) {
    if (!value) return;
    var date = document.createElement("p");
    date.className = "status-line";
    date.textContent = prefix + " " + formatDate(value, false);
    card.appendChild(date);
  }

  function buildTimeline(snapshot) {
    timelineEvents = [];
    (snapshot.screenings || []).forEach(function (screening) {
      Object.keys(screening.answers || {}).forEach(function (domain) {
        timelineEvents.push({
          domain: domain,
          date: screening.date,
          text: domainLabels[domain] + " screening: " + screening.answers[domain]
        });
      });
    });
    (snapshot.needs || []).forEach(function (need) {
      timelineEvents.push({
        domain: need.domain,
        date: need.date,
        text: "Need documented: " + (need.title || domainLabels[need.domain])
          + " — clinical status " + (need.status || "unknown")
      });
    });
    (snapshot.activities || []).forEach(function (activity) {
      var text;
      if (activity.type === "counseling") {
        text = "Counseling documented: " + activity.title;
      } else if (activity.type === "service") {
        text = activity.status === "completed"
          ? "Service completion documented: " + activity.title
          : "Service completion unknown: " + activity.title;
      } else if (snapshot.mode === "demo" && activity.status === "placed") {
        text = "Referral placed: " + activity.title;
      } else {
        text = "Referral request (" + (activity.status || "unknown") + "): " + activity.title;
      }
      timelineEvents.push({
        domain: activity.domain,
        date: activity.date,
        text: text
      });
    });
  }

  function renderTimeline() {
    var filter = document.getElementById("timeline-filter").value;
    var events = timelineEvents.filter(function (event) {
      return filter === "all" || event.domain === filter;
    }).sort(function (left, right) {
      var dateDifference = (Date.parse(left.date || "") || 0) - (Date.parse(right.date || "") || 0);
      if (dateDifference) return dateDifference;
      return domainOrder.indexOf(left.domain) - domainOrder.indexOf(right.domain);
    });
    var list = document.getElementById("timeline-list");
    list.textContent = "";
    document.getElementById("timeline-empty").hidden = events.length > 0;
    document.getElementById("timeline-error").hidden = !activeSnapshot
      || !Object.keys(activeSnapshot.errors || {}).some(function (key) { return !!activeSnapshot.errors[key]; });
    if (!document.getElementById("timeline-error").hidden) {
      document.getElementById("timeline-error").textContent =
        "The timeline may be incomplete because some live FHIR records could not be loaded.";
    }
    events.forEach(function (event) {
      var item = document.createElement("li");
      var date = document.createElement("span");
      date.className = "timeline-date";
      date.textContent = event.date ? formatDate(event.date, false) : "Date unknown";
      var text = document.createElement("span");
      text.textContent = event.text;
      item.appendChild(date);
      item.appendChild(text);
      list.appendChild(item);
    });
  }

  function setError(id, message) {
    var node = document.getElementById(id);
    node.textContent = message || "";
    node.hidden = !message;
  }

  function formatDate(value, includeTime) {
    if (!value) return "";
    var date;
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      var parts = value.split("-");
      date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    } else {
      date = new Date(value);
    }
    if (isNaN(date.getTime())) return value;
    var options = includeTime
      ? { year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZoneName: "short" }
      : { year: "numeric", month: "short", day: "numeric" };
    return date.toLocaleString(undefined, options);
  }
})();
