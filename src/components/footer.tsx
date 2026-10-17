"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";

const columns = [
  {
    title: "Platform",
    links: [
      ["/talents", "Find Talent"],
      ["/services", "IT Services"],
      ["/projects", "Browse Projects"],
      ["/ai-assistant", "AI Project Assistant"],
      ["/#how-it-works", "How It Works"],
    ],
  },
  {
    title: "For Businesses",
    links: [
      ["/projects/create", "Post a Project"],
      ["/talents", "Search Verified Talent"],
      ["/dashboard/client", "Client Dashboard"],
      ["/register", "Create Business Account"],
    ],
  },
  {
    title: "For Talents",
    links: [
      ["/projects", "Find IT Projects"],
      ["/register", "Register as Talent"],
      ["/dashboard/talent", "Talent Dashboard"],
      ["/profile/settings", "Manage Portfolio"],
    ],
  },
  {
    title: "Resources",
    links: [
      ["/#faq", "FAQ"],
      ["/#for-business", "UMKM Guide"],
      ["/#for-talent", "Talent Guide"],
    ],
  },
];

export function Footer() {
  const pathname = usePathname();
  if (pathname === "/konsultasi") return null;

  return (
    <footer className="corporate-footer">
      <div className="corporate-footer-inner">
        {/* Brand */}
        <div className="corporate-footer-brand">
          <Link href="/" className="corporate-brand" aria-label="Solusiku beranda">
            <Image
              src="/brand/solusiku-icon.png"
              alt="Solusiku"
              width={32}
              height={32}
              className="corporate-brand-logo"
            />
            <span>Solusiku</span>
          </Link>
          <p>
            Solusiku connects Indonesian UMKM with skilled IT professionals (developers,
            designers, network engineers, cybersecurity specialists, and more)
            through structured projects, milestone-based collaboration, and
            AI-assisted project planning.
          </p>
        </div>

        {/* Link Columns */}
        {columns.map((col) => (
          <nav key={col.title} aria-label={col.title}>
            <h4>{col.title}</h4>
            <ul>
              {col.links.map(([href, label]) => (
                <li key={href + label}>
                  <Link href={href}>{label}</Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>

      {/* Bottom bar */}
      <div className="corporate-footer-bottom">
        <p>&copy; {new Date().getFullYear()} Solusiku. All rights reserved.</p>
        <div className="corporate-footer-legal">
          <span>Terms of Service</span>
          <span>Privacy Policy</span>
          <span>Payment Policy</span>
          <span>Dispute Policy</span>
        </div>
      </div>
    </footer>
  );
}
