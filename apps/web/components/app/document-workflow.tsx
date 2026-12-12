import { Check } from "lucide-react";
import styles from "./document-workflow.module.css";

export function DocumentSteps({ labels, current }: { labels: string[]; current: number }) {
  return <ol className={styles.steps} aria-label="Steps">
    {labels.map((label, index) => (
      <li key={label} aria-current={current === index ? "step" : undefined} data-complete={current > index}>
        <b>{current > index ? <Check size={15} aria-label="Completed" /> : index + 1}</b>
        {label}
      </li>
    ))}
  </ol>;
}
