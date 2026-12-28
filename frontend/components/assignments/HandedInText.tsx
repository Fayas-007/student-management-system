// Only web addresses: a text can't hold a link that runs a script.
const address = /(https?:\/\/[^\s<>"']+)/i;

// What a student wrote for an assignment, with links that open in a new tab.
export function HandedInText({ text }: { text: string }) {
  return (
    <section>
      <h3 className="mb-1.5 text-ui font-medium">Description and links</h3>
      <p className="rounded-panel border border-line bg-paper px-4 py-3 text-sm leading-6 break-words whitespace-pre-wrap">
        {text.split(address).map((part, i) => {
          // split() puts the addresses at the odd places
          if (i % 2 === 0) return part;

          // The full stop or bracket after an address belongs to the sentence.
          const url = part.replace(/[.,;:!?)\]]+$/, "");
          return (
            <span key={i}>
              <a href={url} target="_blank" rel="noopener noreferrer nofollow" className="font-medium break-all text-accent underline underline-offset-2 hover:text-accent-hover">
                {url}
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
              {part.slice(url.length)}
            </span>
          );
        })}
      </p>
    </section>
  );
}
