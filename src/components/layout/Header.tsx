import Link from 'next/link';
import { siteConfig } from '@/config/site';
import { ClubMark } from '@/components/ui/ClubMark';
import styles from './Header.module.css';

export function Header() {
  return (
    <header className={styles.header}>
      <a className="skip-link" href="#main-content">Přeskočit na obsah</a>
      <nav className={`${styles.nav} container`} aria-label="Hlavní navigace">
        <Link className={styles.brand} href="/" aria-label="Sparta Sosnová – úvodní stránka">
          <ClubMark size="sm" />
          <span>
            <strong>Sparta</strong>
            <small>Sosnová</small>
          </span>
        </Link>
        <ul className={styles.links}>
          {siteConfig.nav.map((item) => (
            <li key={item.href}>
              <Link href={item.href}>{item.label}</Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
