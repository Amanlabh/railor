import styles from "./price-check.module.css";

export function PayoutWave() {
  return (
    <svg aria-hidden="true" className={styles.payoutWave} viewBox="0 0 300 100" preserveAspectRatio="none">
      {Array.from({ length: 30 }, (_, i) => (
        <path key={i} d={`M0 ${72 + i * .65} C90 ${90 - i * 4}, 105 ${-70 + i * 7}, 185 ${50 + i} S255 ${90 - i * 4}, 310 ${8 + i * 2.4}`} />
      ))}
    </svg>
  );
}
