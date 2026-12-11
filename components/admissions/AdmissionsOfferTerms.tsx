import { earlyStartOffer } from "@/lib/website/admissionsSession";
import styles from "./AdmissionsOfferTerms.module.css";

export default function AdmissionsOfferTerms() {
  return (
    <div id="offer-terms" className={styles.terms}>
      <h3>Preschool offer terms</h3>
      <ul>{earlyStartOffer.terms.map((term) => <li key={term}>{term}</li>)}</ul>
    </div>
  );
}
