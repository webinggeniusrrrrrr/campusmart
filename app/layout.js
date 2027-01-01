import "./globals.css";

export const metadata = {
  title: "CampusMart — Your campus. Your marketplace.",
  description: "Buy, sell and discover great finds from students around your campus.",
  icons: { icon: "/campusmart-logo.svg" }
};

export default function RootLayout({ children }) {
  return <html lang="en"><body>{children}</body></html>;
}
