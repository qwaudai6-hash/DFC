import type { Metadata } from "next";
import "./globals.css";
import { CartProvider } from "@/context/CartContext";

export const metadata: Metadata = {
  title: "DFC — Artisan Pizza, Zinger & Fried Chicken Delivery",
  description:
    "Order fresh Crown Crust Pizzas, Crispy Zinger Burgers, Oven-Baked Wings, and Family Deals online from DFC (Delhi Fried Chicken) delivered hot from your nearest kitchen.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#fbfbfd] text-[#1d1d1f] antialiased selection:bg-[#d71920]/15 selection:text-[#d71920]">
        <CartProvider>{children}</CartProvider>
      </body>
    </html>
  );
}
