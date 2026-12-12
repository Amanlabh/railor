import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { FaqSection } from "./sections";

it("renders five homepage questions with all answers closed", () => {
  const html = renderToStaticMarkup(<FaqSection />);
  expect(html.match(/<summary\b/g)).toHaveLength(5);
  expect(html.match(/<details\b/g)).toHaveLength(5);
  expect(html).not.toMatch(/<details[^>]*\sopen\b/);
});
