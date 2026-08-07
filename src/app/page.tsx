import { ClubMark } from '@/components/ui/ClubMark';
import styles from './page.module.css';

const foundations = [
  'Rychlý prezentační web nad Next.js App Routerem',
  'Mobile-first layout připravený pro klubový obsah',
  'Komponentová struktura pro postupné rozšiřování',
];

export default function Home() {
  return (
    <section className={styles.hero} aria-labelledby="home-title">
      <div className="container">
        <div className={styles.content}>
          <div className={styles.badge}>
            <ClubMark size="lg" />
          </div>
          <p className={styles.eyebrow}>Fotbalový klub • založen 1965</p>
          <h1 id="home-title">Sparta Sosnová</h1>
          <p className={styles.lead}>
            Nový digitální domov klubu. Připravený pro aktuality, zápasy, týmy, partnery a další klubové služby.
          </p>
          <ul className={styles.foundations} aria-label="Základ webu">
            {foundations.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
