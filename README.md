# Social Needs Snapshot

A static, clinician-oriented pre-visit dashboard for reviewing social determinants of health. One dashboard supports two deliberately separate data modes: local fictional examples and read-only resources from the SMART Health IT R4 teaching sandbox.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Shared mode chooser and SDoH dashboard UI. |
| `app.js` | Mode selection, common dashboard rendering, filters, and SMART callback handling. |
| `data-sources.js` | Local demo fixtures and the read-only SMART FHIR data adapter. |
| `launch.html` | Starts the existing patient-standalone SMART authorization flow. |
| `launch/launch.html` | Optional SMART sandbox patient picker. |
| `health.html` | Static hosting smoke check. |
| `.nojekyll` | Serves the files as-is on GitHub Pages. |

Scripts are loaded from relative paths in the root page. There is no backend, build step, framework, or dependency beyond the existing FHIR client CDN library.

## Choose a data mode

### Synthetic Demo

Choose **Synthetic Demo** to select among locally stored fictional patients, including Abdul Koepp, Jordan Ellis, and Morgan Chen. The demo has dated screening answers, documented social needs, counseling activities, referrals, and service-outcome examples for the shared dashboard and timeline. The banner identifies the information as synthetic. Demo data is not sent to or written to the FHIR server. It is sample content, not a secure login or real patient information.

### Live FHIR Sandbox

Choose **Live FHIR Sandbox** to use `launch.html` and the existing SMART patient-standalone login. The dashboard reads the authorized patient's Patient, Observation, Condition, ServiceRequest, and Appointment resources using the patient ID from the SMART client. Requests are read-only and patient-scoped. The app does not fall back to demo data if authorization or a FHIR request fails; it displays an error instead.

The live integration can show only data the sandbox patient and access token authorize. The teaching sandbox may have no SDoH screenings or referrals for the selected patient. Live mode reads ServiceRequest referrals but does not query a separate service-delivery resource, so service completion is unknown unless it is explicitly documented in the retrieved records. Missing evidence is not proof that a patient did not follow through.

The sandbox flow authenticates in patient context, not as a real clinician. The optional patient picker chooses a sandbox patient but does not create provider authentication. A true provider identity requires an EHR/provider SMART launch supported by the host. Searches request up to 100 matches per resource type; additional FHIR pages are not currently followed.

## Publish and verify

1. Keep the static files at the repository root and publish the `main` branch through **Settings → Pages → Build and deployment → Deploy from a branch**.
2. Open the published site and choose either **Synthetic Demo** or **Live FHIR Sandbox**.
3. In live mode, sign in again after any scope changes so the sandbox issues a token with the updated permissions.

| Page | Default GitHub Pages URL |
| --- | --- |
| App | `https://<owner>.github.io/<repo>/` |
| Health check | `https://<owner>.github.io/<repo>/health.html` |
| SMART sign-in | `https://<owner>.github.io/<repo>/launch.html` |

The live launch retains the previous read scopes and adds `patient/ServiceRequest.read` and `patient/Appointment.read`. Although some existing scopes remain for compatibility, the dashboard only searches Patient, Observation, Condition, ServiceRequest, and Appointment.

See [GitHub Pages setup](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site) and [SMART App Launch](https://hl7.org/fhir/smart-app-launch/app-launch.html).
