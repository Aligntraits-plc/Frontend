import { useId } from "react";

/* The AlignTraits logo mark, used as Ally's picture (21 Dec 2026). */
export function AllyMark({ size = 26 }: { size?: number }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg width={size} height={Math.round((size * 382) / 560)} viewBox="0 0 560 382" fill="none" aria-hidden="true">
      <circle cx="363.33" cy="190.667" r="166.667" stroke={`url(#${id}a)`} strokeWidth="40" />
      <circle cx="196.66" cy="190.667" r="166.667" stroke={`url(#${id}b)`} strokeWidth="40" />
      <path
        d="M226.66 195.513V185.816H255.751V195.513H226.66ZM259.387 176.846L249.206 166.665L255.993 159.877L266.175 170.059L259.387 176.846ZM275.145 166.422V137.331H284.842V166.422H275.145ZM300.6 176.846L293.812 170.059L303.993 159.877L310.781 166.665L300.6 176.846ZM304.236 195.513V185.816H333.327V195.513H304.236ZM279.993 205.21C275.953 205.21 272.519 203.796 269.69 200.968C266.862 198.139 265.448 194.705 265.448 190.665C265.448 186.624 266.862 183.19 269.69 180.362C272.519 177.533 275.953 176.119 279.993 176.119C284.034 176.119 287.468 177.533 290.297 180.362C293.125 183.19 294.539 186.624 294.539 190.665C294.539 194.705 293.125 198.139 290.297 200.968C287.468 203.796 284.034 205.21 279.993 205.21ZM303.993 221.452L293.812 211.271L300.6 204.483L310.781 214.665L303.993 221.452ZM255.993 221.452L249.206 214.665L259.387 204.483L266.175 211.271L255.993 221.452ZM275.145 243.998V214.907H284.842V243.998H275.145Z"
        fill="#F6C648"
      />
      <defs>
        <linearGradient id={`${id}a`} x1="530" y1="190" x2="280" y2="190" gradientUnits="userSpaceOnUse">
          <stop stopColor="#007AFF" />
          <stop offset="1" stopColor="#F6C648" />
        </linearGradient>
        <linearGradient id={`${id}b`} x1="30" y1="190" x2="280" y2="190" gradientUnits="userSpaceOnUse">
          <stop stopColor="#004085" />
          <stop offset="1" stopColor="#F6C648" />
        </linearGradient>
      </defs>
    </svg>
  );
}
