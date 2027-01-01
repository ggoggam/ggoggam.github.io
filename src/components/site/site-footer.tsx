import { useSyncExternalStore } from "react";
import ThemeToggle from "./theme-toggle";

const subscribeNever = () => () => {};

export type SiteFooterProps = {
  github: string;
  source: string;
};

export default function SiteFooter({ github, source }: SiteFooterProps) {
  // The page may have been built last year: hydrate with the year in its HTML,
  // then show the reader's.
  const year = useSyncExternalStore(
    subscribeNever,
    () => new Date().getFullYear(),
    () => __BUILD_YEAR__
  );

  return (
    <div className="footer-inner">
      <p className="footer-signature">© {year} 꼬깜</p>
      <ul className="footer-links">
        <li>
          <a href={github} target="_blank" rel="noopener noreferrer" className="footer-link">
            github
          </a>
        </li>
        <li>
          <a href={source} target="_blank" rel="noopener noreferrer" className="footer-link">
            source
          </a>
        </li>
        <li>
          <ThemeToggle />
        </li>
      </ul>
    </div>
  );
}
