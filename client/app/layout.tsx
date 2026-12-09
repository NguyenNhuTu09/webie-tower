import type { Metadata } from "next";
import { Be_Vietnam_Pro, Noto_Serif } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";
import { ApiStatusBanner } from "@/components/api-status-banner";
import { SHARE_IMAGE, SITE_URL } from "@/lib/seo";

const beVietnamPro = Be_Vietnam_Pro({
  variable: "--font-be-vietnam-pro",
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
});

// Cùng bộ chữ với webie.com.vn và ems.webie.com.vn: Be Vietnam Pro cho nội dung, Noto Serif cho tiêu đề
const notoSerif = Noto_Serif({
  variable: "--font-noto-serif",
  subsets: ["latin", "vietnamese"],
  weight: ["500", "600", "700"],
});

export const metadata: Metadata = {
  title: {
    default: "Webie Tower",
    template: "%s | Webie Tower",
  },
  description:
    "Quản lý tòa nhà, phòng và đặt chỗ ngồi trực tuyến theo ngày, tuần, tháng hoặc năm.",
  metadataBase: new URL(SITE_URL),
  openGraph: {
    type: "website",
    siteName: "Webie Tower",
    locale: "vi_VN",
    images: [SHARE_IMAGE],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="vi"
      className={`${beVietnamPro.variable} ${notoSerif.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <Providers>
          <ApiStatusBanner />
          {children}
        </Providers>
      </body>
    </html>
  );
}
