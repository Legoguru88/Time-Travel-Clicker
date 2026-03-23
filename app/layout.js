import "./globals.css";

export const metadata = {
  title: "Box Clicker",
  description: "Click the glowing box to earn points in this fast clicker game.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
