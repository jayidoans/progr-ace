import { Contact, LegalPage } from "@/src/features/legal/legal-page";

export const dynamic = "force-dynamic";
export const metadata = { title: "Terms · ProgrACE" };

export default function TermsPage() {
  return (
    <LegalPage title="Terms of use" updated="29 December 2026">
      <p>ProgrACE is a running training application operated by Jay Idoan Sihotang. By using it you agree to these terms and to the privacy policy.</p>
      <h2>Who can use it</h2>
      <p>You must be at least 13. If you are under 18, use ProgrACE only with the permission of a parent or guardian.</p>
      <h2>Training is at your own risk</h2>
      <p>Plans and scores are general training information, not medical advice. Ask a doctor before starting or changing a training programme, and stop if you feel unwell.</p>
      <h2>Your account and content</h2>
      <p>Keep your sign-in details private and enter information honestly. Your training data stays yours. You can stop using ProgrACE and ask for deletion at any time.</p>
      <h2>Acceptable use</h2>
      <p>Do not access other people&apos;s data without permission, enter data that is not yours, interfere with the service, or use it to break the law. We may suspend an account that does.</p>
      <h2>Connecting Strava</h2>
      <p>Connecting is optional and you can disconnect at any time. Connect only your own Strava account. What we fetch, what you can save for training and who can see it are described in the privacy policy. Strava and the Strava logo are trademarks of Strava, Inc.</p>
      <h2>Third-party services</h2>
      <p>ProgrACE works with third-party services, including Strava. They are not the makers of ProgrACE and do not endorse or sponsor it. To the fullest extent allowed by law, third-party service providers make no warranties, including implied warranties of merchantability, fitness for a particular purpose and non-infringement, and are not liable for any consequential, special, punitive or indirect damages. Your use of Strava is also governed by Strava&apos;s own terms.</p>
      <h2>Availability</h2>
      <p>ProgrACE is provided as is and may change or be unavailable. To the fullest extent allowed by law, the operator is not liable for indirect or consequential loss. Nothing here limits rights that the law does not allow to be limited.</p>
      <h2>Ending your use and changes</h2>
      <p>You can stop at any time and ask for your account and data to be deleted. We publish changes to these terms on this page; continuing to use ProgrACE after a change means you accept it.</p>
      <h2>Law</h2>
      <p>These terms are governed by the laws of the Republic of Indonesia.</p>
      <h2>Support</h2>
      <p>Contact <Contact />.</p>
    </LegalPage>
  );
}
