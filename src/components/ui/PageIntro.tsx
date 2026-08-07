import styles from './PageIntro.module.css';

type PageIntroProps = {
  title: string;
  eyebrow?: string;
};

export function PageIntro({ title, eyebrow = 'Připravujeme' }: PageIntroProps) {
  return (
    <section className={`${styles.section} container`}>
      <p className={styles.eyebrow}>{eyebrow}</p>
      <h1 className={styles.title}>{title}</h1>
    </section>
  );
}
