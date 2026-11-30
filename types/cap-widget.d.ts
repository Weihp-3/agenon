import type { DetailedHTMLProps, HTMLAttributes } from "react";

declare module "react" {
  namespace JSX {
    interface IntrinsicElements {
      "cap-widget": DetailedHTMLProps<HTMLAttributes<HTMLElement>, HTMLElement> & {
        "data-cap-api-endpoint"?: string;
        "data-cap-worker-count"?: string;
        "data-cap-hidden-field-name"?: string;
        "data-cap-lang"?: string;
        "data-cap-troubleshooting-url"?: string;
        required?: boolean;
      };
    }
  }
}
