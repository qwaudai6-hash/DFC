export const metadata = { title: "Privacy Policy — DFC" };

export default function PrivacyPage() {
  return (
    <main className="max-w-[760px] mx-auto px-5 py-12 text-[#1d1d1f] leading-relaxed">
      <h1 className="text-3xl font-bold tracking-tight mb-2">DFC Privacy Policy</h1>
      <p className="text-sm text-[#6e6e73] mb-8">Last updated: December 2026</p>
      {[
        ["What we collect", "Your name, phone number, delivery address, order history and (only when you allow it) your device location, used to find your nearest DFC branch and guide our rider to your door. Riders' location is used only during active deliveries."],
        ["How we use it", "To prepare and deliver your order, show order status, apply promotions, calculate loyalty points and improve our service. We never sell your personal data."],
        ["Payments", "Cash, card on delivery, JazzCash and EasyPaisa. We do not store card numbers."],
        ["Data storage & sharing", "Order data is visible only to the DFC branch that prepares your order and the assigned rider. Service providers (hosting, SMS) process data on our behalf."],
        ["Your choices", "You can deny location permission and choose your area manually. To delete your data, contact your DFC branch phone number shown in the app."],
        ["Contact", "Delhi Fried Chicken (DFC) — Pakpattan Chowk, Delhi Mall, Depalpur · 0310-3377882"],
      ].map(([h, p]) => (
        <section key={h} className="mb-6">
          <h2 className="text-lg font-semibold mb-1">{h}</h2>
          <p className="text-[15px] text-[#424245]">{p}</p>
        </section>
      ))}
    </main>
  );
}
