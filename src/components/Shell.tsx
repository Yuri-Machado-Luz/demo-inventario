"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "./Logo";

const DEMO_ACK_KEY = "demo-inventario:aviso-aceito:v2";
const DEMO_ACK_INTERVAL_MS = 5 * 60 * 1000;

const items = [
  {
    href: "/",
    label: "Painel",
    match: (p: string) => p === "/",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
        <path d="M3 11.5 12 4l9 7.5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M5.5 10v9h13v-9" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M10 19v-5h4v5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    href: "/produtos",
    label: "Produtos",
    match: (p: string) => p.startsWith("/produtos"),
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
        <path d="M12 3 4 7v10l8 4 8-4V7l-8-4Z" strokeLinejoin="round" />
        <path d="M4 7l8 4 8-4M12 11v10" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    href: "/vendas",
    label: "Vendas",
    match: (p: string) => p === "/vendas",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
        <path d="M4 5h2l2.2 11.2a1.8 1.8 0 0 0 1.8 1.3h7.9a1.8 1.8 0 0 0 1.8-1.4L21 8H7" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="10" cy="21" r="1" fill="currentColor" stroke="none" />
        <circle cx="18" cy="21" r="1" fill="currentColor" stroke="none" />
      </svg>
    ),
  },
  {
    href: "/relatorio",
    label: "Relatório",
    match: (p: string) => p.startsWith("/relatorio"),
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
        <path d="M4 20V10M10 20V4M16 20v-8M22 20H2" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    href: "/glossario",
    label: "Glossário",
    match: (p: string) => p.startsWith("/glossario"),
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
        <path d="M5 4h13a1 1 0 0 1 1 1v15H6a1 1 0 0 1-1-1V4Z" strokeLinejoin="round" />
        <path d="M5 19a1 1 0 0 1 1-1h13" strokeLinejoin="round" />
        <path d="M9 8h6M9 12h4" strokeLinecap="round" />
      </svg>
    ),
  },
];

function DemoModal({ onClose }: { onClose: () => void }) {
  return (
    <div className="modal-backdrop" role="presentation">
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="demo-modal-title"
      >
        <span className="demo-badge">Demonstração</span>
        <h2 id="demo-modal-title">Inventário — demonstração</h2>
        <p>
          Esta é uma versão demonstrativa do sistema de controle de estoque e
          vendas, com funcionalidades reduzidas em relação à versão completa.
        </p>
        <p>
          Os registros exibidos são fictícios e permanecem armazenados
          exclusivamente neste navegador. Nenhuma informação é transmitida a
          servidores externos, e a limpeza dos dados do navegador remove
          todo o conteúdo.
        </p>
        <p>
          Não utilize esta versão para cadastrar dados reais da sua operação.
        </p>
        <p>
          A aplicação foi desenvolvida para uso em dispositivos móveis e pode
          não estar adequada ao uso em desktop.
        </p>
        <button type="button" className="btn" onClick={onClose} autoFocus>
          Acessar demonstração
        </button>
      </div>
    </div>
  );
}

export function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() ?? "/";
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    const titles: [RegExp, string][] = [
      [/^\/$/, "Painel"],
      [/^\/produtos/, "Produtos"],
      [/^\/vendas/, "Vendas"],
      [/^\/relatorio/, "Relatório de vendas"],
      [/^\/glossario/, "Glossário"],
    ];
    const title = titles.find(([pattern]) => pattern.test(pathname))?.[1];
    document.title = title
      ? `${title} · Inventário — demonstração`
      : "Inventário — demonstração";
  }, [pathname]);

  // Disclaimer a cada 5 minutos desde o último aceite.
  useEffect(() => {
    const check = () => {
      try {
        const last = Number(localStorage.getItem(DEMO_ACK_KEY));
        if (!last || Date.now() - last >= DEMO_ACK_INTERVAL_MS) {
          setShowModal(true);
        }
      } catch {
        setShowModal(true);
      }
    };
    check();
    const timer = setInterval(check, 15_000);
    return () => clearInterval(timer);
  }, []);

  const closeModal = () => {
    try {
      localStorage.setItem(DEMO_ACK_KEY, String(Date.now()));
    } catch {
      // Modo privado: mostra de novo no próximo acesso.
    }
    setShowModal(false);
  };

  return (
    <>
      <header className="header">
        <div className="header-inner">
          <Logo />
          <span className="demo-badge">Demonstração</span>
          <nav className="topnav" aria-label="Principal">
            {items.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={item.match(pathname) ? "page" : undefined}
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <button
            type="button"
            className="about-link"
            onClick={() => setShowModal(true)}
          >
            Sobre esta demo
          </button>
        </div>
      </header>

      <main className="wrap">{children}</main>

      <nav className="bottomnav" aria-label="Principal">
        <div className="bottomnav-inner">
          {items.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={item.match(pathname) ? "page" : undefined}
            >
              {item.icon}
              {item.label}
            </Link>
          ))}
        </div>
      </nav>

      {showModal ? <DemoModal onClose={closeModal} /> : null}
    </>
  );
}
