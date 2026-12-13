import { motion } from "motion/react";

interface SplitHeadingProps {
  text: string;
  as?: "h2" | "h3";
  className?: string;
  highlightWord?: string;
}

/**
 * Masked word/line reveal heading (overflow-hidden + y: 105% -> 0%)
 * rendered in crisp geometric sans (-0.025em tracking) while Syne
 * stays reserved for the brand mark and Hero H1.
 */
export function SplitHeading({
  text,
  as = "h2",
  className = "",
  highlightWord,
}: SplitHeadingProps) {
  const words = text.split(" ");
  const Tag = as;

  return (
    <Tag
      className={`font-heading font-semibold tracking-[-0.025em] leading-[1.08] text-balance ${className}`}
    >
      {words.map((word, idx) => {
        const isHighlighted =
          highlightWord && word.toLowerCase().includes(highlightWord.toLowerCase());
        return (
          <span
            key={`${word}-${idx}`}
            className="inline-block overflow-hidden align-bottom mr-[0.24em] pb-[0.06em]"
          >
            <motion.span
              className={`inline-block ${isHighlighted ? "text-primary" : ""}`}
              initial={{ y: "105%", opacity: 0 }}
              whileInView={{ y: "0%", opacity: 1 }}
              viewport={{ once: true, amount: 0.35 }}
              transition={{
                duration: 0.52,
                delay: idx * 0.035,
                ease: [0.16, 1, 0.3, 1],
              }}
            >
              {word}
            </motion.span>
          </span>
        );
      })}
    </Tag>
  );
}
