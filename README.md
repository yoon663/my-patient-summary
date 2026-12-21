# Social Needs Snapshot

## Application Overview

Social Needs Snapshot is a static, clinician-oriented demonstration for reviewing social determinants of health before a patient visit. It provides one shared dashboard with two separate data modes:

- **Synthetic Demo** uses fictional patient records stored in the application.
- **Live FHIR Integration Demo** reads authorized records from the SMART Health IT R4 teaching sandbox.

The app is hosted as static files on GitHub Pages. It has no backend, build step, framework, or database. The existing FHIR client is loaded from the `fhirclient` 3.0.1 CDN bundle.

## Launch Instructions

Open the published app at `https://yoon663.github.io/my-patient-summary/` or open `index.html` from the repository. Choose a mode on the landing page. Both modes use the same dashboard components.

### Synthetic Demo

1. Select **Choose a fictional patient**.
2. Choose a patient from the dropdown. Each option shows the fictional patient's name and MRN.
3. Select **Open Demo Record** to view the record.
4. Use **Back to data modes** to return to the mode chooser.

The fictional records include longitudinal screening answers, documented social needs, counseling, referrals, and service-outcome examples. The interface labels these records as synthetic. They are local examples, not real patient information, and are never sent to the FHIR sandbox.

### Live FHIR Integration Demo

1. Select **Read about the FHIR integration demo**.
2. Review the patient-standalone SMART authorization explanation and select **Continue to SMART Sandbox**.
3. Choose or confirm a fictional sandbox patient, then approve the requested read access.
4. The sandbox redirects to the app. The shared dashboard displays the authorized patient's information and any matching records.

The optional patient picker on the information page can open the sandbox's patient browser to select a specific fictional patient. The picker supplies patient context only; it does not authenticate a clinician.

If authorization or a FHIR search fails, the app displays an error. It does not replace unavailable live data with synthetic data. An empty state means a search succeeded but returned no matching records.

## Requirement 1: Working App and Clear Purpose

The application is a working, responsive, patient-facing demonstration of a **clinician-oriented** pre-visit review. Its purpose is to help a clinician review available social-needs screening results, documented needs, referrals, counseling, and upcoming appointment details.

Both data modes render through the same dashboard. The source banner clearly distinguishes fictional local records from patient-authorized sandbox records. The interface is designed for static GitHub Pages hosting and uses relative paths for its local scripts and pages.

## Requirement 2: FHIR Data Retrieval and Use

Live mode uses the SMART client established by the authorization callback. It reads:

- **Patient** using the authorized client's patient context.
- **Observation** for coded social-needs screening responses.
- **Condition** for documented social needs and clinical status.
- **ServiceRequest** for referrals.
- **Appointment** for the next eligible upcoming appointment.

Searches use the patient ID supplied by the authorized SMART client, not a hardcoded patient ID. Observation responses are normalized without dropping multiple questions or component answers. The dashboard can review screening dates, compare compatible answers over time, and show documented needs, counseling, referrals, and appointments.

Requests are read-only. Search pagination is bounded to ten pages of up to 100 records each. The app follows only next-page links that remain on the authorized FHIR server and under its base path. It reports when data is incomplete because the limit is reached, a page link is invalid or repeated, or a later page fails. Retrieved partial records remain available with an incomplete-data notice.

## Requirement 3: SMART on FHIR Workflow and Settings

### Launch Type

The app uses a **patient-standalone SMART launch** with the `launch/patient` scope. The SMART Health IT sandbox simulates patient authorization. This is not a provider/EHR launch and does not verify a clinician's identity.

### FHIR Server Base URL

The `iss` value is generated for the SMART Health IT R4 simulator:

```text
https://launch.smarthealthit.org/v/r4/sim/<URL-safe-sandbox-options>/fhir
```

The sandbox options are encoded by the launch page. The base URL therefore varies with the patient-context configuration.

### Client ID

```text
my_web_app
```

### Requested Scopes

The launch requests the following scope string:

```text
launch/patient openid fhirUser patient/Patient.read patient/AllergyIntolerance.read patient/Condition.read patient/MedicationRequest.read patient/Immunization.read patient/Observation.read patient/ServiceRequest.read patient/Appointment.read
```

Some read scopes are retained for compatibility with the existing sandbox workflow. The app retrieves only Patient, Observation, Condition, ServiceRequest, and Appointment resources. It does not create or update FHIR resources.

### Redirect URI

The main launch uses the relative redirect URI:

```text
index.html?mode=live
```

On GitHub Pages this resolves under the repository's published site path, for example `https://<owner>.github.io/<repo>/index.html?mode=live`. The optional patient picker uses `../index.html?mode=live` because it is in the `launch/` subdirectory.

### Starting Authorization

Authorization does not start automatically when `launch.html` opens. The user first sees an explanation and must select **Continue to SMART Sandbox**. That button calls `FHIR.oauth2.authorize` with the sandbox issuer, client ID, scopes, and redirect URI.

### Completing Authorization

After sandbox login and consent, the sandbox redirects to `index.html?mode=live`. The page calls `FHIR.oauth2.ready()`, reads the authorized Patient with `client.patient.read()`, and uses the returned patient context for patient-scoped searches. If authorization or the patient read fails, a plain-language error is displayed instead of a blank page or a synthetic-data fallback.

**End FHIR app session** clears the associated local fhirclient session state and returns to the mode chooser. It does not sign the user out of the sandbox identity provider.

### Patient Context

The sandbox login selects a fictional patient for a patient-standalone launch. The app reads only the patient context authorized by the current SMART session. The optional patient picker chooses a sandbox patient but does not create provider authentication or grant access to other patients.

## Requirement 4: Accurate and Understandable Information

The dashboard presents screening results, documented needs, referrals, counseling, and appointments as returned or stored. It does not infer a need from missing data or interpret missing service documentation as patient noncompliance.

Trend direction is shown only when the compared responses have compatible question coding and a recognized response scale. Otherwise the dashboard indicates that history is insufficient or not comparable. Historical responses and timeline details remain available for review.

Referral placement is distinct from service completion. Synthetic examples show linked completion only when their records explicitly document it. Live mode reads ServiceRequest referrals but does not retrieve a separate service-delivery resource, so completion is unknown unless it is explicitly present in available records.

Appointment times are displayed in US Eastern Time (`America/New_York`). Date-only values in screening and history views retain their calendar date rather than shifting with the browser's timezone.

## Requirement 5: Responsible Development

- The synthetic patients and records are fictional and clearly identified as demonstration data.
- Live integration is read-only and uses only the authorized patient context.
- Live authorization or retrieval failures do not silently switch to synthetic data.
- Referral status and service completion are represented separately; missing evidence remains unknown.
- FHIR content is rendered as text, not interpreted as markup.
- The app is static and introduces no backend, build system, or new application dependency.

## Requirement 6: Not Applicable

No separate Requirement 6 functionality applies to this static SMART on FHIR demonstration.

## Application Limitations

- Patient-standalone sandbox authorization is not real provider authentication. A genuine provider workflow requires an EHR-launched SMART app with practitioner authorization and patient context supplied by the host; this project does not implement that workflow.
- The teaching sandbox may return no matching SDoH data for a selected patient. Empty results are not evidence that the patient has no social needs.
- Live mode does not retrieve a separate service-delivery resource; a referral is not proof that a service was completed.
- FHIR search history is capped at ten pages per resource type. The app signals incomplete results when retrieval cannot be completed.
- The pre-visit summary uses fixed, transparent rules and is not clinical decision support.
- The application depends on network access to the SMART sandbox and the fhirclient CDN.

## Repository and Version Information

The Social Needs Snapshot demonstration lives on the **`feature/dual-data-modes` branch**, not on `main`. The files for this demonstration are in the repository root on that feature branch. The `main` branch contains historical classroom data used to follow along with videos; it is not the active source for this demonstration.

Keep development and review on `feature/dual-data-modes`. Do not merge into `main` or deploy changes until they have been reviewed and approved. When deployment is approved, configure GitHub Pages to publish the `feature/dual-data-modes` branch from the repository root.

The earlier Break the Code coursework prompt remains preserved at `prompts/observations-and-ui.md` as historical material; it describes a previous patient-facing observation-summary exercise, not this SDoH application.

Key files:

| File | Purpose |
| --- | --- |
| `index.html` | Shared mode chooser and dashboard markup/styles. |
| `app.js` | Mode navigation, SMART callback, and shared dashboard rendering. |
| `data-sources.js` | Synthetic demo records and read-only FHIR adapter. |
| `launch.html` | SMART disclosure page and patient-standalone authorization start. |
| `launch/launch.html` | Optional sandbox patient picker. |
| `health.html` | Static hosting health check. |

References: [GitHub Pages setup](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site) and [SMART App Launch](https://hl7.org/fhir/smart-app-launch/app-launch.html).
