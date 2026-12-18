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
  var currentTrends = {};
  var timelineSummaryEvents = [];
  var timelineDetailedEvents = [];
  var timelineView = "summary";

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
  document.getElementById("summary-timeline-button").addEventListener("click", function () {
    setTimelineView("summary");
  });
  document.getElementById("detailed-history-button").addEventListener("click", function () {
    setTimelineView("detailed");
  });

  if (authCallback) {
    loadLivePatient();
  } else if (params.get("mode") === "live") {
    showModePicker();
    showError("Start a live sandbox session using the Live FHIR Sandbox option.");
  }

  // Opens the local fictional patient list; the student sees a clearly labeled demo-only selection.
  function openDemoPicker() {
    clearError();
    modePicker.hidden = true;
    dashboard.hidden = true;
    demoPicker.hidden = false;
    populatePatientSelect(document.getElementById("demo-patient"));
  }

  // Returns to the source chooser and clears the active dashboard state.
  function showModePicker() {
    loading.hidden = true;
    dashboard.hidden = true;
    demoPicker.hidden = true;
    modePicker.hidden = false;
    activeSnapshot = null;
    currentScreenings = [];
    currentTrends = {};
    timelineSummaryEvents = [];
    timelineDetailedEvents = [];
  }

  // Reads the fictional patient list and fills the selector with names and demo MRNs.
  function populatePatientSelect(select) {
    select.textContent = "";
    demoSource.listPatients().forEach(function (patient) {
      var option = document.createElement("option");
      option.value = patient.id;
      option.textContent = patient.name + " — " + patient.mrn;
      select.appendChild(option);
    });
  }

  // Requests one local demo snapshot; the student sees a loading message or a readable error.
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

  // Uses the existing SMART callback and patient-scoped FHIR adapter; failures never switch to demo data.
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

  // Restores the source chooser and displays the reason live records could not be loaded.
  function liveLoadFailed(message) {
    loading.hidden = true;
    dashboard.hidden = true;
    modePicker.hidden = false;
    showError(message);
  }

  // Clears the page-level error shown above either data mode.
  function clearError() {
    errorNode.textContent = "";
    errorNode.hidden = true;
  }

  // Shows a plain-language page-level error without hiding the patient identity when a snapshot exists.
  function showError(message) {
    errorNode.textContent = message;
    errorNode.hidden = false;
  }

  // Reads normalized Patient, Appointment, screening, Condition, and service fields and renders the shared dashboard.
  function renderSnapshot(snapshot) {
    activeSnapshot = snapshot;
    currentTrends = calculateTrends(snapshot.screenings || []);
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
    renderPreVisitSummary(snapshot);
    renderNeeds(snapshot.needs, snapshot.errors.needs);
    renderActivities(snapshot.activities, snapshot.errors.activities);
    buildTimeline(snapshot);
    renderTimeline();
  }

  // Reads the next Appointment start and reason; the patient sees a date and visit reason or a clear empty state.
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

  // Reads normalized screening dates and answers, keeping a date selector for historical review.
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
    renderTrendCards();
    renderSelectedScreening();
  }

  // Compares each category's latest two recorded answers only when question and response scale metadata match.
  function calculateTrends(screenings) {
    var trends = {};
    mainDomains.forEach(function (domain) {
      var records = [];
      screenings.forEach(function (screening) {
        var answer = screening.answers && screening.answers[domain];
        var value = answerValue(answer);
        if (value && value !== "Not recorded") {
          records.push({ screening: screening, answer: answer });
        }
      });
      records.sort(function (left, right) {
        return (Date.parse(left.screening.date || "") || 0) - (Date.parse(right.screening.date || "") || 0);
      });
      var trend = { domain: domain, previous: null, latest: null, state: "insufficient" };
      if (records.length) trend.latest = records[records.length - 1];
      if (records.length > 1) {
        trend.previous = records[records.length - 2];
        var previousAnswer = trend.previous.answer;
        var latestAnswer = trend.latest.answer;
        if (!previousAnswer || !latestAnswer
          || !previousAnswer.questionCode || !latestAnswer.questionCode
          || previousAnswer.questionCode !== latestAnswer.questionCode
          || !previousAnswer.scaleId || previousAnswer.scaleId !== latestAnswer.scaleId
          || typeof previousAnswer.concernScore !== "number"
          || typeof latestAnswer.concernScore !== "number") {
          trend.state = "not-comparable";
        } else if (latestAnswer.concernScore > previousAnswer.concernScore) {
          trend.state = "increased";
        } else if (latestAnswer.concernScore < previousAnswer.concernScore) {
          trend.state = "decreased";
        } else {
          trend.state = "unchanged";
        }
      }
      trends[domain] = trend;
    });
    return trends;
  }

  // Reads each category's previous/latest values and dates; comparison wording never relies on color alone.
  function renderTrendCards() {
    var cards = document.getElementById("trend-cards");
    cards.textContent = "";
    mainDomains.forEach(function (domain) {
      var trend = currentTrends[domain] || { state: "insufficient" };
      var card = createDomainCard(domain);
      var previous = document.createElement("p");
      previous.className = "status-line";
      previous.textContent = "Previous: " + formatTrendRecord(trend.previous);
      var latest = document.createElement("p");
      latest.className = "card-value";
      latest.textContent = "Latest: " + formatTrendRecord(trend.latest);
      var change = document.createElement("p");
      change.className = "status-pill";
      change.textContent = trendLabel(trend.state);
      card.appendChild(previous);
      card.appendChild(latest);
      card.appendChild(change);
      cards.appendChild(card);
    });
  }

  // Formats a trend value and its recorded date; missing answers remain visibly “Not recorded”.
  function formatTrendRecord(record) {
    if (!record) return "Not recorded";
    var value = answerValue(record.answer) || "Not recorded";
    var date = record.screening.date ? " (" + formatDate(record.screening.date, false) + ")" : "";
    return value + date;
  }

  // Converts a comparison state into text that remains understandable without visual styling.
  function trendLabel(state) {
    if (state === "increased") return "Concern increased";
    if (state === "decreased") return "Concern decreased";
    if (state === "unchanged") return "No change";
    if (state === "not-comparable") return "Not comparable — question or scale differs";
    return "Insufficient history";
  }

  // Reads the selected screening's answer values; the student sees the full response for any historical date.
  function renderSelectedScreening() {
    var select = document.getElementById("screening-select");
    var screening = currentScreenings[Number(select.value)];
    document.getElementById("screening-date-label").textContent = screening && screening.date
      ? "Selected screening: " + formatDate(screening.date, false)
      : "No screening date available.";
    var cards = document.getElementById("screening-cards");
    cards.textContent = "";
    mainDomains.forEach(function (domain) {
      var card = createDomainCard(domain);
      var answer = document.createElement("p");
      answer.className = "card-value";
      answer.textContent = screening && screening.answers[domain]
        ? answerValue(screening.answers[domain])
        : "Not recorded";
      card.appendChild(answer);
      cards.appendChild(card);
    });
  }

  // Reads available screening comparisons, active Conditions, and documented interventions for a cautious visit summary.
  function renderPreVisitSummary(snapshot) {
    var content = document.getElementById("summary-content");
    content.textContent = "";
    var increased = mainDomains.filter(function (domain) {
      return currentTrends[domain] && currentTrends[domain].state === "increased";
    });
    var comparable = mainDomains.some(function (domain) {
      return currentTrends[domain] && ["increased", "decreased", "unchanged"].indexOf(currentTrends[domain].state) !== -1;
    });
    var screeningText;
    if (increased.length) {
      screeningText = "Compared with previous comparable answers, screening concern increased for "
        + joinLabels(increased) + ".";
    } else if (comparable) {
      screeningText = "No category increased among the comparable previous and latest screening answers.";
    } else {
      screeningText = "There are not enough comparable screening answers to summarize change over time.";
    }
    if (snapshot.errors.screenings) {
      screeningText += " Screening records may be incomplete because some could not be loaded.";
    }
    appendSummaryItem(content, "Screening changes", screeningText);

    var needs = (snapshot.needs || []).filter(function (need) {
      return isActiveStatus(need.status);
    });
    var needsText = needs.length
      ? needs.length + " active documented " + pluralize(needs.length, "social need") + "."
      : (snapshot.errors.needs
        ? "Documented needs are unavailable because Condition records could not be loaded."
        : "No active documented needs were found in the returned Condition records.");
    appendSummaryItem(content, "Documented needs", needsText);

    var interventions = (snapshot.activities || []).filter(function (activity) {
      return activity.type === "counseling" || activity.type === "referral";
    }).sort(sortNewestFirst);
    var interventionText = interventions.length
      ? interventions.slice(0, 3).map(function (activity) {
        return (activity.type === "referral" ? "Referral placed/requested: " : "Counseling: ")
          + (activity.title || "Not recorded") + dateSuffix(activity.date);
      })
      : (snapshot.errors.activities
        ? ["Counseling and referral records are unavailable."]
        : ["No counseling or referrals were recorded."]);
    appendSummaryList(content, "Recent counseling and referrals", interventionText);

    var referrals = (snapshot.activities || []).filter(function (activity) {
      return activity.type === "referral";
    });
    var completed = referrals.filter(function (referral) {
      return linkedServiceActivities(referral, snapshot.activities).some(function (service) {
        return service.status === "completed";
      });
    }).length;
    var unknownOutcomes = referrals.length - completed;
    var completionText = referrals.length
      ? completed + " of " + referrals.length + " referrals have a linked documented service completion; "
        + unknownOutcomes + " " + pluralize(unknownOutcomes, "outcome")
        + (unknownOutcomes === 1 ? " remains unknown." : " remain unknown.")
      : "No referrals are documented; service completion is not inferred.";
    appendSummaryItem(content, "Service follow-up", completionText);
  }

  // Adds a labeled summary paragraph using text nodes so FHIR content is displayed as text, not markup.
  function appendSummaryItem(parent, label, text) {
    var wrapper = document.createElement("p");
    var strong = document.createElement("strong");
    strong.textContent = label + ": ";
    wrapper.appendChild(strong);
    wrapper.appendChild(document.createTextNode(text));
    parent.appendChild(wrapper);
  }

  // Adds a labeled list of recent records; the student sees no fabricated item when records are missing.
  function appendSummaryList(parent, label, items) {
    var heading = document.createElement("h3");
    heading.textContent = label;
    parent.appendChild(heading);
    var list = document.createElement("ul");
    list.className = "summary-list";
    items.forEach(function (text) {
      var item = document.createElement("li");
      item.textContent = text;
      list.appendChild(item);
    });
    parent.appendChild(list);
  }

  // Reads active Condition clinical status and counts only records explicitly marked active.
  function isActiveStatus(status) {
    return /^(active|recurrence|relapse)$/i.test(String(status || "").trim());
  }

  // Joins domain names in readable prose for the summary.
  function joinLabels(domains) {
    var labels = domains.map(function (domain) { return domainLabels[domain]; });
    if (labels.length < 2) return labels[0] || "";
    if (labels.length === 2) return labels[0] + " and " + labels[1];
    return labels.slice(0, -1).join(", ") + ", and " + labels[labels.length - 1];
  }

  // Adds a singular or plural noun to record counts.
  function pluralize(count, noun) {
    return noun + (count === 1 ? "" : "s");
  }

  // Adds a date to a summary item only when the resource contains one.
  function dateSuffix(value) {
    return value ? " (" + formatDate(value, false) + ")" : "";
  }

  // Reads Condition status, date, and domain, grouping needs into the stable four-category layout.
  function renderNeeds(needs, error) {
    setError("needs-error", error);
    var cards = document.getElementById("needs-cards");
    cards.textContent = "";
    var items = (needs || []).slice().sort(sortByDomain);
    var activeCount = items.filter(function (need) { return isActiveStatus(need.status); }).length;
    document.getElementById("needs-summary").textContent = activeCount
      + " active documented " + pluralize(activeCount, "social need") + " across "
      + items.length + " returned Condition " + (items.length === 1 ? "record." : "records.");
    document.getElementById("needs-empty").hidden = items.length > 0 || !!error;
    var groups = groupByDomain(items);
    mainDomains.concat(["other"]).forEach(function (domain) {
      var card = createDomainCard(domain);
      var domainNeeds = groups[domain] || [];
      if (domainNeeds.length) {
        domainNeeds.forEach(function (need) {
          var title = document.createElement("h3");
          title.textContent = need.title || domainLabels[domain] || "Social need";
          var status = document.createElement("p");
          status.className = "status-pill";
          status.textContent = "Clinical status: " + (need.status || "Unknown");
          card.appendChild(title);
          card.appendChild(status);
          appendDate(card, need.date, "Recorded");
        });
      } else {
        var empty = document.createElement("p");
        empty.className = "status-line";
        empty.textContent = error ? "Condition records unavailable." : "No matching Condition record in this category.";
        card.appendChild(empty);
      }
      var trend = currentTrends[domain];
      if (trend && trend.state !== "insufficient") {
        var trendNote = document.createElement("p");
        trendNote.className = "status-line";
        trendNote.textContent = "Screening trend: " + trendLabel(trend.state);
        card.appendChild(trendNote);
      }
      cards.appendChild(card);
    });
  }

  // Reads ServiceRequest and counseling fields, grouping each domain chronologically and showing completion separately.
  function renderActivities(activities, error) {
    setError("activities-error", error);
    var cards = document.getElementById("activities-cards");
    cards.textContent = "";
    var items = (activities || []).slice().sort(sortOldestFirst);
    document.getElementById("activities-empty").hidden = items.length > 0 || !!error;
    var groups = groupByDomain(items);
    mainDomains.concat(["other"]).forEach(function (domain) {
      var card = createDomainCard(domain);
      var list = document.createElement("ol");
      list.className = "intervention-list";
      (groups[domain] || []).forEach(function (activity) {
        var item = document.createElement("li");
        var kind = document.createElement("p");
        kind.className = "card-label";
        kind.textContent = activity.type === "counseling"
          ? "Counseling activity"
          : activity.type === "service" ? "Service outcome" : "Referral";
        var title = document.createElement("h3");
        title.textContent = activity.title || "Social support";
        item.appendChild(kind);
        item.appendChild(title);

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
        item.appendChild(status);
        if (activity.type === "referral") {
          var completion = document.createElement("p");
          completion.className = "status-line";
          completion.textContent = linkedServiceActivities(activity, items).some(function (service) {
            return service.status === "completed";
          })
            ? "Linked service completion: Documented"
            : "Linked service completion: Unknown (no documented completion found)";
          item.appendChild(completion);
        }
        if (activity.outcome) {
          var outcome = document.createElement("p");
          outcome.className = "status-line";
          outcome.textContent = activity.outcome;
          item.appendChild(outcome);
        }
        appendDate(item, activity.date, activity.type === "referral" ? "Placed/requested" : "Recorded");
        list.appendChild(item);
      });
      if (!list.children.length) {
        var empty = document.createElement("p");
        empty.className = "status-line";
        empty.textContent = error ? "Counseling and referral records unavailable." : "No counseling or referrals recorded in this category.";
        card.appendChild(empty);
      } else {
        card.appendChild(list);
      }
      cards.appendChild(card);
    });
  }

  // Finds only service records explicitly linked to this referral; absent links leave the outcome unknown.
  function linkedServiceActivities(referral, activities) {
    return (activities || []).filter(function (activity) {
      return activity.type === "service" && referral.id && activity.relatedTo === referral.id;
    });
  }

  // Creates an accessible category card with a visible textual domain label.
  function createDomainCard(domain) {
    var card = document.createElement("article");
    card.className = "domain-card domain-" + (domain || "other");
    var label = document.createElement("p");
    label.className = "domain-label";
    label.textContent = domainLabels[domain] || domainLabels.other;
    card.appendChild(label);
    return card;
  }

  // Groups records by social-need domain for the consistent category order.
  function groupByDomain(items) {
    var groups = {};
    items.forEach(function (item) {
      var domain = item.domain || "other";
      if (!groups[domain]) groups[domain] = [];
      groups[domain].push(item);
    });
    return groups;
  }

  // Sorts records by category and newest date first.
  function sortByDomain(left, right) {
    var leftDomain = domainOrder.indexOf(left.domain);
    var rightDomain = domainOrder.indexOf(right.domain);
    if (leftDomain !== rightDomain) return leftDomain - rightDomain;
    return (Date.parse(right.date || "") || 0) - (Date.parse(left.date || "") || 0);
  }

  // Sorts dated records from oldest to newest for longitudinal intervention review.
  function sortOldestFirst(left, right) {
    return (Date.parse(left.date || "") || 0) - (Date.parse(right.date || "") || 0);
  }

  // Sorts dated records from newest to oldest for the pre-visit summary.
  function sortNewestFirst(left, right) {
    return (Date.parse(right.date || "") || 0) - (Date.parse(left.date || "") || 0);
  }

  // Reads a normalized answer object or legacy display string without inventing a response.
  function answerValue(answer) {
    if (answer && typeof answer === "object") return answer.value || "Not recorded";
    return answer || "Not recorded";
  }

  // Adds a recorded date while leaving undated FHIR records visibly undated.
  function appendDate(card, value, prefix) {
    var date = document.createElement("p");
    date.className = "status-line";
    date.textContent = value ? prefix + " " + formatDate(value, false) : prefix + " date not recorded";
    card.appendChild(date);
  }

  // Builds grouped screening summaries and detailed individual history entries from recorded fields.
  function buildTimeline(snapshot) {
    timelineSummaryEvents = [];
    timelineDetailedEvents = [];
    var screenings = (snapshot.screenings || []).slice().sort(sortOldestFirst);
    screenings.forEach(function (screening, index) {
      var domains = Object.keys(screening.answers || {}).filter(function (domain) {
        return mainDomains.indexOf(domain) !== -1;
      });
      var changes = [];
      var domainTexts = {};
      domains.forEach(function (domain) {
        var prior = findPriorAnswer(screenings, index, domain);
        var answer = screening.answers[domain];
        var state = compareAnswerPair(prior && prior.answer, answer);
        if (state === "increased" || state === "decreased" || state === "unchanged") {
          domainTexts[domain] = domainLabels[domain] + ": " + trendLabel(state).toLowerCase();
          changes.push(domainTexts[domain]);
        } else {
          domainTexts[domain] = domainLabels[domain] + ": response recorded; no comparable prior answer was available";
        }
        timelineDetailedEvents.push({
          date: screening.date,
          domain: domain,
          kind: "Screening response",
          text: domainLabels[domain] + ": " + answerValue(answer)
            + (state === "increased" || state === "decreased" || state === "unchanged"
              ? " — " + trendLabel(state).toLowerCase() + " from the previous comparable answer"
              : "")
        });
      });
      var summaryText = changes.length
        ? "Screening changes: " + changes.join("; ") + "."
        : "Screening responses recorded for " + joinLabels(domains) + "; no comparable prior answer was available for a change summary.";
      timelineSummaryEvents.push({
        date: screening.date,
        domains: domains,
        domainTexts: domainTexts,
        kind: "Screening summary",
        text: summaryText
      });
    });

    (snapshot.needs || []).forEach(function (need) {
      var event = {
        date: need.date,
        domain: need.domain || "other",
        kind: "Documented need",
        text: "Need documented: " + (need.title || domainLabels[need.domain] || "Social need")
          + " — clinical status " + (need.status || "unknown")
      };
      timelineSummaryEvents.push(event);
      timelineDetailedEvents.push(event);
    });
    (snapshot.activities || []).forEach(function (activity) {
      var text;
      var kind;
      if (activity.type === "counseling") {
        kind = "Counseling";
        text = "Counseling documented: " + (activity.title || "Not recorded");
      } else if (activity.type === "service") {
        kind = "Service outcome";
        text = activity.status === "completed"
          ? "Service completion documented: " + (activity.title || "Not recorded")
          : "Service completion unknown: " + (activity.title || "Not recorded");
      } else {
        kind = "Referral";
        text = snapshot.mode === "demo" && activity.status === "placed"
          ? "Referral placed: " + (activity.title || "Not recorded")
          : "Referral request (" + (activity.status || "unknown") + "): " + (activity.title || "Not recorded");
      }
      var activityEvent = {
        date: activity.date,
        domain: activity.domain || "other",
        kind: kind,
        text: text
      };
      timelineSummaryEvents.push(activityEvent);
      timelineDetailedEvents.push(activityEvent);
    });
  }

  // Finds the most recent earlier screening answer in the same category.
  function findPriorAnswer(screenings, index, domain) {
    for (var position = index - 1; position >= 0; position -= 1) {
      var answer = screenings[position].answers && screenings[position].answers[domain];
      if (answer && answerValue(answer) !== "Not recorded") {
        return { screening: screenings[position], answer: answer };
      }
    }
    return null;
  }

  // Checks exact question/scale metadata and compares numeric concern scores only when both are known.
  function compareAnswerPair(previous, latest) {
    if (!previous || !latest || !previous.questionCode || previous.questionCode !== latest.questionCode
      || !previous.scaleId || previous.scaleId !== latest.scaleId
      || typeof previous.concernScore !== "number" || typeof latest.concernScore !== "number") {
      return "not-comparable";
    }
    if (latest.concernScore > previous.concernScore) return "increased";
    if (latest.concernScore < previous.concernScore) return "decreased";
    return "unchanged";
  }

  // Reads the selected summary/detail mode and category filter; each event shows its date and plain-text kind.
  function renderTimeline() {
    var filter = document.getElementById("timeline-filter").value;
    var available = timelineView === "summary" ? timelineSummaryEvents : timelineDetailedEvents;
    var events = available.filter(function (event) {
      var domains = event.domains || [event.domain];
      return filter === "all" || domains.indexOf(filter) !== -1;
    }).map(function (event) {
      if (filter !== "all" && event.domainTexts && event.domainTexts[filter]) {
        return {
          date: event.date,
          domain: filter,
          kind: event.kind,
          text: event.domainTexts[filter] + "."
        };
      }
      return event;
    }).sort(function (left, right) {
      var dateDifference = (Date.parse(left.date || "") || 0) - (Date.parse(right.date || "") || 0);
      if (dateDifference) return dateDifference;
      return domainOrder.indexOf(left.domain) - domainOrder.indexOf(right.domain);
    });
    var list = document.getElementById("timeline-list");
    list.textContent = "";
    document.getElementById("timeline-empty").hidden = events.length > 0;
    var timelineError = document.getElementById("timeline-error");
    timelineError.hidden = !activeSnapshot
      || !Object.keys(activeSnapshot.errors || {}).some(function (key) { return !!activeSnapshot.errors[key]; });
    if (!timelineError.hidden) {
      timelineError.textContent = "The timeline may be incomplete because some live FHIR records could not be loaded.";
    }
    events.forEach(function (event) {
      var item = document.createElement("li");
      item.className = "domain-" + (event.domain || "other");
      var date = document.createElement("span");
      date.className = "timeline-date";
      date.textContent = event.date ? formatDate(event.date, false) : "Date unknown";
      var kind = document.createElement("strong");
      kind.textContent = event.kind + ": ";
      var text = document.createElement("span");
      text.textContent = event.text;
      item.appendChild(date);
      item.appendChild(kind);
      item.appendChild(text);
      list.appendChild(item);
    });
  }

  // Switches timeline detail level and updates accessible pressed states.
  function setTimelineView(view) {
    timelineView = view;
    document.getElementById("summary-timeline-button").setAttribute("aria-pressed", String(view === "summary"));
    document.getElementById("detailed-history-button").setAttribute("aria-pressed", String(view === "detailed"));
    renderTimeline();
  }

  // Shows or hides an inline resource error while keeping the rest of the dashboard available.
  function setError(id, message) {
    var node = document.getElementById(id);
    node.textContent = message || "";
    node.hidden = !message;
  }

  // Formats a FHIR date as readable local text, preserving an unparseable source value.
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
