import { Contact, LegalPage } from "@/src/features/legal/legal-page";

export const dynamic = "force-dynamic";
export const metadata = { title: "Privacy · ProgrACE" };

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy policy" updated="29 December 2026">
      <p>ProgrACE (progr-ace.idoans.app) is a running training application operated by Jay Idoan Sihotang. It helps athletes follow a training plan and record what they actually did. This policy explains what we collect, why, who can see it, how long we keep it and how you can control it.</p>

      <h2>What we collect</h2>
      <ul>
        <li>Account: name, email address, role and password (stored only as a secure hash by our authentication provider).</li>
        <li>Training: race goals, programs, sessions, the activities you enter, your notes and effort ratings, submissions, coach reviews and comments, and race results.</li>
        <li>Notifications: your browser push subscription, if you turn notifications on.</li>
        <li>Research survey, only if you answer it: your answers, your consent and the calculated scores. Survey exports are pseudonymous and leave out your name, email and account ID.</li>
        <li>Technical: cookies needed to keep you signed in and to complete the Strava connection, and service logs kept by our hosting providers. We do not use advertising or third-party tracking tools.</li>
        <li>From Strava, only if you connect it (permissions read and activity:read, and we never post to or change your Strava account): your Strava ID and name, the access tokens (encrypted), and for your recent activities the name, type, start time, distance, duration, average and maximum heart rate, visibility settings and recording device. Heart rate is shown only to you, as a guide for your effort rating, and is deleted with the rest of the fetched data. We do not collect elevation, maps, locations, photos, or anything about other people.</li>
      </ul>

      <h2>Heart rate and health-related data</h2>
      <p>Heart rate and effort ratings can relate to your health. We process them only to show your own training to you and, for what you entered or confirmed yourself, to the coach responsible for your program. Heart rate from Strava is never shown to anyone else and is never saved in your training record.</p>

      <h2>How we collect it</h2>
      <p>You type it in, or, after you give consent and authorise ProgrACE at Strava, we request it from the Strava API when you press Sync. Strava also tells us when you change or delete an activity, or remove our access.</p>

      <h2>Why we are allowed to use it</h2>
      <ul>
        <li>To provide the service you signed up for (your account, training plans and records).</li>
        <li>Your consent, for Strava data, health-related data, notifications and the research survey. You can withdraw it at any time; this does not affect processing that already happened.</li>
        <li>Our legitimate interest in keeping the service secure, and legal obligations where they apply.</li>
      </ul>
      <p>We handle personal data in line with Indonesia&apos;s Personal Data Protection Law (Law No. 27 of 2022) and, where it applies to you, the GDPR and UK GDPR.</p>

      <h2>Who can see it</h2>
      <ul>
        <li><strong>What we fetch from Strava is shown only to you.</strong> Coaches, administrators and other athletes cannot see it in ProgrACE.</li>
        <li><strong>A run you confirm</strong> (you check its distance and duration, rate your effort and save) becomes your training record with a link to the Strava activity. A coach reviewing a session you attach it to can see it.</li>
        <li>A coach you choose can see your name, email, race goals, the programs they wrote for you, and the activities you entered yourself and attached to those sessions.</li>
        <li>The operator of ProgrACE administers the service and can access its database to run and secure it.</li>
      </ul>
      <p>We do not sell data, show advertising, use your data to train or run AI models, or combine Strava data across athletes.</p>

      <h2>How long we keep it</h2>
      <ul>
        <li>Data fetched from Strava is deleted within 7 days.</li>
        <li>Runs you confirmed are kept with the rest of your training history, until you disconnect Strava, delete the activity at Strava, or ask us to delete them.</li>
        <li>If a submitted session loses its Strava numbers, an empty placeholder stays so your history remains consistent, together with your own notes and effort rating.</li>
        <li>Everything else is kept while your account is active. After a deletion request we delete or anonymise it, except where the law requires us to keep it.</li>
      </ul>

      <h2>Withdrawing consent and deleting your data</h2>
      <ul>
        <li>Press <strong>Disconnect Strava</strong> on the Strava page, or remove ProgrACE in your Strava settings. All data from Strava, including numbers you confirmed from it, is deleted, and the Strava page shows a confirmation with the date.</li>
        <li>To delete your whole account and all its data, contact <Contact />. We confirm in writing when it is done, within 30 days.</li>
        <li>You can <a className="font-semibold text-accent underline" href="/api/account/export">download your data</a> while signed in.</li>
      </ul>

      <h2>Service providers</h2>
      <p>Supabase stores the database and handles sign-in. Cloudflare runs the application. Your browser vendor&apos;s push service delivers notifications. These providers process data only to provide the service and may do so outside your country. Strava may collect and use information about how ProgrACE uses its API, and the <a className="font-semibold text-accent underline" href="https://www.strava.com/legal/privacy" rel="noreferrer" target="_blank">Strava Privacy Policy</a> applies to your Strava account and prevails over this policy where they conflict.</p>

      <h2>Security and your rights</h2>
      <p>Connections are encrypted, Strava access tokens are stored encrypted, and database rules limit who can read each record. You may ask to access, correct, delete or move your data, or object to how it is used. If a breach affects your data we will tell you, and tell Strava where its data is involved. You may also complain to the data protection authority where you live. No system is perfectly secure. ProgrACE is not intended for children under 13.</p>

      <h2>Contact</h2>
      <p>We publish changes on this page and ask for your consent again if our use of Strava data changes. Questions and requests: <Contact />.</p>
    </LegalPage>
  );
}
