import { WhyStory } from "./why-story";
import home from "./home.module.css";

export function WhyRailor({ signedIn = false }: { signedIn?: boolean }) {
  return (
    <section id="products" className={home.section} aria-labelledby="why-title">
      <div className={home.container}>
        <WhyStory signedIn={signedIn} />
      </div>
    </section>
  );
}
