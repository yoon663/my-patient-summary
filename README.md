# Social Needs Snapshot

A static, clinician-facing SMART on FHIR app for a pre-visit review of social determinants of health. It signs in to the SMART Health IT R4 sandbox and reads the signed-in patient's Patient, Observation, Condition, ServiceRequest, and Appointment records. The sandbox supplies synthetic patient data; the app does not create or update FHIR resources.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Social needs snapshot and SMART OAuth redirect target. |
| `launch.html` | Starts a patient-standalone SMART launch. |
| `launch/launch.html` | Optional patient picker for starting a sandbox sign-in. |
| `health.html` | Static hosting smoke check. |
| `.nojekyll` | Serves the files as-is on GitHub Pages. |

## Publish and verify

1. Put these files, including `.nojekyll`, at the root of the GitHub project repository and push them to `main`.
2. In **Settings → Pages → Build and deployment**, select **Deploy from a branch**, then **main** and **/(root)**. Save.
3. Open `launch.html` and sign in as a patient in the SMART sandbox. The app displays patient identifiers, the next appointment, dated SDoH screening results, documented social needs, social-service referrals, and a filterable timeline.

| Page | Default GitHub Pages URL |
| --- | --- |
| App, after sign-in | `https://<owner>.github.io/<repo>/` |
| Health check | `https://<owner>.github.io/<repo>/health.html` |
| Patient sign-in | `https://<owner>.github.io/<repo>/launch.html` |

These URLs assume a project site with the default domain. A repository named `<owner>.github.io` publishes at `https://<owner>.github.io/`, with file paths directly under that root. See [GitHub Pages setup](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).

## SMART scopes and data

The launch requests read scopes for Patient, Observation, Condition, ServiceRequest, and Appointment, as well as existing scopes retained from the earlier app. The page uses the authorized patient ID for each search and only reads resources. Screening results are grouped by their effective date and recognize common LOINC SDoH screening codes, including the AHC HRSN panel, food insecurity questions, housing status, transportation barriers, and financial strain. Results depend on what the sandbox patient has recorded; missing data is shown as not recorded rather than fabricated.
