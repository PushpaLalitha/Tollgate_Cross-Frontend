import { 
  Inter, 
  JetBrains_Mono, 
  Roboto, 
  Roboto_Mono, 
  Lato, 
  Space_Mono, 
  Open_Sans, 
  Inconsolata, 
  Manrope 
} from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "./contexts/ThemeContext";
import { StatsProvider } from "./contexts/StatsContext";
import { AlertProvider } from "./contexts/AlertContext";
import ConditionalLayout from "./components/layout/ConditionalLayout";
import { GlobalAlertContainer } from "./components/ui/Alerts";

// Inter + JetBrains Mono (Option 1: Modern & Technical)
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

// Roboto + Roboto Mono (Option 2: Material Design & Versatile)
const roboto = Roboto({
  variable: "--font-roboto",
  subsets: ["latin"],
  weight: ["300", "400", "500", "700", "900"],
  display: "swap",
});

const robotoMono = Roboto_Mono({
  variable: "--font-roboto-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

// Lato + Space Mono (Option 3: Balanced & Readable)
const lato = Lato({
  variable: "--font-lato",
  subsets: ["latin"],
  weight: ["400", "700"],
  display: "swap",
});

const spaceMono = Space_Mono({
  variable: "--font-space-mono",
  subsets: ["latin"],
  weight: ["400", "700"],
  display: "swap",
});

// Open Sans + Inconsolata (Option 4: Compact & Space-Efficient)
const openSans = Open_Sans({
  variable: "--font-open-sans",
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  display: "swap",
});

const inconsolata = Inconsolata({
  variable: "--font-inconsolata",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800", "900"],
  display: "swap",
});

// Manrope + Roboto Mono (Option 5: Premium & Ultra-Modern)
const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

export const metadata = {
  title: "String Metaverse - Trading Dashboard",
  description: "Modern trading dashboard with theme customization",
  icons: {
    icon: [
      { url: "/String Metaverse Logo-1.png", type: "image/png" },
    ],
    shortcut: "/String Metaverse Logo-1.png",
    apple: "/String Metaverse Logo-1.png",
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" data-theme="darkBlue">
      <head />
      <body
        className={`${inter.variable} ${jetbrainsMono.variable} ${roboto.variable} ${robotoMono.variable} ${lato.variable} ${spaceMono.variable} ${openSans.variable} ${inconsolata.variable} ${manrope.variable} antialiased`}
      >
        <ThemeProvider>
          <StatsProvider>
            <AlertProvider>
              {/* Global alert container for displaying alerts anywhere in the app */}
              <GlobalAlertContainer />
              
              {/* ConditionalLayout shows full layout only after login */}
              <ConditionalLayout>
                {children}
              </ConditionalLayout>
            </AlertProvider>
          </StatsProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}

