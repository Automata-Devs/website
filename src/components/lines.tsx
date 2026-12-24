import { Fragment } from "react";

/** A headline whose lines rise into place one after another. */
export const Lines = ({ children }: { children: string[] }) =>
  children.map((line, i) => (
    <Fragment key={line}>
      <span className="line">
        <span style={{ "--i": i } as React.CSSProperties}>{line}</span>
      </span>{" "}
    </Fragment>
  ));
