import { createFileRoute, Link } from "@tanstack/react-router";
import { LegalPage, Section } from "@/components/legal-page";
import { SUPPORT_EMAIL } from "@/lib/constants";

export const Route = createFileRoute("/refund-policy")({
  head: () => ({
    meta: [
      { title: "Refund, Cancellation & Credit Usage Policy — CreatorFlowAI" },
      {
        name: "description",
        content: "CreatorFlowAI by ProdXStore credit reservation, automatic failed-job refunds, cancellation, and refund eligibility.",
      },
    ],
  }),
  component: RefundPolicyPage,
});

function RefundPolicyPage() {
  const mail = <a href={`mailto:${SUPPORT_EMAIL}`} className="underline">{SUPPORT_EMAIL}</a>;
  return (
    <LegalPage
      title="Refund, Cancellation & Credit Usage Policy"
      intro={
        <>
          <strong>Status Note:</strong> Technical credit ledger rules below reflect active code guardrails for CreatorFlowAI by ProdXStore.
          Final legal entity registration, GST/tax identifiers, and any optional plan credit-rollover extensions require owner commercial sign-off prior to unrestricted public launch.
        </>
      }
    >
      <Section title="1. How Credits Work">
        <ul>
          <li>New accounts receive the configured signup balance of 50 one-time credits under existing catalog settings.</li>
          <li>Before any billable AI operation executes, required credits move into a <strong>Reserved</strong> state.</li>
          <li>When the generation or export validates cleanly, reserved credits settle to <strong>Consumed</strong>.</li>
          <li>If an external AI generation fails or errors upstream, reserved credits are <strong>refunded automatically</strong> to your spendable balance.</li>
        </ul>
      </Section>

      <Section title="2. Cancellation Policy">
        <ul>
          <li>Active recurring subscriptions can have auto-renew disabled anytime from <Link to="/billing" className="underline">Billing</Link>.</li>
          <li>When cancelled, your current paid tier remains active until the end of the already-paid billing interval.</li>
        </ul>
      </Section>

      <Section title="3. Payment Failure & Refund Requests">
        <ul>
          <li>Eligible verified issues include duplicate gateway charges, verified platform activation failures after payment capture, or confirmed billing ledger bugs.</li>
          <li>Payments and verification are handled server-side in INR via Razorpay with idempotent webhook deduplication.</li>
          <li>To request assistance on a payment receipt, inspect <Link to="/invoices" className="underline">Invoices</Link> or contact {mail} within 7 days of the transaction.</li>
        </ul>
      </Section>
    </LegalPage>
  );
}
