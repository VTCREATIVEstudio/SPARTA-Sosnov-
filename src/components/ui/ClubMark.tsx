import styles from './ClubMark.module.css';

type ClubMarkProps = {
  size?: 'sm' | 'md' | 'lg';
};

export function ClubMark({ size = 'md' }: ClubMarkProps) {
  return (
    <div className={`${styles.mark} ${styles[size]}`} aria-hidden="true">
      <span className={styles.letter}>S</span>
      <span className={styles.year}>1965</span>
    </div>
  );
}
