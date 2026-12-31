import type { Metadata } from "next";
import { Inter } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import Header from "@/components/Header";
import Link from "next/link";
import { Flame, Shield, Heart } from "lucide-react";
import { SITE_NAME, SITE_URL, buildSiteJsonLd, serializeJsonLd } from "@/lib/seo";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

const DEFAULT_TITLE = "Que Promo | Radar de Quedas de Preço & Ofertas Reais";
const DEFAULT_DESCRIPTION =
  "Monitore promoções que realmente baixaram de preço no Brasil. Histórico real, comparador entre lojas, alertas de desconto e links de afiliados auditados no quepromo.com.br.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: DEFAULT_TITLE,
  description: DEFAULT_DESCRIPTION,
  applicationName: SITE_NAME,
  alternates: { canonical: "/" },
  robots: { index: true, follow: true },
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    locale: "pt_BR",
    url: "/",
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
    images: [{ url: "/android-chrome-512x512.png", width: 512, height: 512, alt: SITE_NAME }],
  },
  twitter: {
    card: "summary",
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
  },
  keywords: ["promoções", "descontos", "queda de preço", "radar de ofertas", "menor preço histórico", "ofertas amazon", "mercado livre", "magalu", "quepromo"],
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/favicon-32x32.png", type: "image/png", sizes: "32x32" },
      { url: "/favicon-16x16.png", type: "image/png", sizes: "16x16" },
    ],
    apple: [
      { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const adsenseClientId = process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID;

  return (
    <html lang="pt-BR" className={inter.variable}>
      <head>
        <meta
          name="google-site-verification"
          content="uTn_GeyjT7ROB0RmOi0nokWQQP8ulF8kakooicAcv-Y"
        />
        <meta name="lomadee" content="2324685" />
        <script
          async
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-8215576310884543"
          crossOrigin="anonymous"
        />
      </head>
      <body className="font-sans antialiased bg-[#080c14] text-gray-100 flex flex-col min-h-screen">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(buildSiteJsonLd()) }}
        />
        <Header />
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {children}
        </main>
        
        {/* Footer Institucional & Conformidade Google AdSense */}
        <footer className="border-t border-white/[0.06] bg-[#05080e] py-10 mt-12 text-gray-400 text-xs">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
            <div className="flex flex-col md:flex-row items-center justify-between gap-5 border-b border-white/[0.06] pb-6">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg flame-gradient flex items-center justify-center text-white font-bold shadow-sm">
                  <Flame className="w-4 h-4" />
                </div>
                <div>
                  <span className="font-bold text-white text-sm">Que Promo</span>
                  <p className="text-[11px] text-gray-400">quepromo.com.br • Radar de ofertas e menores preços auditados</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-4 text-xs">
                <Link href="/destaques" className="text-amber-400 hover:text-amber-300 transition-colors font-medium">⚡ Destaques</Link>
                <Link href="/" className="hover:text-white transition-colors">Todas as Ofertas</Link>
                <Link href="/radar" className="hover:text-rose-400 transition-colors">Radar de Quedas</Link>
                <Link href="/busca-personalizada" className="hover:text-cyan-400 transition-colors">Busca Personalizada</Link>
                <Link href="/lojas" className="hover:text-blue-400 transition-colors">Lojas Parceiras</Link>
              </div>
            </div>

            {/* Aviso Legal & Isenção de Responsabilidade CDC & Marco Civil */}
            <div className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-4 text-[11px] text-gray-400 space-y-2 leading-relaxed">
              <p className="font-semibold text-gray-300 flex items-center gap-1.5 text-xs">
                <Shield className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
                <span>Aviso Legal, Isenção de Responsabilidade & Transparência de Preços</span>
              </p>
              <p>
                O <strong>Que Promo (quepromo.com.br)</strong> é um serviço agregador informativo e comparador independente de promoções. <strong>Não somos loja virtual:</strong> não comercializamos produtos, não possuímos estoque, não realizamos entregas e não processamos transações financeiras.
              </p>
              <p>
                • <strong>Preços e Estoques:</strong> As ofertas e cupons são monitorados continuamente, mas podem ser alterados ou cancelados a qualquer instante pelas lojas parceiras. Em caso de divergência entre os valores anunciados e os valores no site do lojista, <strong>prevalece invariavelmente o preço e a condição exibidos no carrinho da loja parceira oficial</strong>.
              </p>
              <p>
                • <strong>Qualidade e Garantia:</strong> Faturamento, emissão de Nota Fiscal, envio, entrega, integridade, garantia legal e atendimento pós-venda (trocas e devoluções nos termos do CDC) são de responsabilidade integral e exclusiva da loja vendedora e do fabricante. Como participantes de programas de afiliados (Amazon, Mercado Livre, Shopee, Awin, etc.), podemos receber comissão por compras qualificadas sem qualquer custo adicional para o usuário.
              </p>
            </div>

            <div className="flex flex-col md:flex-row items-center justify-between gap-4 text-[11px] text-gray-400">
              <a href="https://genaiprojetos.com.br/#contato" target="_blank" rel="noopener" className="underline underline-offset-2 hover:text-white transition-colors">
                Desenvolvido por GenAI Projetos · Fale com a agência
              </a>
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-4">
                <Link href="/sobre-nos" className="hover:text-white transition-colors">Sobre Nós</Link>
                <Link href="/contato" className="hover:text-white transition-colors">Contato & Suporte</Link>
                <Link href="/politica-de-privacidade" className="hover:text-emerald-400 transition-colors">Política de Privacidade</Link>
                <Link href="/termos-de-uso" className="hover:text-blue-400 transition-colors">Termos de Uso</Link>
              </div>

              <div className="text-center md:text-right">
                <p>© {new Date().getFullYear()} Que Promo. Todos os direitos reservados.</p>
                <p className="mt-0.5 text-gray-400">
                  Valores consultados em tempo real com auditoria de menores preços.
                </p>
              </div>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
