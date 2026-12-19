import React, { ReactElement } from "react"

export type ButtonProps = {
  secondary?: boolean;
  text: string;
  icon?: ReactElement | null;
  onClick?: (e: React.SyntheticEvent) => void;
  className?: string;
  // the id of the text that says what the button is for
  ariaDescribedBy?: string;
}
