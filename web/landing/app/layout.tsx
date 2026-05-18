import type { Metadata } from "next";
import { Archivo, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800", "900"],
});

const jetbrains = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: "RideTogether · Find your peloton",
  description:
    "RideTogether matches cyclists on your wavelength — same pace, same morning, same road. Find and join rides near you.",
};

const themeInit = `(function(){try{var d=localStorage.getItem('rt-landing-dark');if(d===null){d=(window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches)?'1':'0';}if(d==='1'){document.documentElement.classList.add('rt-dark');document.documentElement.style.background='#0B0B0C';document.body&&(document.body.style.background='#0B0B0C');}else{document.documentElement.style.background='#FAFAF7';document.body&&(document.body.style.background='#FAFAF7');}}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${archivo.variable} ${jetbrains.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInit }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
