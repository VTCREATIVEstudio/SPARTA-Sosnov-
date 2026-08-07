import Link from 'next/link';
import { siteConfig } from '@/config/site';
import styles from './Footer.module.css';

export function Footer() {
  return (
    <footer className={styles.footer}>
      <div className="container">
        <div className={styles.grid}>
          <div>
            <p className={styles.kicker}>Sparta Sosnová</p>
            <p className={styles.text}>Moderní klubový web připravený pro zprávy, výsledky, soupisky i partnerství.</p>
          </div>
          <nav aria-label="Navigace v patičce">
            <ul className={styles.links}>
              {siteConfig.nav.map((item) => (
                <li key={item.href}><Link href={item.href}>{item.label}</Link></li>
              ))}
            </ul>
          </nav>
        </div>
        <p className={styles.copy}>© {new Date().getFullYear()} {siteConfig.name}. Všechna práva vyhrazena.</p>
      </div>
    </footer>
  );
}
