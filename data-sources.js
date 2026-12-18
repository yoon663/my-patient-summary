(function (global) {
  "use strict";

  var domainOrder = ["food", "housing", "transportation", "financial", "other"];
  var domainLabels = {
    food: "Food insecurity",
    housing: "Housing instability",
    transportation: "Transportation",
    financial: "Financial strain",
    other: "Other social need"
  };
  var screeningCodes = [
    "96777-8", "93025-5", "71802-3", "96778-6", "93033-9",
    "88122-7", "88123-5", "93030-5", "76513-1"
  ];
  var maximumSearchPages = 10;

  var demoRecords = {
    "abdul-koepp": {
      patient: {
        id: "abdul-koepp",
        name: "Abdul Koepp",
        dob: "1974-02-19",
        mrn: "DEMO-1042"
      },
      appointment: {
        start: "2026-12-22T10:30:00-05:00",
        reason: "Primary care follow-up",
        status: "booked"
      },
      screenings: [
        {
          date: "2026-10-22",
          answers: {
            food: "Sometimes true",
            housing: "I have a steady place to live",
            transportation: "No",
            financial: "Somewhat hard"
          }
        },
        {
          date: "2026-11-12",
          answers: {
            food: "Often true",
            housing: "Worried about losing housing",
            transportation: "Yes, missed an appointment due to a lack of a ride",
            financial: "Somewhat hard"
          }
        },
        {
          date: "2026-12-03",
          answers: {
            food: "Often true",
            housing: "Worried about losing housing",
            transportation: "Yes, a transportation barrier was reported",
            financial: "Hard"
          }
        }
      ],
      needs: [
        { date: "2026-10-22", domain: "food", title: "Food insecurity", status: "Active" },
        { date: "2026-11-12", domain: "housing", title: "Housing instability", status: "Active" },
        { date: "2026-11-12", domain: "transportation", title: "Transportation barrier", status: "Active" }
      ],
      activities: [
        {
          date: "2026-10-22", domain: "food", type: "counseling",
          title: "Discussed local food pantry options", status: "documented"
        },
        {
          id: "abdul-food-referral", date: "2026-11-12", domain: "food", type: "referral",
          title: "Food pantry referral", status: "placed"
        },
        {
          id: "abdul-housing-referral", date: "2026-11-12", domain: "housing", type: "referral",
          title: "Housing navigator referral", status: "placed"
        },
        {
          date: "2026-11-12", domain: "transportation", type: "counseling",
          title: "Reviewed ride assistance options", status: "documented"
        },
        {
          id: "abdul-transport-referral", date: "2026-12-03", domain: "transportation", type: "referral",
          title: "Ride assistance referral", status: "placed"
        },
        {
          id: "abdul-food-service", relatedTo: "abdul-food-referral",
          date: "2026-12-03", domain: "food", type: "service",
          title: "Food pantry visit documentation", status: "unknown",
          outcome: "Unknown — no service-completion documentation was found."
        }
      ]
    },
    "jordan-ellis": {
      patient: {
        id: "jordan-ellis",
        name: "Jordan Ellis",
        dob: "1982-05-14",
        mrn: "DEMO-2086"
      },
      appointment: {
        start: "2026-12-19T09:00:00-05:00",
        reason: "Annual wellness visit",
        status: "booked"
      },
      screenings: [
        {
          date: "2026-09-08",
          answers: {
            food: "Never true",
            housing: "Stable housing",
            transportation: "No",
            financial: "Not very hard"
          }
        },
        {
          date: "2026-12-01",
          answers: {
            food: "Sometimes true",
            housing: "Stable housing",
            transportation: "No",
            financial: "Somewhat hard"
          }
        }
      ],
      needs: [
        { date: "2026-12-01", domain: "food", title: "Food insecurity risk", status: "Active" }
      ],
      activities: [
        {
          date: "2026-12-01", domain: "food", type: "counseling",
          title: "Reviewed nutrition assistance resources", status: "documented"
        },
        {
          id: "jordan-food-referral", date: "2026-12-02", domain: "food", type: "referral",
          title: "Community food program referral", status: "placed"
        },
        {
          id: "jordan-food-service", relatedTo: "jordan-food-referral",
          date: "2026-12-08", domain: "food", type: "service",
          title: "Community food program visit", status: "completed",
          outcome: "Service completion documented in this fictional demo record."
        }
      ]
    },
    "morgan-chen": {
      patient: {
        id: "morgan-chen",
        name: "Morgan Chen",
        dob: "1991-08-27",
        mrn: "DEMO-3174"
      },
      appointment: null,
      screenings: [
        {
          date: "2026-08-14",
          answers: {
            food: "Never true",
            housing: "I have a steady place to live",
            transportation: "Yes, transportation made it hard to get to work",
            financial: "Hard"
          }
        },
        {
          date: "2026-10-30",
          answers: {
            food: "Never true",
            housing: "I have a steady place to live",
            transportation: "No",
            financial: "Somewhat hard"
          }
        }
      ],
      needs: [
        { date: "2026-08-14", domain: "transportation", title: "Transportation difficulty", status: "Active" },
        { date: "2026-08-14", domain: "financial", title: "Financial strain", status: "Active" }
      ],
      activities: [
        {
          date: "2026-08-14", domain: "transportation", type: "counseling",
          title: "Discussed transportation support", status: "documented"
        },
        {
          id: "morgan-transport-referral", date: "2026-08-15", domain: "transportation", type: "referral",
          title: "Ride assistance referral", status: "placed"
        },
        {
          id: "morgan-transport-service", relatedTo: "morgan-transport-referral",
          date: "2026-10-30", domain: "transportation", type: "service",
          title: "Ride assistance service outcome", status: "unknown",
          outcome: "Unknown — no service-completion documentation was found."
        },
        {
          date: "2026-10-30", domain: "financial", type: "counseling",
          title: "Reviewed benefits and utility assistance", status: "documented"
        }
      ]
    }
  };

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function displayConcept(concept) {
    if (!concept) return "";
    if (typeof concept === "string") return concept;
    if (concept.text) return concept.text;
    var codings = Array.isArray(concept.coding) ? concept.coding : [];
    var coding = codings.filter(function (item) { return item.display || item.code; })[0];
    return coding ? (coding.display || coding.code) : (concept.code || "");
  }

  function getDomain(concept) {
    if (!concept) return "";
    var codings = Array.isArray(concept.coding) ? concept.coding : [];
    var codes = codings.map(function (coding) { return coding.code || ""; });
    var text = [concept.text].concat(codings.map(function (coding) {
      return (coding.display || "") + " " + (coding.code || "");
    })).join(" ").toLowerCase();
    if (codes.some(function (code) { return ["88122-7", "88123-5", "88121-9"].indexOf(code) !== -1; })
        || /food|hunger/.test(text)) return "food";
    if (codes.some(function (code) { return ["71802-3", "96778-6", "93033-9"].indexOf(code) !== -1; })
        || /housing|homeless|shelter|living situation|place where you live/.test(text)
        || /z59\.(0|1|8)/.test(text)) return "housing";
    if (codes.indexOf("93030-5") !== -1 || /transport|transit|ride assistance/.test(text)
        || /z59\.82/.test(text)) return "transportation";
    if (codes.indexOf("76513-1") !== -1 || /financial|finance|money strain|pay for the very basics/.test(text)
        || /z59\.(6|86)/.test(text)) return "financial";
    return "";
  }

  function observationAnswer(item) {
    if (!item) return "Not recorded";
    if (item.valueCodeableConcept) {
      var coding = item.valueCodeableConcept.coding && item.valueCodeableConcept.coding[0];
      var answerMap = {
        "LA33-6": "Yes",
        "LA32-8": "No",
        "LA28397-0": "Often true",
        "LA6729-3": "Sometimes true",
        "LA28398-8": "Never true"
      };
      return (coding && answerMap[coding.code]) || displayConcept(item.valueCodeableConcept) || "Not recorded";
    }
    if (item.valueString != null) return item.valueString;
    if (item.valueBoolean != null) return item.valueBoolean ? "Yes" : "No";
    if (item.valueInteger != null) return String(item.valueInteger);
    if (item.valueQuantity && item.valueQuantity.value != null) {
      return String(item.valueQuantity.value)
        + (item.valueQuantity.unit ? " " + item.valueQuantity.unit : "");
    }
    return "Not recorded";
  }

  // Reads question and answer coding, retaining the fields needed to identify an equivalent response scale.
  function makeAnswer(value, domain, question, responseConcept, effectiveDate) {
    var text = String(value || "").trim().toLowerCase();
    var concernScore = null;
    if (domain === "food") {
      if (/^(never true|never|no)$/.test(text)) concernScore = 0;
      else if (/^(sometimes true|sometimes)$/.test(text)) concernScore = 1;
      else if (/^(often true|often)$/.test(text)) concernScore = 2;
    } else if (domain === "housing") {
      if (/stable housing|steady place to live/.test(text)) concernScore = 0;
      else if (/worried about losing housing/.test(text)) concernScore = 1;
      else if (/no steady place|homeless|shelter/.test(text)) concernScore = 2;
    } else if (domain === "transportation") {
      if (/^no\b|no transportation barrier/.test(text)) concernScore = 0;
      else if (/^yes\b|transportation barrier/.test(text)) concernScore = 1;
    } else if (domain === "financial") {
      if (/not very hard/.test(text)) concernScore = 0;
      else if (/somewhat hard/.test(text)) concernScore = 1;
      else if (/^(very )?hard$/.test(text)) concernScore = 2;
    }
    var questionCoding = question && Array.isArray(question.coding)
      ? question.coding.filter(function (coding) { return coding.code; })[0] || {}
      : {};
    var responseCoding = responseConcept && Array.isArray(responseConcept.coding)
      ? responseConcept.coding.filter(function (coding) { return coding.code || coding.display; })[0] || {}
      : {};
    var questionCode = questionCoding.code || "";
    var questionSystem = questionCoding.system || "";
    return {
      value: value || "Not recorded",
      answer: value || "Not recorded",
      domain: domain,
      questionCode: questionCode || "",
      questionSystem: questionSystem,
      questionDisplay: displayConcept(question) || domainLabels[domain] + " screening question",
      responseCode: responseCoding.code || "",
      responseSystem: responseCoding.system || "",
      responseDisplay: displayConcept(responseConcept) || "",
      effectiveDate: effectiveDate || "",
      scaleId: questionCode && concernScore !== null
        ? questionSystem + "|" + questionCode + "|" + domain + "|recognized-response-scale-v1"
        : "",
      concernScore: concernScore,
      observationId: ""
    };
  }

  function observationDate(observation) {
    return observation.effectiveDateTime
      || (observation.effectivePeriod && observation.effectivePeriod.start)
      || observation.issued
      || "";
  }

  // Groups observations by calendar date while preserving every component/question response in its category.
  function observationScreenings(resources) {
    var groups = {};
    resources.forEach(function (observation) {
      var date = observationDate(observation);
      var key = date ? date.slice(0, 10) : "undated";
      var items = Array.isArray(observation.component) && observation.component.length
        ? observation.component
        : [observation];
      items.forEach(function (item) {
        var question = item.code || observation.code || {};
        var domain = getDomain(question);
        if (!domain) return;
        if (!groups[key]) groups[key] = { date: date, responses: [], answers: {} };
        var answer = makeAnswer(
          observationAnswer(item),
          domain,
          question,
          item.valueCodeableConcept,
          date
        );
        answer.observationId = observation.id || "";
        groups[key].responses.push(answer);
      });
    });
    return Object.keys(groups).map(function (key) {
      var screening = groups[key];
      screening.answers = summarizeResponses(screening.responses);
      return screening;
    })
      .sort(function (left, right) {
        return (Date.parse(right.date || "") || 0) - (Date.parse(left.date || "") || 0);
      });
  }

  // Creates display-only category summaries without replacing the underlying individual responses.
  function summarizeResponses(responses) {
    var answers = {};
    responses.forEach(function (response) {
      if (!answers[response.domain]) {
        answers[response.domain] = { value: "", responses: [] };
      }
      answers[response.domain].responses.push(response);
    });
    Object.keys(answers).forEach(function (domain) {
      answers[domain].value = answers[domain].responses.map(function (response) {
        var question = response.questionDisplay || "Screening question";
        return question + ": " + response.answer;
      }).join("; ");
    });
    return answers;
  }

  function patientSummary(patient) {
    var names = Array.isArray(patient.name) ? patient.name : [];
    var selectedName = names.filter(function (name) { return name && name.use === "official"; })[0] || names[0];
    var patientName = selectedName && selectedName.text;
    if (!patientName && selectedName) {
      patientName = (Array.isArray(selectedName.given) ? selectedName.given.join(" ") : "")
        + " " + (selectedName.family || "");
      patientName = patientName.trim();
    }
    var identifiers = Array.isArray(patient.identifier) ? patient.identifier : [];
    var mrn = identifiers.filter(function (identifier) {
      var codings = identifier.type && Array.isArray(identifier.type.coding) ? identifier.type.coding : [];
      return codings.some(function (coding) { return coding.code === "MR"; })
        || /mrn/i.test((identifier.type && identifier.type.text) || "")
        || /mrn/i.test(identifier.system || "");
    })[0];
    return {
      id: patient.id,
      name: patientName || "Name not recorded",
      dob: patient.birthDate || "Not recorded",
      mrn: (mrn && mrn.value) || "Not recorded"
    };
  }

  function resourceDate(resource) {
    return resource.recordedDate
      || resource.authoredOn
      || resource.effectiveDateTime
      || (resource.effectivePeriod && resource.effectivePeriod.start)
      || resource.issued
      || resource.onsetDateTime
      || (resource.onsetPeriod && resource.onsetPeriod.start)
      || resource.start
      || "";
  }

  function conditionDomain(condition) {
    var domain = getDomain(condition.code);
    if (domain) return domain;
    var categories = Array.isArray(condition.category) ? condition.category : [];
    return categories.some(function (category) { return /sdoh|social/i.test(displayConcept(category)); })
      ? "other"
      : "";
  }

  function normalizeCondition(condition) {
    var domain = conditionDomain(condition);
    return {
      id: condition.id || "",
      date: resourceDate(condition),
      domain: domain,
      title: displayConcept(condition.code) || domainLabels[domain],
      status: displayConcept(condition.clinicalStatus) || "Not recorded"
    };
  }

  function serviceDomain(service) {
    var concepts = [service.code].concat(service.category || [], service.reasonCode || []);
    for (var index = 0; index < concepts.length; index += 1) {
      var domain = getDomain(concepts[index]);
      if (domain) return domain;
    }
    return /social work|social service|community support|food assistance|housing support|transportation assistance/i
      .test(concepts.map(displayConcept).join(" "))
      ? "other"
      : "";
  }

  function normalizeServiceRequest(service) {
    var domain = serviceDomain(service);
    return {
      id: service.id || "",
      date: resourceDate(service),
      domain: domain,
      type: "referral",
      title: displayConcept(service.code) || "Social service referral",
      status: service.status || "Not recorded",
      outcome: "Unknown — a referral request does not confirm that a service was completed."
    };
  }

  function nextAppointment(resources) {
    var now = Date.now();
    return resources.filter(function (appointment) {
      return appointment.start && Date.parse(appointment.start) >= now
        && ["cancelled", "entered-in-error"].indexOf(appointment.status) === -1;
    }).sort(function (left, right) {
      return Date.parse(left.start) - Date.parse(right.start);
    })[0] || null;
  }

  function createDemoSource() {
    return {
      mode: "demo",
      listPatients: function () {
        return Object.keys(demoRecords).map(function (id) {
          var patient = clone(demoRecords[id].patient);
          var screenings = demoRecords[id].screenings;
          var screeningDates = screenings.map(function (screening) {
            return screening.date;
          }).filter(Boolean).sort();
          patient.screeningCount = screenings.length;
          patient.mostRecentScreening = screeningDates[screeningDates.length - 1] || "";
          return patient;
        });
      },
      loadSnapshot: function (patientId) {
        if (!demoRecords[patientId]) return Promise.reject(new Error("That fictional demo patient was not found."));
        var record = clone(demoRecords[patientId]);
        record.screenings.forEach(function (screening) {
          screening.responses = [];
          Object.keys(screening.answers).forEach(function (domain) {
            screening.responses.push(makeAnswer(
              screening.answers[domain],
              domain,
              {
                coding: [{
                  system: "urn:example:synthetic-demo-screening",
                  code: "demo-" + domain + "-v1",
                  display: domainLabels[domain] + " screening response"
                }]
              },
              null,
              screening.date
            ));
          });
          screening.answers = summarizeResponses(screening.responses);
        });
        record.mode = "demo";
        record.appointment = record.appointment || null;
        record.errors = {};
        return Promise.resolve(record);
      }
    };
  }

  function createFhirSource(client) {
    // Resolves a Bundle next link only when it remains under the authorized FHIR service URL.
    function validateNextPage(nextHref) {
      var serverUrl = client.getState && client.getState("serverUrl");
      if (!serverUrl || !nextHref) return { error: "The next FHIR page link could not be validated." };
      try {
        var base = new URL(serverUrl);
        var basePath = base.pathname.replace(/\/+$/, "");
        var page = new URL(nextHref, serverUrl.replace(/\/+$/, "") + "/");
        var underBasePath = page.pathname === basePath
          || page.pathname.indexOf(basePath + "/") === 0;
        if (page.origin !== base.origin || !underBasePath || page.username || page.password) {
          return { error: "The live sandbox returned a next-page link outside its authorized FHIR service." };
        }
        return { url: page.href };
      } catch (error) {
        return { error: "The live sandbox returned an invalid next-page link." };
      }
    }

    // Reads only the authorized patient's results, following valid Bundle links with a ten-page cap.
    function search(resourceType, patientId, options) {
      var query = resourceType + "?patient=" + encodeURIComponent(patientId) + "&_count=100";
      if (options) query += "&" + options;
      var resources = [];
      var seen = {};
      var pagesFetched = 0;
      var visited = {};

      function fetchPage(pageUrl) {
        var bundleForPage = null;
        return client.request(pageUrl, {
          pageLimit: 1,
          onPage: function (bundle) {
            if (!bundle || bundle.resourceType !== "Bundle") {
              throw new Error("The FHIR server returned an unexpected search response.");
            }
            bundleForPage = bundle;
            pagesFetched += 1;
            (Array.isArray(bundle.entry) ? bundle.entry : []).forEach(function (entry) {
              var resource = entry && entry.resource;
              if (!resource || resource.resourceType !== resourceType) return;
              var resourceKey = resource.id ? resourceType + "/" + resource.id : "";
              if (resourceKey && seen[resourceKey]) return;
              if (resourceKey) seen[resourceKey] = true;
              resources.push(resource);
            });
          }
        }).then(function () {
          if (!bundleForPage) {
            throw new Error("The live sandbox did not return a valid " + resourceType + " search bundle.");
          }
          var nextLink = (bundleForPage.link || []).filter(function (link) {
            return link.relation === "next" && !!link.url;
          })[0];
          if (!nextLink) return { status: "complete", error: "" };
          if (pagesFetched >= maximumSearchPages) {
            return {
              status: "incomplete",
              error: "Only part of the " + resourceType + " history was loaded; more pages remain beyond the safety limit."
            };
          }
          var next = validateNextPage(nextLink.url);
          if (!next.url) return { status: "incomplete", error: next.error };
          if (visited[next.url]) {
            return {
              status: "incomplete",
              error: "Only part of the " + resourceType + " history was loaded because the sandbox repeated a page link."
            };
          }
          visited[next.url] = true;
          return fetchPage(next.url);
        });
      }

      return Promise.resolve().then(function () {
        return fetchPage(query);
      }).then(function (result) {
        return {
          resources: resources,
          error: result.error,
          status: result.status
        };
      }).catch(function (error) {
        var statusCode = Number(error && (error.status || error.statusCode));
        var message;
        var status = "failed";
        if (statusCode === 401) {
          message = "The live sandbox session is not authorized to load " + resourceType + " records. Sign in again.";
          status = "unauthorized";
        } else if (statusCode === 403) {
          message = "The live sandbox denied access to " + resourceType + " records. Review the granted permissions.";
          status = "unauthorized";
        } else if (pagesFetched) {
          message = "Only part of the " + resourceType + " history was loaded because a page request failed.";
          status = "incomplete";
        } else {
          message = error && error.message === "The live sandbox did not return a valid " + resourceType + " search bundle."
            ? error.message
            : "Could not load " + resourceType + " records from the live sandbox.";
        }
        return {
          resources: resources,
          error: message,
          status: status
        };
      });
    }

    return {
      mode: "live",
      loadSnapshot: function () {
        var patientId = client.patient && client.patient.id;
        if (!patientId) {
          return Promise.reject(new Error("The SMART authorization did not provide a patient context."));
        }
        return client.patient.read().then(function (patient) {
          return Promise.all([
            search("Observation", patientId, "code=" + encodeURIComponent(screeningCodes.join(",")) + "&_sort=-date"),
            search("Condition", patientId, "_sort=-recorded-date"),
            search("ServiceRequest", patientId, "_sort=-authored"),
            search("Appointment", patientId, "_sort=date")
          ]).then(function (responses) {
            var appointments = responses[3].resources;
            var appointment = nextAppointment(appointments);
            return {
              mode: "live",
              patient: patientSummary(patient),
              appointment: appointment ? {
                start: appointment.start,
                reason: (appointment.reasonCode || []).map(displayConcept).filter(Boolean).join(", ")
                  || "Visit reason not recorded",
                status: appointment.status || "Not recorded"
              } : null,
              screenings: observationScreenings(responses[0].resources),
              needs: responses[1].resources.map(normalizeCondition).filter(function (condition) {
                return condition.domain;
              }),
              activities: responses[2].resources.map(normalizeServiceRequest).filter(function (service) {
                return service.domain;
              }),
              errors: {
                screenings: responses[0].error,
                needs: responses[1].error,
                activities: responses[2].error,
                appointment: responses[3].error
              }
            };
          });
        });
      }
    };
  }

  global.SocialNeedsDataSources = {
    domainOrder: domainOrder,
    domainLabels: domainLabels,
    createDemoSource: createDemoSource,
    createFhirSource: createFhirSource
  };
})(window);
