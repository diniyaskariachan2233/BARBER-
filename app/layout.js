import "./globals.css";
export const metadata = { title: "Barber Shop Bookings", description: "Book your chair. Classic cuts and hot shaves." };
export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <header className="top">
          <div className="pole" aria-hidden="true" />
          <div>
            <a href="/" className="brand">Gentlemen's Barbers</a>
            <p className="tag">Classic cuts &amp; hot shaves</p>
          </div>
          <nav><a href="/">Book</a><a href="/my">My bookings</a></nav>
        </header>
        <main>{children}</main>
        <div className="stripe" aria-hidden="true" />
      </body>
    </html>
  );
}
