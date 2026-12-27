import { Fragment, type CSSProperties } from "react";

/** A title whose words slide up into place one after another. */
export function Words({ children }: { children: string }) {
  return children.split(" ").map((word, i) => (
    <Fragment key={i}>
      {i > 0 && " "}
      <span className="word" style={{ "--i": i } as CSSProperties}>
        <span>{word}</span>
      </span>
    </Fragment>
  ));
}
